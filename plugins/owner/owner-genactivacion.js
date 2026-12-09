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
import { Button } from "../../src/lib/core/builder.js";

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
  const s = String(str).toLowerCase().trim().replace(/\s+/g, "");
  if (["lifetime", "permanente", "infinito", "perm"].includes(s)) return Infinity;
  const m = s.match(/^(\d+)(h|hr|hrs|hora|horas|d|dia|dias|day|days|sem|semana|semanas|w|week|weeks|m|mes|meses|month|months)?$/i);
  if (!m) return null;
  const value = parseInt(m[1]);
  if (!value || value < 1) return null;
  const unit = (m[2] || "d").toLowerCase();
  const mult = {
    h: 3600000, hr: 3600000, hrs: 3600000, hora: 3600000, horas: 3600000,
    d: 86400000, dia: 86400000, dias: 86400000, day: 86400000, days: 86400000,
    sem: 604800000, semana: 604800000, semanas: 604800000, w: 604800000, week: 604800000, weeks: 604800000,
    m: 2592000000, mes: 2592000000, meses: 2592000000, month: 2592000000, months: 2592000000,
  };
  return value * (mult[unit] || 86400000);
}

function formatDuration(ms) {
  if (ms === Infinity) return "Permanente";
  const totalHours = Math.round(ms / 3600000);
  if (totalHours < 24) return `${totalHours} hora${totalHours === 1 ? "" : "s"}`;
  const days = Math.round(ms / 86400000);
  if (days % 30 === 0) {
    const months = days / 30;
    return `${months} mes${months === 1 ? "" : "es"}`;
  }
  return `${days} día${days === 1 ? "" : "s"}`;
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

  if (parts.length < 1 || !parts[0]) {
    return m.reply(
      `📝 *GENERAR CÓDIGO DE ACTIVACIÓN*\n\n` +
        `Formato: *${m.prefix}genactivacion <duración>*\n\n` +
        `Ejemplos:\n` +
        `• ${m.prefix}genactivacion 1dia\n` +
        `• ${m.prefix}genactivacion 1hora\n` +
        `• ${m.prefix}genactivacion 1mes\n` +
        `• ${m.prefix}genactivacion 2meses\n` +
        `• ${m.prefix}genactivacion permanente\n\n` +
        `Duración: 1h/1hora, 1d/1dia, 1semana, 1mes/2meses, permanente.\n` +
        `La fecha de inicio se toma automáticamente al generar.\n` +
        `El comprador y su etiqueta se guardan cuando canjee el código en el grupo.`,
    );
  }

  let durationStr = parts[0];
  let rest = parts.slice(1);
  if (!usedPipe && rest.length >= 1 && /^\d+$/.test(parts[0]) && /^(h|hr|hrs|hora|horas|d|dia|dias|day|days|sem|semana|semanas|w|week|weeks|m|mes|meses|month|months)$/i.test(parts[1])) {
    durationStr = parts[0] + parts[1];
    rest = parts.slice(2);
  }

  let startAt = Date.now();
  let number = "";
  let name = "";

  if (rest.length === 1) {
    // numero/@mencion o inicio
    const maybeStart = parseStartDate(rest[0]);
    const maybeNum = String(rest[0]).replace(/[^0-9]/g, "");
    if (maybeStart && !maybeNum) startAt = maybeStart;
    else { number = maybeNum || mentionedNum; name = mentionedNum && number === mentionedNum ? (m.quoted?.pushName || m.quoted?.name || "") : ""; }
  } else if (rest.length === 2) {
    const maybeStart = parseStartDate(rest[0]);
    const maybeNum = String(rest[0]).replace(/[^0-9]/g, "");
    if (maybeStart && !maybeNum) {
      startAt = maybeStart;
      number = String(rest[1]).replace(/[^0-9]/g, "") || mentionedNum;
      name = mentionedNum && number === mentionedNum ? (m.quoted?.pushName || m.quoted?.name || "") : "";
    } else {
      number = maybeNum || mentionedNum;
      name = rest[1].trim();
    }
  } else if (rest.length >= 3) {
    const maybeStart = parseStartDate(rest[0]);
    if (maybeStart) {
      startAt = maybeStart;
      number = String(rest[1]).replace(/[^0-9]/g, "") || mentionedNum;
      name = joinName(rest.slice(2));
    } else {
      number = String(rest[0]).replace(/[^0-9]/g, "") || mentionedNum;
      name = joinName(rest.slice(1));
    }
  }

  if (!number && mentionedNum) number = mentionedNum;
  if (!name && mentionedNum && number === mentionedNum) {
    name = m.quoted?.pushName || m.quoted?.name || String(number);
  }
  // nombre/número opcionales: se completan cuando el comprador canjea el código

  const durationMs = parseDuration(durationStr);
  if (!durationMs) {
    return m.reply(`❌ Duración no válida. Usa: 1h, 1dia, 7dias, 1semana, 1mes, 2meses, permanente.`);
  }

  if (!startAt) {
    return m.reply(`❌ Fecha de inicio no válida. Usa DD/MM/YYYY (ej: 15/05/2026) o "hoy".`);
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
      `Hola${name ? ` *${name}*` : ""}, tu código de activación del bot es:\n\n` +
      `*${code}*\n\n` +
      `📅 Inicio del alquiler: *${startFmt}*\n` +
      `📆 Vencimiento: *${expiryFmt}*\n` +
      `⏱️ Duración: *${formatDuration(durationMs)}*\n\n` +
      `Para activar el bot en tu grupo, escribe en el grupo:\n` +
      `*.activarbot ${code}*\n\n` +
      `_El código es de un solo uso. Cuando se active, recibirás la confirmación._`;

    const jid = number ? `${number}@s.whatsapp.net` : null;
    let sentPv = false;
    if (jid) {
      try {
        await sock.sendMessage(jid, { text: buyerMsg, mentions: [jid] });
        sentPv = true;
      } catch {}
    }

    await m.react("✅");
    const buyerLine = number ? `Comprador: *${name || number}*\nNúmero: @${number}\n` : `Comprador: *(se asigna al canjear el código)*\n`;
    const teks =
      `✅ *CÓDIGO GENERADO*\n\n` +
        `Código: *${code}*\n` +
        buyerLine +
        `Inicio: *${startFmt}*\n` +
        `Vencimiento: *${expiryFmt}*\n` +
        `Duración: *${formatDuration(durationMs)}*\n\n` +
        (jid
          ? (sentPv
              ? `El código se envió al PV del comprador.`
              : `⚠️ No se pudo enviar el PV al comprador (debe iniciar chat con el bot). Entrégale el código manualmente.`)
          : `Entrega este código al comprador. Cuando lo canjee en el grupo, se guardará su etiqueta/número en la lista.`);

    try {
      const btn = new Button(sock)
        .setBody(teks)
        .setFooter(config.bot?.name || "Ai Miku")
        .addButton("cta_copy", {
          display_text: "📋 Copiar código",
          copy_code: code,
        });
      return await btn.send(m.chat, { quoted: m.raw || m, ...(jid ? { contextInfo: { mentionedJid: [jid] } } : {}) });
    } catch {
      return m.reply(teks, jid ? { mentions: [jid] } : {});
    }
  } catch (error) {
    await m.react("☢");
    return m.reply("❌ Error al generar el código.");
  }
}

export { pluginConfig as config, handler };
