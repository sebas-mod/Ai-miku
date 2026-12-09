/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import config from "../../config.js";
import { getDatabase } from "../../src/lib/data/database.js";
import moment from "moment-timezone";

const TZ = "America/Argentina/Buenos_Aires";

const pluginConfig = {
  name: "genactivacion",
  alias: ["generarcodigo", "crearactivacion", "genactiv", "codigoactivacion"],
  category: "alquiler",
  description: "Genera un código de activación de un solo uso para un comprador",
  usage: ".genactivacion <duración> | <número/@tag> | <nombre>",
  example: ".genactivacion 30d | 54911223344 | Juan Perez",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function parseDuration(str) {
  if (!str) return null;
  const s = String(str).toLowerCase().trim();
  if (["lifetime", "permanente", "infinito"].includes(s)) return Infinity;
  const match = s.match(/^(\d+)([dhm])$/);
  if (match) {
    const value = parseInt(match[1]);
    const unit = match[2];
    const mult = { h: 3600000, d: 86400000, m: 2592000000 };
    return value * (mult[unit] || 86400000);
  }
  if (/^\d+$/.test(s)) return parseInt(s) * 86400000;
  return null;
}

function formatDuration(ms) {
  if (ms === Infinity) return "Permanente";
  const days = Math.round(ms / 86400000);
  if (days >= 1) return `${days} día${days === 1 ? "" : "s"}`;
  const hours = Math.round(ms / 3600000);
  return `${hours} hora${hours === 1 ? "" : "s"}`;
}

function parseStartDate(str) {
  if (!str) return null;
  const s = String(str).trim().toLowerCase();
  if (["hoy", "ahora", "now"].includes(s)) return Date.now();
  // formatos: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, opcional HH:mm con _ o - o ,
  const normalized = s.replace(",", " ").replace("_", " ");
  const formats = [
    "DD/MM/YYYY HH:mm",
    "DD-MM-YYYY HH:mm",
    "YYYY-MM-DD HH:mm",
    "DD/MM/YYYY",
    "DD-MM-YYYY",
    "YYYY-MM-DD",
  ];
  const m = moment.tz(normalized, formats, true, TZ);
  if (!m.isValid()) return null;
  return m.valueOf();
}

function fmtDate(ts) {
  if (!ts) return "Permanente";
  return moment.tz(ts, TZ).format("DD/MM/YYYY HH:mm [(GMT-3)]");
}

function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

async function handler(m, { sock }) {
  const db = getDatabase();
  const raw = (m.text || "").slice((m.prefix || "").length + (m.command || "").length).trim();
  const usedPipe = raw.includes("|");
  const parts = usedPipe
    ? raw.split("|").map((s) => s.trim()).filter(Boolean)
    : (m.args || []);
  const joinName = (arr) => arr.join(usedPipe ? " | " : " ").trim();

  const mentioned = m.mentionedJid?.[0] || m.quoted?.sender || null;
  const mentionedNum = mentioned ? String(mentioned).split("@")[0].replace(/[^0-9]/g, "") : "";

  if (parts.length < 2) {
    return m.reply(
      `📝 *GENERAR CÓDIGO DE ACTIVACIÓN*\n\n` +
        `Formato: *${m.prefix}genactivacion <duración> | <número> | <nombre>*\n\n` +
        `Ejemplos:\n` +
        `• ${m.prefix}genactivacion 30d | 54911223344 | Juan Perez\n` +
        `• ${m.prefix}genactivacion 7d | @usuario\n` +
        `• ${m.prefix}genactivacion permanente | 54911223344 | Juan\n\n` +
        `Duración: 30 / 30d / 12h / 1m / permanente\n` +
        `La fecha de inicio se toma automáticamente (hora local).\n` +
        `También puedes incluir inicio: *${m.prefix}genactivacion 30d | 15/05/2026 | 54911223344 | Juan*`,
    );
  }

  const durationStr = parts[0];
  let startAt = Date.now();
  let number = "";
  let name = "";

  if (parts.length === 2) {
    // duracion | numero/o @mencion
    number = String(parts[1]).replace(/[^0-9]/g, "") || mentionedNum;
    name = mentionedNum && number === mentionedNum ? (m.quoted?.pushName || m.quoted?.name || "") : "";
  } else if (parts.length === 3) {
    // duracion | inicio | numero  OR  duracion | numero | nombre
    const maybeStart = parseStartDate(parts[1]);
    const maybeNum = String(parts[1]).replace(/[^0-9]/g, "");
    if (maybeStart && !maybeNum) {
      startAt = maybeStart;
      number = String(parts[2]).replace(/[^0-9]/g, "") || mentionedNum;
      name = mentionedNum && number === mentionedNum ? (m.quoted?.pushName || m.quoted?.name || "") : "";
    } else {
      number = maybeNum || mentionedNum;
      name = parts[2].trim();
    }
  } else {
    // duracion | inicio | numero | nombre...
    const maybeStart = parseStartDate(parts[1]);
    if (maybeStart) {
      startAt = maybeStart;
      number = String(parts[2]).replace(/[^0-9]/g, "") || mentionedNum;
      name = joinName(parts.slice(3));
    } else {
      // duracion | numero | nombre | ...
      number = String(parts[1]).replace(/[^0-9]/g, "") || mentionedNum;
      name = joinName(parts.slice(2));
    }
  }

  if (!number && mentionedNum) number = mentionedNum;
  if (!name && mentionedNum && number === mentionedNum) {
    name = m.quoted?.pushName || m.quoted?.name || String(number);
  }
  if (!name) name = String(number);

  const durationMs = parseDuration(durationStr);
  if (!durationMs) {
    return m.reply(`❌ Duración no válida. Usa días (30) o 30d/12h/1m (permanente = lifetime).`);
  }

  if (!startAt) {
    return m.reply(`❌ Fecha de inicio no válida. Usa DD/MM/YYYY (ej: 15/05/2026) o "hoy".`);
  }

  if (!number || number.length < 8) {
    return m.reply(`❌ Número no válido. Ejemplo: ${m.prefix}genactivacion 30d | 54911223344 | Juan`);
  }

  await m.react("🕕");

  try {
    const codes = db.setting("activationCodes") || {};
    let code = genCode();
    while (codes[code]) code = genCode();

    const expiresAt = durationMs === Infinity ? 0 : startAt + durationMs;
    const isLifetime = durationMs === Infinity;

    codes[code] = {
      code,
      buyerName: name,
      buyerNumber: number,
      durationMs,
      startAt,
      expiresAt,
      createdAt: Date.now(),
      used: false,
    };
    db.setting("activationCodes", codes);
    db.db.write();

    const startFmt = fmtDate(startAt);
    const expiryFmt = isLifetime ? "Permanente ♾️" : fmtDate(expiresAt);

    const buyerMsg =
      `🎫 *CÓDIGO DE ACTIVACIÓN*\n\n` +
      `Hola *${name}*, tu código de activación del bot es:\n\n` +
      `*${code}*\n\n` +
      `📅 Inicio del alquiler: *${startFmt}*\n` +
      `📆 Vencimiento: *${expiryFmt}*\n` +
      `⏱️ Duración: *${formatDuration(durationMs)}*\n\n` +
      `Para activar el bot en tu grupo, escribe en el grupo:\n` +
      `*.activarbot ${code}*\n\n` +
      `_El código es de un solo uso. Cuando se active, recibirás la confirmación._`;

    const jid = `${number}@s.whatsapp.net`;
    let sentPv = false;
    try {
      await sock.sendMessage(jid, { text: buyerMsg, mentions: [jid] });
      sentPv = true;
    } catch {}

    await m.react("✅");
    return m.reply(
      `✅ *CÓDIGO GENERADO*\n\n` +
        `Código: *${code}*\n` +
        `Comprador: *${name}*\n` +
        `Número: @${number}\n` +
        `Inicio: *${startFmt}*\n` +
        `Vencimiento: *${expiryFmt}*\n` +
        `Duración: *${formatDuration(durationMs)}*\n\n` +
        (sentPv
          ? `El código se envió al PV del comprador.`
          : `⚠️ No se pudo enviar el PV al comprador (debe iniciar chat con el bot). Entrégale el código manualmente.`),
      { mentions: [jid] },
    );
  } catch (error) {
    await m.react("☢");
    return m.reply("❌ Error al generar el código.");
  }
}

export { pluginConfig as config, handler };
