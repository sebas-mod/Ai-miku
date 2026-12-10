/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import * as baileys from "@rexxhayanasi/elaina-baileys";
import yts from "yt-search";
import { youtube } from "btch-downloader";
import axios from "axios";
import fs from "fs";
import os from "os";
import path from "path";
import { execFile } from "child_process";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import { MikuRuntime } from "../../src/lib/system/bridge.js";
import { resolveFromSock } from "../../src/lib/core/lid.js";

const makeVoipClient = baileys.makeVoipClient || baileys.default?.makeVoipClient;
const TEMP_DIR = path.join(process.cwd(), "storage", "temp");

let voipClient = null;
let voipSock = null;
let llamadaEnCurso = false;

const ESPERA_MOTOR_MS = 60000;
const ESPERA_SONIDO_MS = 30000;
const MEMORIA_MINIMA = 400 * 1024 * 1024;

// El motor ocupa mucha memoria y se queda cargado si no se apaga. Al terminar
// la llamada se cierra para que el servidor no se quede sin RAM.
function liberarMotor() {
  try { voipClient?.disconnect?.(); } catch { }
  voipClient = null;
  voipSock = null;
  try { if (global.gc) global.gc(); } catch { }
  console.log("[CALLMP3GROUP] Motor de llamadas liberado.");
}

function conTiempoLimite(promesa, ms, etiqueta) {
  return Promise.race([
    promesa,
    new Promise((_, rechazar) =>
      setTimeout(() => rechazar(new Error(`${etiqueta} tardó más de ${Math.round(ms / 1000)} s`)), ms),
    ),
  ]);
}

const pluginConfig = {
  name: "callmp3group",
  alias: ["callmp3gc", "llamargrupo"],
  category: "owner",
  description: "Llama a un grupo de WhatsApp mientras reproduce una canción de YouTube (a todos o solo a algunos números)",
  usage: ".callmp3group <título> | solo <números> | uno por uno",
  example: ".callmp3group on my way | solo 628123456789 | uno por uno",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 30,
  energi: 0,
  isEnabled: true,
};

function getAudioDurationSec(filePath, fallbackSec = 180) {
  return new Promise((resolve) => {
    const ffmpegBin = ffmpegInstaller?.path || "ffmpeg";
    execFile(ffmpegBin, ["-i", filePath], { timeout: 10000 }, (_err, _stdout, stderr) => {
      const match = String(stderr || "").match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
      if (match) {
        const sec = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
        if (Number.isFinite(sec) && sec > 0) return resolve(Math.ceil(sec));
      }
      resolve(Math.ceil(Number(fallbackSec) || 180));
    });
  });
}

async function getYoutubeAudioUrl(videoUrl) {
  try {
    const dl = await youtube(videoUrl);
    const url = dl?.mp3 || dl?.link || dl?.result?.mp3 || dl?.result?.link;
    if (url) return url;
  } catch { }

  try {
    const fallback = await MikuRuntime.ytdl(videoUrl, "mp3");
    if (fallback?.status && fallback?.dl) return fallback.dl;
  } catch { }

  return null;
}

async function hasWrtc() {
  try {
    await import("@roamhq/wrtc");
    return true;
  } catch {
    return false;
  }
}

const LINK_RE = /(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]+)/gi;

function extraerLinkGrupo(texto) {
  const match = String(texto || "").match(LINK_RE);
  if (!match?.[0]) return null;
  const code = String(match[0]).split("/").pop();
  return code || null;
}

function quitarLink(texto) {
  return String(texto || "").replace(LINK_RE, " ").replace(/\s+/g, " ").trim();
}

const SOLO_RE = /^(?:solo|sólo|numeros|números|solo\s+a|solo\s+estos|llamar\s+a)\s*:?\s*([\s\S]+)$/i;

function separarSeleccion(texto) {
  const partes = String(texto || "").split("|").map((p) => p.trim());
  let numeros = null;
  const restantes = [];

  for (const parte of partes) {
    if (parte && numeros === null && SOLO_RE.test(parte)) {
      numeros = parte.match(SOLO_RE)[1];
      continue;
    }
    restantes.push(parte);
  }

  return {
    titulo: restantes.filter(Boolean).join(" | ").trim(),
    numeros: numeros === null ? null : limpiarNumeros(numeros),
  };
}

function limpiarNumeros(texto) {
  const limpio = String(texto || "").trim();
  const brutos = /[,;\n]/.test(limpio) ? limpio.split(/[,;\n]+/) : [limpio];

  // Un número con "+" o "-" puede llevar espacios (ej. +62 812-3456-789).
  // Si no lleva signos, los espacios separan números distintos.
  const partes = brutos.flatMap((t) => {
    const limpioToken = t.trim();
    if (!limpioToken) return [];
    if (/[+\-]/.test(limpioToken)) return [limpioToken];
    return limpioToken.split(/\s+/).filter(Boolean);
  });

  return partes
    .map((n) => n.replace(/[^\d]/g, ""))
    .filter((n) => n.length >= 8 && n.length <= 20);
}

// Deja el JID en la forma número@servidor, sin el dispositivo (:12).
function normalizarJid(valor) {
  const texto = String(valor || "").trim();
  const [usuario, servidor] = texto.split("@");
  if (!usuario || !servidor) return null;
  const numero = usuario.split(":")[0].replace(/\D/g, "");
  if (!numero) return null;
  const dominio = servidor === "lid" || servidor === "hosted.lid" ? "lid" : "s.whatsapp.net";
  return `${numero}@${dominio}`;
}

// La llamada grupal necesita el número real. En los grupos con LID, `id` es el
// LID y el número viene en `phoneNumber`; si no hay número, se usa el LID.
function jidPrincipal(participante) {
  const candidatos = [participante?.phoneNumber, participante?.id, participante?.jid]
    .map(normalizarJid)
    .filter(Boolean);

  const numero = candidatos.find((jid) => jid.endsWith("@s.whatsapp.net"));
  if (numero) return numero;

  return candidatos[0] || normalizarJid(participante?.lid) || null;
}

function buscarParticipantes(participantes, numero) {
  const encontrados = [];
  for (const p of participantes || []) {
    const datos = [p.id, p.jid, p.lid, p.phoneNumber].map(normalizarJid).filter(Boolean);

    const coincide = datos.some((jid) => {
      const digitos = jid.split("@")[0];
      if (digitos === numero) return true;
      if (jid.endsWith("@lid")) return false;
      return digitos.length >= 10 && numero.length >= 10 && digitos.slice(-10) === numero.slice(-10);
    });

    const principal = jidPrincipal(p);
    if (coincide && principal) encontrados.push(principal);
  }
  return [...new Set(encontrados)];
}

// Convierte un LID en número de teléfono para el modo "uno por uno".
async function numeroDeTelefono(sock, jid) {
  const numero = String(jid).split("@")[0];
  if (String(jid).endsWith("@s.whatsapp.net")) return numero;

  try {
    const pn = await sock.signalRepository?.lidMapping?.getPNForLID?.(jid);
    const limpio = normalizarJid(pn);
    if (limpio?.endsWith("@s.whatsapp.net")) return limpio.split("@")[0];
  } catch { }

  try {
    const pn = await resolveFromSock(jid, sock);
    const limpio = normalizarJid(pn);
    if (limpio?.endsWith("@s.whatsapp.net")) return limpio.split("@")[0];
  } catch { }

  return null;
}

// Cambia los LID por números cuando WhatsApp los tiene guardados. La llamada
// grupal timbra con las dos formas, pero el número es el dato importante.
async function completarNumeros(sock, jids) {
  const lids = [...new Set(jids.filter((jid) => jid.endsWith("@lid")))];
  if (!lids.length) return jids;

  const mapa = new Map();
  try {
    const pares = await Promise.race([
      sock.signalRepository?.lidMapping?.getPNsForLIDs?.(lids) ?? null,
      new Promise((r) => setTimeout(() => r(null), 6000)),
    ]);
    for (const par of pares || []) {
      const lid = normalizarJid(par?.lid);
      const pn = normalizarJid(par?.pn);
      if (lid && pn?.endsWith("@s.whatsapp.net")) mapa.set(lid, pn);
    }
  } catch (e) {
    console.log("[CALLMP3GROUP] No se pudo cambiar LID por número:", e?.message || e);
  }

  for (const lid of lids) {
    if (mapa.has(lid)) continue;
    const pn = await numeroDeTelefono(sock, lid);
    if (pn) mapa.set(lid, `${pn}@s.whatsapp.net`);
  }

  console.log(`[CALLMP3GROUP] LID con número: ${mapa.size} de ${lids.length}`);
  return [...new Set(jids.map((jid) => mapa.get(jid) || jid))];
}

async function resolverGrupo(sock, m, texto) {
  const link = extraerLinkGrupo(texto);
  if (link) {
    const info = await sock.groupGetInviteInfo(link);
    return { jid: info?.id || null, nombre: info?.subject || "" };
  }

  const jidSuelto = String(texto || "").match(/\d{15,20}@g\.us/);
  if (jidSuelto?.[0]) return { jid: jidSuelto[0], nombre: "" };

  if (String(m.chat || "").endsWith("@g.us")) return { jid: m.chat, nombre: "" };

  return { jid: null, nombre: "" };
}

async function handler(m, { sock, text, command, prefix } = {}) {
  if (!m.isOwner) return m.reply("❌ Solo para el dueño del bot.");

  if (llamadaEnCurso) return m.reply("⏳ Ya hay una llamada en curso. Espera a que termine.");

  if (!makeVoipClient) {
    return m.reply("❌ Tu versión de `@rexxhayanasi/elaina-baileys` no tiene `makeVoipClient`.");
  }

  const cmdPrefix = prefix || m.prefix || ".";
  const cmdName = command || m.command || "callmp3group";
  const rawText = String(text || m.text || "").trim();

  const grupo = await resolverGrupo(sock, m, rawText).catch(() => ({ jid: null }));
  if (!grupo?.jid) {
    return m.reply(
      `❌ No sé a qué grupo llamar.\n\n` +
      `Formato: ${cmdPrefix}${cmdName} <link del grupo> | título de la canción | solo <números>\n` +
      `O usa el comando dentro del grupo: ${cmdPrefix}${cmdName} título de la canción | solo <números>\n\n` +
      `Sin "solo <números>" llama a todos los miembros.`
    );
  }

  const { titulo: tituloCrudo, numeros } = separarSeleccion(
    quitarLink(rawText)
      .replace(/\d{15,20}@g\.us/g, " ")
      .replace(/^[|,\-]+\s*/, " ")
      .replace(/\s+/g, " ")
      .trim()
  );

  // Modo alternativo: llamar a cada número por separado (1 a 1), uno tras otro.
  const individual = /\|\s*(uno por uno|de a uno|individual)\s*$/i.test(tituloCrudo);
  const titulo = tituloCrudo.replace(/\|\s*(uno por uno|de a uno|individual)\s*$/i, "").trim();

  if (numeros && !numeros.length) {
    return m.reply(
      `❌ Escribiste "solo" pero no leí ningún número válido.\n` +
      `Ejemplo: ${cmdPrefix}${cmdName} on my way | solo 628123456789, 628987654321`
    );
  }

  if (!titulo) {
    return m.reply(
      `❌ Falta el título de la canción.\n` +
      `Ejemplo: ${cmdPrefix}${cmdName} on my way\n` +
      `Solo algunos números: ${cmdPrefix}${cmdName} on my way | solo 628123456789, 628987654321`
    );
  }

  if (!(await hasWrtc())) {
    return m.reply(
      "❌ El paquete `@roamhq/wrtc` no está instalado en el servidor.\n\n" +
      "Solución:\n" +
      "1. Sube el `package.json` nuevo (ya incluye `@roamhq/wrtc`).\n" +
      "2. Pulsa *Stop* y luego *Start* para que corra `npm install`."
    );
  }

  let filePath = null;
  try {
    const meta = await sock.groupMetadata(grupo.jid).catch(() => null);
    if (!meta) {
      return m.reply("❌ El bot no está en ese grupo. Agrégale al grupo y vuelve a intentarlo.");
    }
    const nombreGrupo = meta.subject || grupo.nombre || "el grupo";

    // Armamos la lista nosotros: así siempre va el número de cada miembro
    // y la llamada grupal puede timbrar, aunque el grupo use LID.
    const selfId = String(sock.user?.id || sock.authState?.creds?.me?.id || "")
      .split(":")[0]
      .split("@")[0];
    const todos = (meta.participants || [])
      .map(jidPrincipal)
      .filter((jid) => jid && jid.split("@")[0] !== selfId);
    const todosUnicos = [...new Set(todos)];

    // Si el dueño eligió números, se llama solo a esos y no a todo el grupo.
    let seleccion = todosUnicos;
    let noEncontrados = [];
    if (numeros && numeros.length) {
      const jids = [];
      for (const numero of numeros) {
        const encontrados = buscarParticipantes(meta.participants, numero);
        if (encontrados.length) jids.push(...encontrados);
        else noEncontrados.push(numero);
      }
      const unicos = [...new Set(jids)];
      if (!unicos.length) {
        return m.reply(
          `❌ Ninguno de esos números está en *${nombreGrupo}*.\n` +
          `Revisa los números o llama a todos sin poner "solo".`
        );
      }
      seleccion = unicos;
    }

    if (!seleccion.length) {
      return m.reply(`❌ No hay a quién llamar en *${nombreGrupo}*.`);
    }

    // Sin número, la llamada se queda en "sonando" y no llega a nadie.
    seleccion = await completarNumeros(sock, seleccion);
    const conNumero = seleccion.filter((jid) => jid.endsWith("@s.whatsapp.net")).length;
    const sinNumero = seleccion.length - conNumero;

    await m.react?.("⏳").catch?.(() => { });
    await m.reply(`🔍 Buscando la canción: *${titulo}*...`);

    const search = await yts(titulo);
    const video = search?.videos?.[0];
    if (!video) return m.reply("❌ No se encontró la canción.");

    await m.reply(`⬇️ Descargando el audio: *${video.title}*...`);
    const audioUrl = await getYoutubeAudioUrl(video.url);
    if (!audioUrl) return m.reply("❌ No se pudo obtener el enlace del audio.");

    if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });
    filePath = path.join(TEMP_DIR, `callgc_${Date.now()}.mp3`);
    console.log("[CALLMP3GROUP] Audio:", filePath);

    const res = await axios.get(audioUrl, { responseType: "stream", timeout: 60000 });
    const writer = fs.createWriteStream(filePath);
    res.data.pipe(writer);
    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
      res.data.on("error", reject);
    });

    const peso = fs.statSync(filePath).size;
    if (!peso || peso < 10000) {
      return m.reply("❌ El audio bajó vacío o incompleto. Prueba con otra canción.");
    }
    console.log(`[CALLMP3GROUP] Audio listo: ${peso} bytes`);

    const duracion = (await getAudioDurationSec(filePath, video.seconds || 180)) + 3;

    if (os.freemem() < MEMORIA_MINIMA) {
      return m.reply(
        "❌ El servidor tiene poca memoria libre. El motor de llamadas usa mucho y puede apagar el bot.\n" +
        "> Libera memoria o usa un plan con más RAM.",
      );
    }

    llamadaEnCurso = true;
    if (!voipClient || voipSock !== sock) {
      // ffmpegPath es obligatorio si ffmpeg no está en el PATH del servidor.
      voipClient = await conTiempoLimite(
        makeVoipClient(sock, {
          ffmpegPath: ffmpegInstaller?.path,
          // Muestra los pasos del motor en la consola: sirven para saber
          // dónde se corta cuando una llamada no timbra.
          logger: (...args) => console.log("[VOIP]", ...args),
        }),
        ESPERA_MOTOR_MS,
        "El motor de llamadas",
      );
      voipSock = sock;
    }

    if (individual) {
      if (!seleccion.length) {
        llamadaEnCurso = false;
        return m.reply("❌ No hay a quién llamar en ese grupo.");
      }
      let ok = 0;
      let fallaron = 0;
      for (let i = 0; i < seleccion.length; i += 1) {
        const jid = seleccion[i];
        // La llamada 1 a 1 solo entiende números, no LID.
        const num = await numeroDeTelefono(sock, jid);
        if (!num) {
          fallaron += 1;
          console.log(`[CALLMP3GROUP] Sin número para ${jid}; se omite.`);
          continue;
        }
        try {
          await m.reply(`📞 Llamando a *+${num}* (${i + 1}/${seleccion.length})...`);
          const llamada = await voipClient.call(num, {
            durationMs: duracion * 1000,
            audioSource: filePath,
          });
          await Promise.race([
            llamada.waitForEnd ? llamada.waitForEnd() : Promise.resolve(),
            new Promise((r) => setTimeout(r, duracion * 1000 + 15000)),
          ]).catch(() => { });
          try { llamada.end?.(); } catch { }
          ok += 1;
        } catch (e) {
          fallaron += 1;
          console.error(`[CALLMP3GROUP] Falló la llamada a ${num}:`, e?.message || e);
        }
      }
      llamadaEnCurso = false;
      liberarMotor();
      try { if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch { }
      await m.react?.("✅").catch?.(() => { });
      return m.reply(
        `✅ Terminé las llamadas una por una.\n` +
        `> Llamé a ${ok} número(s).\n` +
        `> Fallaron ${fallaron}.`
      );
    }

    const quienes = numeros?.length
      ? `Solo a ${seleccion.length} número(s): *${numeros.filter((n) => !noEncontrados.includes(n)).map((n) => `+${n}`).join(", ")}*`
      : `A todo el grupo (${seleccion.length} miembros)`;

    await m.reply(
      `📞 Llamando al grupo *${nombreGrupo}* mientras suena *${video.title}* (${duracion} segundos)...\n` +
      `> ${quienes}.\n` +
      `> Si nadie contesta, la llamada se corta.` +
      (noEncontrados.length ? `\n> ⚠️ No están en el grupo: ${noEncontrados.map((n) => `+${n}`).join(", ")}` : "")
    );

    const call = await voipClient.callGroup(grupo.jid, {
      durationMs: duracion * 1000,
      audioSource: filePath,
      metadata: meta,
      participants: seleccion,
    });
    console.log("[CALLMP3GROUP] Llamada creada:", {
      grupo: grupo.jid,
      participantes: seleccion.length,
      conNumero,
      soloLid: sinNumero,
      duracion,
    });

    setTimeout(() => {
      console.log("[CALLMP3GROUP] Estado de la llamada a los 4 s:", call.state);
    }, 4000);

    let conectado = false;
    call.on?.("connected", () => {
      conectado = true;
      console.log("[CALLMP3GROUP] Alguien contestó.");
    });

    // Si en 30 s nadie recibe la llamada, se corta para no dejar el motor colgado.
    // "ringing" solo llega en llamadas entrantes, por eso miramos el estado.
    const corteTimer = setTimeout(() => {
      if (conectado || Number(call.state ?? 0) >= 2) return;
      console.log("[CALLMP3GROUP] Nadie recibió la llamada en 30 s; se corta.");
      try { call.end?.(); } catch { }
    }, ESPERA_SONIDO_MS);

    let limpiado = false;
    const cleanup = () => {
      if (limpiado) return;
      limpiado = true;
      clearTimeout(corteTimer);
      llamadaEnCurso = false;
      if (global.activeGroupCall === call) global.activeGroupCall = null;
      if (global.activeGroupCallCleanup === cleanup) global.activeGroupCallCleanup = null;

      try {
        if (filePath && fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log(`[CALLMP3GROUP] Archivo borrado: ${filePath}`);
        }
      } catch { }

      try {
        if (call && typeof call.end === "function") {
          call.end();
          console.log("[CALLMP3GROUP] Audio cortado a la fuerza.");
        }
      } catch { }

      liberarMotor();

      // Aviso al dueño para saber por qué no timbró, sin mirar la consola.
      if (!conectado) {
        try {
          m.reply?.(
            `⚠️ La llamada terminó sin que nadie contestara.\n` +
            `> Miembros llamados: ${seleccion.length}\n` +
            `> Con número: ${conNumero}\n` +
            `> Solo con LID: ${sinNumero}\n` +
            `> Estado final: ${call.state}`
          );
        } catch { }
      }
    };

    global.activeGroupCall = call;
    global.activeGroupCallCleanup = cleanup;

    call.on?.("ended", (reason) => {
      console.log("[CALLMP3GROUP] La llamada terminó:", reason || "sin motivo");
      cleanup();
    });

    call.on?.("error", (err) => {
      console.error("[CALLMP3GROUP] Error:", err?.message || err);
      cleanup();
    });

    await m.react?.("✅").catch?.(() => { });
  } catch (e) {
    llamadaEnCurso = false;
    liberarMotor();
    console.error("[CALLMP3GROUP]", e);
    try {
      if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch { }
    await m.react?.("❌").catch?.(() => { });
    return m.reply(`❌ Error: ${e?.message || e}`);
  }
}

export { pluginConfig as config, handler };
export default { config: pluginConfig, handler };
