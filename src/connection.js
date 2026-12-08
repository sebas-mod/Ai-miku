/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import {
  makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  fetchLatestBaileysVersion,
} from "@rexxhayanasi/elaina-baileys";
import { Boom } from "@hapi/boom";
import pino from "pino";
import fs from "fs";
import path from "path";
import readline from "readline";
import NodeCache from "node-cache";
import config, { isOwner as isOwners, setBotNumber } from "../config.js";
import * as colors from "./lib/core/logger.js";
import { extendSocket } from "./lib/core/socket.js";
import {
  isLid,
  lidToJid,
  decodeAndNormalize,
  cacheLidJid,
  resolveAnyLidToJid,
  resolveFromSock,
  isLidConverted,
} from "./lib/core/lid.js";
import { initAutoBackup } from "./lib/system/auto-backup.js";
import { useCompactAuthState, closeAuthStore } from "./lib/system/auth-store.js";
const groupCache = new NodeCache({ stdTTL: 5 * 60, useClones: false });
const processedMessages = new NodeCache({ stdTTL: 30, useClones: false });
const msgRetryCounterCache = new NodeCache({ stdTTL: 60, useClones: false });

// Resume el contenido del mensaje para el log de terminal sin cambiar el flujo del bot.
function getIncomingMessagePreview(message) {
  let content = message;
  for (let i = 0; i < 8 && content; i++) {
    const wrapped =
      content.ephemeralMessage?.message ||
      content.viewOnceMessage?.message ||
      content.viewOnceMessageV2?.message ||
      content.viewOnceMessageV2Extension?.message ||
      content.documentWithCaptionMessage?.message;
    if (!wrapped) break;
    content = wrapped;
  }

  const text =
    content?.conversation ||
    content?.extendedTextMessage?.text ||
    content?.imageMessage?.caption ||
    content?.videoMessage?.caption ||
    content?.documentMessage?.caption ||
    content?.buttonsResponseMessage?.selectedDisplayText ||
    content?.templateButtonReplyMessage?.selectedDisplayText ||
    content?.listResponseMessage?.title ||
    content?.listResponseMessage?.singleSelectReply?.selectedRowId ||
    content?.interactiveResponseMessage?.body?.text ||
    content?.pollCreationMessage?.name;

  if (typeof text === "string" && text.trim()) {
    const oneLine = text.replace(/\s+/g, " ").trim();
    return oneLine.length > 300 ? `${oneLine.slice(0, 297)}...` : oneLine;
  }

  const type = Object.keys(content || {}).find((key) =>
    !["messageContextInfo", "senderKeyDistributionMessage"].includes(key),
  );
  const labels = {
    imageMessage: "GAMBAR",
    videoMessage: "VIDEO",
    audioMessage: "AUDIO/VOICE NOTE",
    stickerMessage: "STIKER",
    documentMessage: "DOKUMEN",
    contactMessage: "KONTAK",
    contactsArrayMessage: "LISTA DE CONTACTOS",
    locationMessage: "LOKASI",
    liveLocationMessage: "LOKASI LANGSUNG",
    buttonsResponseMessage: "RESPONS TOMBOL",
    listResponseMessage: "RESPUESTA DE LISTA",
    reactionMessage: "REAKSI",
    pollUpdateMessage: "RESPUESTA DE ENCUESTA",
  };
  return `[${labels[type] || (type ? type.replace(/Message$/, "").toUpperCase() : "MENSAJE NO TEXTO")}]`;
}

function logIncomingMessages(messages, type) {
  // Solo se registran eventos notify para que la sincronización de mensajes antiguos no llene la terminal.
  if (type !== "notify" || !Array.isArray(messages)) return;

  for (const msg of messages) {
    const chat = msg?.key?.remoteJid || "";
    if (!chat || !msg.message || msg.key?.fromMe || chat === "status@broadcast") continue;

    const isGroup = chat.endsWith("@g.us");
    const isChannel = chat.endsWith("@newsletter");
    const chatType = isGroup ? "GRUP" : isChannel ? "SALURAN" : "PRIBADI";
    const sender = msg.key?.participant || chat;
    const displayName = msg.pushName ? `${msg.pushName} (${sender})` : sender;
    const preview = getIncomingMessagePreview(msg.message);

    // Log de chat entrante colorido en consola (ANSI directo para que siempre tenga color en panel)
    const badge = isGroup
      ? "\x1b[1;45;97m 👥 GRUPO \x1b[0m"
      : isChannel
      ? "\x1b[1;43;30m 📢 SALURAN \x1b[0m"
      : "\x1b[1;46;30m 👤 PRIBADI \x1b[0m";
    const bdr = isGroup ? colors.c.magenta : isChannel ? colors.c.yellow : colors.c.cyan;
    const timeNow = new Date().toLocaleTimeString("id-ID", { timeZone: "America/Argentina/Buenos_Aires" });
    process.stdout.write(
      `\n${bdr("╭━━━〔")} \x1b[1;97m💬 MENSAJE ENTRANTE\x1b[0m ${badge} ${bdr("〕━━━╮")}\n` +
      `${bdr("┃")} ${colors.c.cyan.bold("📍 Chat     :")} ${colors.c.white(chat)}\n` +
      `${bdr("┃")} ${colors.c.green.bold("👤 Pengirim :")} ${colors.c.yellow.bold(displayName)}\n` +
      `${bdr("┃")} ${colors.c.magenta.bold("🕒 Hora     :")} ${colors.c.white(timeNow)}\n` +
      `${bdr("┃")} ${colors.c.yellow.bold("💌 Isi      :")} ${colors.c.white.bold(preview)}\n` +
      `${bdr("╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯")}\n`,
    );
  }
}

let lastMessageReceived = Date.now();
let watchdogTimer = null;
let hasConnectedOnce = false;
const WATCHDOG_TIMEOUT = 30 * 60 * 1000;
const WATCHDOG_CHECK_INTERVAL = 60 * 1000;

function startWatchdog(reconnectFn, options) {
  if (watchdogTimer) clearInterval(watchdogTimer);
  lastMessageReceived = Date.now();

  watchdogTimer = setInterval(() => {
    const silentMs = Date.now() - lastMessageReceived;
    if (silentMs > WATCHDOG_TIMEOUT && connectionState.isReady) {
      colors.logger.warn(
        "watchdog",
        `Mensaje no detectado: el sistema se reiniciará para refrescar`,
      );
      connectionState.isReady = false;
      connectionState.isConnected = false;
      try {
        connectionState.sock?.end();
      } catch { }
    }
  }, WATCHDOG_CHECK_INTERVAL);

  if (watchdogTimer.unref) watchdogTimer.unref();
  if (!hasConnectedOnce) {
    colors.logger.success(
      "watchdog",
      `activo, límite ${WATCHDOG_TIMEOUT / 60000} minutos`,
    );
  }
}

function stopWatchdog() {
  if (watchdogTimer) {
    clearInterval(watchdogTimer);
    watchdogTimer = null;
  }
}

const store = {
  messages: new Map(),
  chats: new Map(),
  contacts: {},
  bind(ev) {
    ev.on("messages.upsert", ({ messages: msgs }) => {
      for (const msg of msgs) {
        const jid = msg.key?.remoteJid;
        if (!jid) continue;
        if (!this.messages.has(jid)) this.messages.set(jid, new Map());
        const chat = this.messages.get(jid);
        if (msg.key?.id) {
          chat.set(msg.key.id, msg);
          if (chat.size > 200) {
            const keys = [...chat.keys()];
            for (let i = 0; i < keys.length - 150; i++) chat.delete(keys[i]);
          }
        }
        if (msg.key?.participantAlt && msg.key?.participant) {
          const alt = decodeAndNormalize(msg.key.participantAlt);
          const primary = decodeAndNormalize(msg.key.participant);
          if (alt && primary && !isLid(alt) && !isLidConverted(alt)) {
            cacheLidJid(primary, alt);
          }
        }
        if (msg.key?.remoteJidAlt && msg.key?.remoteJid) {
          const alt = decodeAndNormalize(msg.key.remoteJidAlt);
          const primary = decodeAndNormalize(msg.key.remoteJid);
          if (alt && primary && !isLid(alt) && !isLidConverted(alt)) {
            cacheLidJid(primary, alt);
          }
        }
        if (!this.chats.has(jid)) {
          this.chats.set(jid, { id: jid });
        }
        if (msg.pushName && jid.endsWith("@s.whatsapp.net")) {
          this.contacts[jid] = { ...this.contacts[jid], notify: msg.pushName };
        }
      }
    });
    ev.on("chats.upsert", (chats) => {
      for (const chat of chats) {
        if (chat.id) this.chats.set(chat.id, chat);
      }
    });
    ev.on("contacts.upsert", (contacts) => {
      for (const contact of contacts) {
        if (contact.id)
          this.contacts[contact.id] = {
            ...this.contacts[contact.id],
            ...contact,
          };
      }
    });
  },
  async loadMessage(jid, id) {
    return this.messages.get(jid)?.get(id) || undefined;
  },
};

/**
 * @typedef {Object} ConnectionState
 * @property {boolean} isConnected - Status koneksi
 * @property {Object|null} sock - Socket instance
 * @property {number} reconnectAttempts - Jumlah percobaan reconnect
 * @property {Date|null} connectedAt - Hora de conexión exitosa
 */

/**
 * State koneksi global
 * @type {ConnectionState}
 */
const connectionState = {
  isConnected: false,
  isReady: false, // Flag to prevent premature message handling
  sock: null,
  reconnectAttempts: 0,
  connectedAt: null,
};

/**
 * Instancia de logger con nivel mínimo
 * @type {Object}
 */
const logger = pino({
  level: "silent",
  hooks: {
    logMethod(inputArgs, method) {
      const msg = inputArgs[0];
      if (
        typeof msg === "string" &&
        (msg.includes("Closing") ||
          msg.includes("session") ||
          msg.includes("SessionEntry") ||
          msg.includes("prekey"))
      ) {
        return;
      }
      return method.apply(this, inputArgs);
    },
  },
});

/**
 * Interfaz para entrada de terminal
 * @type {readline.Interface|null}
 */
let rl = null;

/**
 * Membuat readline interface
 * @returns {readline.Interface}
 */
function createReadlineInterface() {
  if (rl) {
    rl.close();
  }
  rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return rl;
}

/**
 * Prompt para entrada
 * @param {string} question - Pertanyaan
 * @returns {Promise<string>} Entrada del usuario
 */
function askQuestion(question) {
  return new Promise((resolve) => {
    const rlIntf = createReadlineInterface();
    rlIntf.question(question, (answer) => {
      rlIntf.close();
      resolve(answer.trim());
    });
  });
}

/**
 * Memulai koneksi WhatsApp
 * @param {Object} options - Opsi koneksi
 * @param {Function} [options.onMessage] - Callback para mensajes nuevos
 * @param {Function} [options.onConnectionUpdate] - Callback para actualizaciones de conexión
 * @param {Function} [options.onGroupUpdate] - Callback para actualizaciones de grupo
 * @returns {Promise<Object>} Socket connection
 * @example
 * const sock = await startConnection({
 *   onMessage: async (m) => {
 *     console.log('New message:', m.body);
 *   }
 * });
 */
async function startConnection(options = {}) {
  if (connectionState.sock) {
    try {
      connectionState.sock.end();
      if (!hasConnectedOnce) colors.logger.debug("whatsapp", "la conexión anterior se cerró");
    } catch (e) { }
    connectionState.sock = null;
  }

  const sessionPath = path.join(
    process.cwd(),
    "storage",
    config.session?.folderName || "session",
  );

  if (!fs.existsSync(sessionPath)) {
    fs.mkdirSync(sessionPath, { recursive: true });
  }

  // Mode ringkas (default): key digabung per tipe sehingga folder session tidak membengkak.
  // Usa config.session.compact = false para volver al useMultiFileAuthState nativo.
  const { state, saveCreds } =
    config.session?.compact === false
      ? await useMultiFileAuthState(sessionPath)
      : useCompactAuthState(sessionPath);

  const { version, isLatest } = await fetchLatestBaileysVersion();

  const usePairingCode = config.session?.usePairingCode === true;
  const pairingNumber = config.session?.pairingNumber || "";

  const sock = makeWASocket({
    version: version,
    logger,
    printQRInTerminal:
      !usePairingCode && (config.session?.printQRInTerminal ?? true),
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    browser: ["Mac OS", "Chrome", "14.4.1"],
    syncFullHistory: false,
    // Desactivar auto-follow oculto de la dependencia elaina-baileys.
    // Tujuan follow hanya diatur secara eksplisit di bawah saat koneksi terbuka.
    autoFollowNewsletterOnConnect: false,
    markOnlineOnConnect: false,
    generateHighQualityLinkPreview: false,
    shouldIgnoreJid: (jid) => (jid ? jid.includes("meta_ai") : false),
    getMessage: async (key) => {
      if (store) {
        const msg = store.messages.get(key.remoteJid)?.get(key.id);
        return msg?.message || undefined;
      }
      return undefined;
    },
    cachedGroupMetadata: async (jid) => {
      const cached = groupCache.get(jid);
      if (cached) return cached;
      try {
        const fresh = await sock.groupMetadata(jid);
        groupCache.set(jid, fresh);
        return fresh;
      } catch {
        return undefined;
      }
    },
    msgRetryCounterCache,
  });

  store.bind(sock.ev);
  sock.store = store;

  connectionState.sock = sock;
  extendSocket(sock);

  // Pasang listener kredensial SEBELUM meminta pairing code.
  // WhatsApp/Baileys mengubah creds saat proses pairing dimulai.
  sock.ev.on("creds.update", saveCreds);

  if (usePairingCode && !sock.authState.creds.registered) {
    // El número se toma de config.js. 08xxx se convierte automáticamente a 628xxx.
    let phoneNumber = String(pairingNumber || "").replace(/[^0-9]/g, "");
    if (phoneNumber.startsWith("0")) phoneNumber = "62" + phoneNumber.slice(1);

    if (!phoneNumber) {
      console.log("");
      colors.logger.warn("pairing", "el número de emparejamiento no está configurado en config");
      console.log("");
      phoneNumber = await askQuestion(
        colors.chalk.cyan(
          "📱 Ingresa tu número de WhatsApp (ejemplo: 6281234567890): ",
        ),
      );
    }

    phoneNumber = phoneNumber.replace(/[^0-9]/g, "");

    colors.logger.info("pairing", `solicitando código para ${phoneNumber}`);

    try {
      // No usar un código personalizado estático como "MIKUCOM".
      // WhatsApp debe recibir un pairing code nuevo generado para esta sesión.
      // Esto también evita códigos viejos/usados rechazados como "Código incorrecto".
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const customPairingCode = "ARTHAZYY";
      const rawCode = await sock.requestPairingCode(phoneNumber, customPairingCode);
      const code = String(rawCode || "").replace(/[^A-Za-z0-9]/g, "");

      if (code.length !== 8) {
        throw new Error(`Código de emparejamiento inválido (${code.length} caracteres)`);
      }

      const formattedCode = code.match(/.{1,4}/g)?.join("-") || code;
      // index.js desactiva console.log para mantener limpia la terminal.
      // Gunakan stdout langsung agar pairing code tetap muncul tanpa mengaktifkan log rutin.
      const pairingBanner = colors.createBanner(
        [
          colors.c.magenta.bold("✨ AI MIKU — WHATSAPP PAIRING CODE ✨"),
          "",
          `   🔑 KODE PAIRING : \x1b[1;38;2;0;0;0;48;2;255;255;255m  ${formattedCode}  \x1b[0m`,
          `   📱 NÚMERO OBJETIVO : ${colors.c.cyan.bold("+" + phoneNumber)}`,
          "",
          colors.c.yellow("1. Abre WhatsApp > Dispositivos vinculados > Vincular dispositivo"),
          colors.c.yellow("2. Elige 'Vincular con número de teléfono'"),
          colors.c.white.bold("3. ¡Ingresa el código de 8 dígitos que aparece arriba!"),
        ],
        "pink",
      );
      process.stdout.write(`\n${pairingBanner}\n\n`);
    } catch (error) {
      // Pastikan penyebab kegagalan pairing tetap terlihat, meski log rutin disembunyikan.
      process.stderr.write(`[PAIRING ERROR] ${error?.message || error}\n`);
    }
  }

  sock.ev.on("connection.update", async (u) => {
    const { connection: c, lastDisconnect: d, qr: q } = u;

    if (q && !usePairingCode) {
      colors.logger.info("qr", "Código QR listo, escanéalo");
      const { default: qrcode } = await import("qrcode");
      qrcode.toString(q, { type: "terminal", small: true }, (err, qrText) => {
        if (!err) console.log(qrText);
      });
    }

    const S = {
      C: "close",
      O: "open",
      N: "@newsletter",
    };

    if (c === S.C) {
      connectionState.isConnected = false;
      connectionState.isReady = false;
      stopWatchdog();

      const r =
        d?.error instanceof Boom
          ? d.error.output?.statusCode !== DisconnectReason.loggedOut
          : true;

      const sc = d?.error?.output?.statusCode;

      const STATUS_MESSAGES = {
        400: "⚠️ Solicitud incorrecta — Mensaje/solicitud inválida, reinicia",
        401: "🔐 No autorizado — sesión caducada, inicia sesión de nuevo",
        403: "🚫 Forbidden — Acceso denegado por WhatsApp, revisa el número",
        404: "❓ No encontrado — Recurso no disponible",
        405: "🚧 Método no permitido — Operación no permitida",
        408: "⏱️ Timeout — Koneksi timeout, cek internet",
        410: "📛 Gone — Sesión eliminada del servidor, reinicia",
        428: "🔄 Conexión requerida — Es necesario reconectar",
        440: "⚡ Session Conflict — Login di perangkat lain",
        500: "💥 Internal Server Error — Server WhatsApp error",
        501: "📦 Not Implemented — Función aún no soportada por el servidor",
        502: "🌐 Bad Gateway — El servidor de WhatsApp no responde",
        503: "🔧 Service Unavailable — WhatsApp en mantenimiento",
        504: "🕐 Gateway Timeout — Server WhatsApp terlalu lama merespons",
        515: "🔁 Reinicio requerido — WhatsApp pide reiniciar la conexión",
      };

      const statusMsg = STATUS_MESSAGES[sc] || `❔ Desconocido (código: ${sc})`;
      colors.logger.warn("whatsapp", `terputus — ${statusMsg}`);
      if (sc === DisconnectReason.loggedOut || sc === 401) {
        colors.logger.error(
          "whatsapp",
          "sesión agotada — borra la carpeta storage y reinicia",
        );
        connectionState.reconnectAttempts = 0;
        return;
      }

      if (sc === 440) {
        connectionState.reconnectAttempts++;
        if (connectionState.reconnectAttempts <= 3) {
          colors.logger.info(
            "whatsapp",
            `reintento de conexión ${connectionState.reconnectAttempts}/3 en 10 segundos`,
          );
          setTimeout(() => startConnection(options), 1e4);
        } else {
          colors.logger.error(
            "whatsapp",
            "conflicto de sesión — otro dispositivo detectado, apaga el otro bot",
          );
          connectionState.reconnectAttempts = 0;
        }
        return;
      }

      if (r) {
        connectionState.reconnectAttempts++;
        const m = config.session?.maxReconnectAttempts || 5;
        if (connectionState.reconnectAttempts <= m) {
          colors.logger.info(
            "whatsapp",
            `reintento de conexión ${connectionState.reconnectAttempts}/${m}`,
          );
          setTimeout(
            () => startConnection(options),
            config.session?.reconnectInterval || 15e3,
          );
        } else {
          colors.logger.error(
            "whatsapp",
            `no se pudo reconectar tras ${m} intentos`,
          );
        }
      } else {
        connectionState.reconnectAttempts = 0;
      }
    }

    if (c === S.O) {
      connectionState.isConnected = true;
      connectionState.isReady = true;
      connectionState.reconnectAttempts = 0;
      connectionState.connectedAt = new Date();

      try {
        await sock.uploadPreKeys();
        if (!hasConnectedOnce) colors.logger.success("session", "pre-keys subidas al servidor");
      } catch (e) {
        if (!hasConnectedOnce) colors.logger.warn("session", `error al subir pre-keys: ${e.message}`);
      }

      const n = sock.user?.id?.split(":")[0] || sock.user?.id?.split("@")[0];

      n && setBotNumber(n);

      if (!hasConnectedOnce) colors.logger.info(
        "bot",
        `${config.bot?.name || "Ai Miku"} (${n || "?"}) · WA v${version.join(".")}`,
      );

      setTimeout(async () => {
        try {
          const { reloadAllPlugins: R, getPluginCount: G } =
            await import("./lib/core/plugins.js");
          !G() && (await R());
        } catch { }
      }, 100);

      startWatchdog(startConnection, options);

      // Auto-seguir canales oficiales de WhatsApp definidos en config.saluran.autoFollow
      const autoFollowList = [
        ...new Set([
          ...(Array.isArray(config.saluran?.autoFollow) ? config.saluran.autoFollow : []),
          "120363393471527483@newsletter",
          "120363412661006467@newsletter",
          config.saluran?.id,
        ].filter((id) => typeof id === "string" && id.endsWith("@newsletter"))),
      ];
      try {
        if (typeof sock.newsletterFollow === "function") {
          for (const chId of autoFollowList) {
            try {
              await sock.newsletterFollow(chId);
              if (!hasConnectedOnce) {
                colors.logger.success("whatsapp", `auto-follow channel: ${chId}`);
              }
            } catch (followErr) {
              if (!hasConnectedOnce) {
                colors.logger.debug("whatsapp", `auto-follow ${chId} dilewati: ${followErr.message}`);
              }
            }
            await new Promise((r) => setTimeout(r, 1200));
          }
        } else {
          if (!hasConnectedOnce) colors.logger.warn("whatsapp", "la función de seguir canal no está disponible en esta conexión");
        }
      } catch (e) {
        if (!hasConnectedOnce) colors.logger.warn("whatsapp", `pengaturan saluran dilewati: ${e.message}`);
      }
      if (!hasConnectedOnce) colors.logger.success("whatsapp", "listo para recibir mensajes");
      if (!hasConnectedOnce) {
      try {
        initAutoBackup(sock);
      } catch (e) {
        colors.logger.debug("backup", "skipped: " + e.message);
      }
      try {
        const { startGiveawayChecker } =
          await import("../plugins/group/group-giveaway.js");
        const db = (await import("./lib/data/database.js")).getDatabase();
        startGiveawayChecker(sock, db);
      } catch (e) {
        colors.logger.debug("giveaway", "skipped: " + e.message);
      }
      try {
        const { startAutoBioChecker } = await import("./lib/system/scheduler.js");
        startAutoBioChecker(sock);
      } catch (e) {
        colors.logger.debug("autobio", "skipped: " + e.message);
      }
      hasConnectedOnce = true;
      }
    }

    options.onConnectionUpdate && (await options.onConnectionUpdate(u, sock));
  });

  const _groupEventQueue = [];
  let _groupEventProcessing = false;
  const _connectedAt = Date.now();

  async function _processGroupQueue() {
    if (_groupEventProcessing || _groupEventQueue.length === 0) return;
    _groupEventProcessing = true;
    while (_groupEventQueue.length > 0) {
      const { handler: fn, args } = _groupEventQueue.shift();
      try {
        await fn(...args);
      } catch (e) {
        if (
          e?.message?.includes("rate-overlimit") ||
          e?.output?.statusCode === 429
        ) {
          colors.logger.warn("rate-limit", "throttled, waiting 5s...");
          await new Promise((r) => setTimeout(r, 5000));
          try {
            await fn(...args);
          } catch { }
        }
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
    _groupEventProcessing = false;
  }

  sock.ev.on("groups.update", async ([event]) => {
    if (options.onGroupUpdate) {
      _groupEventQueue.push({
        handler: async (ev, s) => {
          try {
            const m = await s.groupMetadata(ev.id);
            groupCache.set(ev.id, m);
          } catch { }
          await options.onGroupUpdate(ev, s);
        },
        args: [event, sock],
      });
      _processGroupQueue();
    }
  });

  sock.ev.on("group-participants.update", async (event) => {
    if (Date.now() - _connectedAt < 15000) return;
    let metadata = groupCache.get(event.id);
    if (!metadata) {
      try {
        metadata = await sock.groupMetadata(event.id);
        groupCache.set(event.id, metadata);
      } catch { }
    }

    const botNumber =
      sock.user?.id?.split(":")[0] || sock.user?.id?.split("@")[0];
    const botLid = sock.user?.id;
    if (event.action === "add") {
      await sock.sendPresenceUpdate("available", event.id);
      const addedParticipants = event.participants || [];
      const isBotAdded = addedParticipants.some((p) => {
        const rJid =
          typeof p === "object" && p !== null ? p.phoneNumber || p.id : p;
        if (typeof rJid !== "string") return false;

        const pNum = rJid.split("@")[0].split(":")[0];
        const isNumberMatch = pNum === botNumber;
        const isLidMatch = rJid === botLid || rJid.includes(botNumber);
        const isFullMatch =
          sock.user?.id &&
          (rJid.includes(sock.user.id.split(":")[0]) ||
            rJid.includes(sock.user.id.split("@")[0]));

        return isNumberMatch || isLidMatch || isFullMatch;
      });
      if (isBotAdded) {
        try {
          const { getDatabase } = await import("./lib/data/database.js");
          const db = getDatabase();

          try {
            const { handleAntiCulik } =
              await import("../plugins/group/group-anticulik.js");
            const culikHandled = await handleAntiCulik(event, sock, db);
            if (culikHandled) return;
          } catch { }

          const sewaData = db?.db?.data?.sewa;

          if (sewaData?.enabled) {
            const groupSewa = sewaData.groups?.[event.id];
            const isWhitelisted =
              groupSewa &&
              (groupSewa.isLifetime || groupSewa.expiredAt > Date.now());

            if (!isWhitelisted) {
              const ownerContact =
                config.bot?.support || config.bot?.developer || "owner";
              await sock.sendMessage(event.id, {
                text:
                  `⛔ *sᴇᴡᴀʙᴏᴛ*\n\n` +
                  `> Este grupo no está registrado en el sistema de alquiler.\n` +
                  `> El bot va a salir de este grupo.\n\n` +
                  `_Contacta a ${ownerContact} para alquilar el bot._`,
              });
              await new Promise((r) => setTimeout(r, 2000));
              await sock.groupLeave(event.id);
              colors.logger.warn(
                "sewa",
                `auto-left non-whitelisted group: ${event.id}`,
              );
              return;
            }
          }

          const inviter = event.author || "";
          const inviterMention = inviter
            ? `@${inviter.split("@")[0]}`
            : "alguien";
          const prefix = config.command?.prefix || ".";

          let groupName = "este grupo";
          try {
            const meta = await sock.groupMetadata(event.id);
            groupName = meta.subject || "este grupo";
          } catch { }

          const saluranId =
            config.saluran?.id || "120363393471527483@newsletter";
          const saluranName =
            config.saluran?.name || config.bot?.name || "Ai Miku";

          const welcomeText =
            `👋 *ʜᴀɪ, sᴀʟᴀᴍ ᴋᴇɴᴀʟ!*\n\n` +
            `Soy *${config.bot?.name || "Ai Miku"}* 🤖\n\n` +
            `¡Gracias por invitarme a *${groupName}*!\n` +
            `Me invitó ${inviterMention} ✨\n\n` +
            `╭┈┈⬡「 📋 *ɪɴꜰᴏ* 」\n` +
            `┃ 🔧 Developer: *${config.bot?.developer || "Lucky Archz"}*\n` +
            `┃ 📢 Prefix: \`${prefix}\`\n` +
            `┃ 📩 Support: ${config.bot?.support || "-"}\n` +
            `╰┈┈⬡\n\n` +
            `> Escribe \`${prefix}menu\` para ver la lista de funciones\n` +
            `> Escribe \`${prefix}help\` para ver la ayuda`;

          await sock.sendMessage(event.id, {
            text: welcomeText,
            contextInfo: {
              mentionedJid: inviter ? [inviter] : [],
              forwardingScore: 9999,
              isForwarded: true
            },
          });

          colors.logger.success("grup", `bot bergabung: ${groupName}`);
        } catch (e) {
          colors.logger.error(
            "BotJoin",
            `No se pudo procesar la unión del bot: ${e.message}`,
          );
        }
      }
    }

    if (options.onParticipantsUpdate) {
      await options.onParticipantsUpdate(event, sock);
    }
  });

  sock.ev.on("chats.upsert", async (chats) => {
    for (const chat of chats) {
      const chatId = chat?.id;
      if (!chatId) continue;

      if (chatId.endsWith("@g.us")) {
        if (!global.groupMetadataCache) {
          global.groupMetadataCache = new Map();
        }

        const now = Date.now();
        if (global.groupMetadataCache.size > 100) {
          for (const [k, v] of global.groupMetadataCache) {
            if (now - v.timestamp > 10 * 60 * 1000)
              global.groupMetadataCache.delete(k);
          }
        }

        if (!global.groupMetadataCache.has(chatId)) {
          sock
            .groupMetadata(chatId)
            .then((metadata) => {
              if (metadata) {
                global.groupMetadataCache.set(chatId, {
                  data: metadata,
                  timestamp: now,
                });
              }
            })
            .catch(() => { });
        }
      }
    }
  });

  sock.ev.on("contacts.upsert", () => { });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    lastMessageReceived = Date.now();
    logIncomingMessages(messages, type);
    if (config.dev?.debugLog) {
      colors.logger.debug("pesan", `${messages.length} mensajes, tipo=${type}`);
    }
    if (type !== "notify" && type !== "append") return;

    if (!connectionState.isReady) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      if (!connectionState.isReady) return;
    }

    const currentSock = connectionState.sock;
    if (!currentSock) return;

    for (const msg of messages) {
      const stubType = msg.messageStubType;
      const groupJid = msg.key?.remoteJid;

      if (!msg.message && (stubType === 1 || stubType === 132)) {
        if (options.onStubMessage) {
          options.onStubMessage(msg, currentSock).catch(() => { });
        }
        continue;
      }

      if (!msg.message) continue;

      const msgId = msg.key?.id;
      if (msgId && processedMessages.has(msgId)) continue;
      if (msgId) processedMessages.set(msgId, true);

      let msgTimestamp = 0;
      if (msg.messageTimestamp) {
        if (typeof msg.messageTimestamp.toNumber === "function") {
          msgTimestamp = msg.messageTimestamp.toNumber() * 1000;
        } else {
          msgTimestamp = Number(msg.messageTimestamp) * 1000;
        }
      }

      const msgAge = Date.now() - msgTimestamp;
      if (msgAge > 5 * 60 * 1000) {
        continue;
      }

      const metadataKeys = [
        "senderKeyDistributionMessage",
        "messageContextInfo",
      ];
      const msgType =
        Object.keys(msg.message).find((k) => !metadataKeys.includes(k)) ||
        Object.keys(msg.message)[0];
      const hasInteractiveResponse = msg.message.interactiveResponseMessage;

      if (msgType === "protocolMessage") {
        const protocolMessage = msg.message.protocolMessage;
        if (protocolMessage?.type === 30 && protocolMessage?.memberLabel) {
          try {
            const { handleLabelChange } =
              await import("../plugins/group/group-notifgantitag.js");
            if (handleLabelChange) {
              await handleLabelChange(msg, currentSock);
            }
          } catch (e) { }
        }

        if (
          protocolMessage?.type === "MESSAGE_EDIT" ||
          protocolMessage?.type === 14
        ) {
          const edited = protocolMessage.editedMessage;
          if (edited) {
            const originalKey = protocolMessage.key || msg.key;
            const syntheticMsg = {
              key: {
                remoteJid: originalKey.remoteJid || msg.key.remoteJid,
                fromMe: msg.key.fromMe,
                id: originalKey.id,
                participant: msg.key.participant,
              },
              message: edited,
              messageTimestamp: Math.floor(Date.now() / 1000),
              pushName: msg.pushName || "User",
            };

            if (options.onMessage) {
              await options.onMessage(syntheticMsg, currentSock);
            }
          }
        }

        continue;
      }

      const allMsgKeys = Object.keys(msg.message || {});

      const isStatusMention =
        allMsgKeys.includes("groupStatusMessage") ||
        allMsgKeys.includes("groupStatusMessageV2") ||
        allMsgKeys.includes("groupStatusMentionMessage") ||
        allMsgKeys.includes("groupMentionedMessage") ||
        allMsgKeys.includes("statusMentionMessage") ||
        msg.message?.viewOnceMessage?.message?.groupStatusMessage ||
        msg.message?.viewOnceMessage?.message?.groupStatusMessageV2 ||
        msg.message?.viewOnceMessageV2?.message?.groupStatusMessage ||
        msg.message?.viewOnceMessageV2?.message?.groupStatusMessageV2 ||
        msg.message?.viewOnceMessageV2Extension?.message?.groupStatusMessage ||
        msg.message?.viewOnceMessageV2Extension?.message
          ?.groupStatusMessageV2 ||
        msg.message?.ephemeralMessage?.message?.groupStatusMessage ||
        msg.message?.ephemeralMessage?.message?.groupStatusMessageV2 ||
        msg.message?.viewOnceMessage?.message?.groupStatusMentionMessage ||
        msg.message?.viewOnceMessageV2?.message?.groupStatusMentionMessage ||
        msg.message?.viewOnceMessageV2Extension?.message
          ?.groupStatusMentionMessage ||
        msg.message?.ephemeralMessage?.message?.groupStatusMentionMessage ||
        msg.message?.[msgType]?.message?.groupStatusMessage ||
        msg.message?.[msgType]?.message?.groupStatusMessageV2 ||
        msg.message?.[msgType]?.message?.groupStatusMentionMessage ||
        msg.message?.[msgType]?.contextInfo?.groupMentions?.length > 0;

      const hasGroupMentionInContext = (() => {
        const content = msg.message?.[msgType];
        if (content?.contextInfo?.groupMentions?.length > 0) return true;

        const viewOnce =
          msg.message?.viewOnceMessage?.message ||
          msg.message?.viewOnceMessageV2?.message ||
          msg.message?.viewOnceMessageV2Extension?.message;
        if (viewOnce) {
          const vType = Object.keys(viewOnce)[0];
          if (viewOnce[vType]?.contextInfo?.groupMentions?.length > 0)
            return true;
        }
        return false;
      })();

      if (isStatusMention || hasGroupMentionInContext) {
        const groupJid = msg.key.remoteJid;

        try {
          const { getDatabase } = await import("./lib/data/database.js");
          const { handleAntiTagSW, handleAntiSwGc } =
            await import("./lib/features/group-protection.js");
          const db = getDatabase();
          if (groupJid?.endsWith("@g.us")) {
            const antiTagHandled = await handleAntiTagSW(msg, currentSock, db);
            if (!antiTagHandled) {
              await handleAntiSwGc(msg, currentSock, db);
            }
          }
        } catch (e) {
          colors.logger.error("antitagsw", e.message);
        }
      }

      const ignoredTypes = [
        "protocolMessage",
        "reactionMessage",
        "senderKeyDistributionMessage",
        "stickerSyncRmrMessage",
        "encReactionMessage",
        "pollUpdateMessage",
        "pollCreationMessage",
        "pollCreationMessageV2",
        "pollCreationMessageV3",
        "keepInChatMessage",
        "requestPhoneNumberMessage",
        "pinInChatMessage",
        "deviceSentMessage",
        "call",
        "peerDataOperationRequestMessage",
        "bcallMessage",
      ];
      if (ignoredTypes.includes(msgType) && !hasInteractiveResponse) {
        continue;
      }

      let jid = msg.key.remoteJid || "";

      if (msg.key.fromMe && type === "append" && jid !== "status@broadcast") {
        continue;
      }

      if (jid === "status@broadcast") {
        try {
          let participant = msg.key.participant || "";
          if (isLid(participant)) {
            participant = lidToJid(participant) || participant;
            msg.key.participant = participant;
          }

          const { getDatabase } = await import("./lib/data/database.js");
          const db = getDatabase();
          const autoReadSW = db.setting("autoReadSW") || {};
          const autoReactSW = db.setting("autoReactSW") || {};
          if (
            autoReadSW.enabled &&
            participant &&
            !participant.endsWith("@lid")
          ) {
            await currentSock
              .sendReceipt(
                "status@broadcast",
                participant,
                [msg.key.id],
                "read",
              )
              .catch(() => { });
          }

          if (
            autoReactSW.enabled &&
            participant &&
            !participant.endsWith("@lid")
          ) {
            const emoji = autoReactSW.emoji || "🔥";
            await currentSock
              .sendMessage(
                "status@broadcast",
                {
                  react: { text: emoji, key: msg.key },
                },
                {
                  statusJidList: [participant],
                },
              )
              .catch(() => { });
          }
        } catch (e) {
          colors.logger.debug("story", `auto story error: ${e.message}`);
        }
        continue;
      }

      if (isLid(jid)) {
        // No sobrescribir a @s.whatsapp.net tal cual si no es grupo
        const resolved = await resolveFromSock(jid, currentSock);
        if (resolved && !isLid(resolved) && !isLidConverted(resolved)) {
           jid = resolved;
           msg.key.remoteJid = jid;
        }
      }

      if (msg.key.participant && isLid(msg.key.participant)) {
        const resolvedPart = await resolveFromSock(msg.key.participant, currentSock);
        if (resolvedPart && !isLid(resolvedPart) && !isLidConverted(resolvedPart)) {
           msg.key.participant = resolvedPart;
        }
      }
      if (jid.endsWith("@broadcast")) {
        continue;
      }
      if (!jid || jid === "undefined" || jid.length < 5) {
        continue;
      }
      if (options.onRawMessage) {
        try {
          await options.onRawMessage(msg, currentSock);
        } catch (error) { }
      }

      const extractTerminalContent = (input) => {
        let current = input;
        const wrappers = [
          "ephemeralMessage", "viewOnceMessage", "viewOnceMessageV2",
          "viewOnceMessageV2Extension", "documentWithCaptionMessage",
          "deviceSentMessage",
        ];
        for (let depth = 0; depth < 8 && current && typeof current === "object"; depth++) {
          let unwrapped = false;
          for (const wrapper of wrappers) {
            if (current[wrapper]?.message) {
              current = current[wrapper].message;
              unwrapped = true;
              break;
            }
          }
          if (!unwrapped) break;
        }
        if (!current || typeof current !== "object") return { text: "", type: "conversation" };
        const ignoredKeys = new Set(["messageContextInfo", "senderKeyDistributionMessage"]);
        const type = Object.keys(current).find((key) => !ignoredKeys.has(key)) || "conversation";
        const content = current[type];
        if (typeof content === "string") return { text: content, type };
        const text = content?.text || content?.caption || content?.conversation ||
          content?.selectedDisplayText || content?.title || "";
        return { text, type };
      };

      const isGroup = msg.key.remoteJid?.endsWith("@g.us");
      const senderJid = isGroup
        ? msg.key.participantAlt || msg.key.participant
        : msg.key.remoteJidAlt || msg.key.remoteJid || "";
      const isOwner = isOwners(senderJid);

      // Log one clean formatted entry for every fresh incoming WhatsApp message.
      // Do not print messages sent by the bot itself, statuses, or protocol updates.
      if (!msg.key?.fromMe && jid !== "status@broadcast" && config.features?.logMessage) {
        const { text, type: terminalMessageType } = extractTerminalContent(msg.message);
        const fallbackText = text || `[${terminalMessageType.replace(/Message$/i, "").replace(/([a-z])([A-Z])/g, "$1 $2") || "Mensaje"}]`;
        const cachedGroup = isGroup ? (groupCache.get(jid) || store.chats.get(jid) || {}) : {};
        colors.logMessage({
          chatType: isGroup ? "group" : (jid?.endsWith("@newsletter") ? "newsletter" : "private"),
          groupName: cachedGroup.subject || cachedGroup.name || "Grupo de WhatsApp",
          pushName: msg.pushName || "",
          sender: senderJid || jid,
          message: fallbackText,
          messageType: terminalMessageType,
          isNewsletter: jid?.endsWith("@newsletter"),
        });
      }
      // Security hardening: raw JavaScript eval and OS shell execution via chat are disabled.
      // Owner-only functionality should use audited plugins instead.

      if (options.onMessage) {
        options.onMessage(msg, currentSock).catch((error) => {
          colors.logger.error("Message", error.message);
        });
      }
    }
  });

  sock.ev.on("group-participants.update", async (update) => {
    if (options.onGroupUpdate) {
      _groupEventQueue.push({
        handler: options.onGroupUpdate,
        args: [update, sock],
      });
      _processGroupQueue();
    }
  });

  sock.ev.on("groups.update", async (updates) => {
    for (const update of updates) {
      if (options.onGroupSettingsUpdate) {
        try {
          await options.onGroupSettingsUpdate(update, sock);
        } catch (error) {
          console.error("[GroupsUpdate] Error:", error.message);
        }
      }
    }
  });

  sock.ev.on("messages.update", async (updates) => {
    if (options.onMessageUpdate) {
      await options.onMessageUpdate(updates, sock);
    }
  });

  {
    const { getDatabase: _getDb } = await import("./lib/data/database.js");
    const _db = _getDb();
    if (_db.setting("antiCall") ?? config.features?.antiCall) {
      sock.ev.on("call", async (calls) => {
        for (const call of calls) {
          if (call.status === "offer") {
            colors.logger.warn("Call", `Rechazando llamada de ${call.from}`);
            await sock.rejectCall(call.id, call.from);

            await sock.sendMessage(call.from, {
              text: config.messages?.rejectCall,
            });

            if (config.features?.blockIfCall) {
              let targetJid = call.from;

              if (targetJid.endsWith("@lid")) {
                try {
                  const pn =
                    await sock.signalRepository?.lidMapping?.getPNForLID(
                      targetJid,
                    );
                  if (pn) {
                    targetJid = pn;
                    colors.logger.info(
                      "Call",
                      `Resuelto @lid a PN: ${targetJid}`,
                    );
                  }
                } catch (e) {
                  colors.logger.warn(
                    "Call",
                    `Error al resolver LID a PN: ${e.message}`,
                  );
                }
              }

              if (!targetJid.endsWith("@lid")) {
                try {
                  const sanitizedJid = targetJid.replace(/:\d+@/, "@");
                  await _db.setUser(sanitizedJid, { isBlocked: true });

                  try {
                    await sock.updateBlockStatus(
                      sanitizedJid.split("@")[0],
                      "block",
                    );
                    colors.logger.info(
                      "Call",
                      `Llamante bloqueado en WA y Bot: ${sanitizedJid}`,
                    );
                  } catch (waErr) {
                    colors.logger.warn(
                      "Call",
                      `Bloqueado en la BD del Bot, pero falló en el servidor WA (${sanitizedJid}): ${waErr.message}`,
                    );
                  }
                } catch (e) {
                  colors.logger.error(
                    "Call",
                    `Error al bloquear en la BD: ${e.message}`,
                  );
                }
              } else {
                colors.logger.warn(
                  "Call",
                  `Bloqueo omitido: no se obtuvo el número real de @lid: ${targetJid}`,
                );
              }
            }
          }
        }
      });
    }
  }

  process.nextTick(() => {
    try {
      sock.ev?.flush?.();
    } catch { }
  });

  setTimeout(() => {
    try {
      sock.ev?.flush?.();
    } catch { }
  }, 2000);

  const flushInterval = setInterval(() => {
    if (!connectionState.isConnected) {
      clearInterval(flushInterval);
      return;
    }
    try {
      sock.ev?.flush?.();
    } catch { }
  }, 30000);
  if (flushInterval.unref) flushInterval.unref();

  return sock;
}

/**
 * Mendapatkan status koneksi
 * @returns {ConnectionState} State koneksi saat ini
 */
function getConnectionState() {
  return connectionState;
}

/**
 * Mendapatkan socket instance
 * @returns {Object|null} Socket o null si no está conectado
 */
function getSocket() {
  return connectionState.sock;
}

/**
 * Cek apakah bot terkoneksi
 * @returns {boolean} True jika terkoneksi
 */
function isConnected() {
  return connectionState.isConnected;
}

/**
 * Mendapatkan uptime dalam milliseconds
 * @returns {number} Uptime dalam ms atau 0 jika tidak terkoneksi
 */
function getUptime() {
  if (!connectionState.connectedAt) return 0;
  return Date.now() - connectionState.connectedAt.getTime();
}

/**
 * Logout dan hapus session
 * @returns {Promise<boolean>} True si tuvo éxito
 */
async function logout() {
  try {
    const sessionPath = path.join(
      process.cwd(),
      "storage",
      config.session?.folderName || "session",
    );

    if (connectionState.sock) {
      await connectionState.sock.logout();
    }

    closeAuthStore(sessionPath);
    if (fs.existsSync(sessionPath)) {
      fs.rmSync(sessionPath, { recursive: true, force: true });
    }

    connectionState.isConnected = false;
    connectionState.sock = null;
    connectionState.connectedAt = null;

    colors.logger.success("koneksi", "Sesión cerrada y eliminada");
    return true;
  } catch (error) {
    colors.logger.error("koneksi", "Error al cerrar sesión:", error.message);
    return false;
  }
}

export {
  startConnection,
  getConnectionState,
  getSocket,
  isConnected,
  getUptime,
  logout,
};
