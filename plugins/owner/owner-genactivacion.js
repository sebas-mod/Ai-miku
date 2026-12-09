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
import * as timeHelper from "../../src/lib/core/time.js";

const pluginConfig = {
  name: "genactivacion",
  alias: ["generarcodigo", "crearactivacion", "genactiv", "codigoactivacion"],
  category: "owner",
  description: "Genera un código de activación de un solo uso para un comprador",
  usage: ".genactivacion <duración> <número> <nombre>",
  example: ".genactivacion 30d 54911223344 Juan Perez",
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
  return `${days} días`;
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
  const args = m.args || [];
  if (args.length < 3) {
    return m.reply(
      `📝 *GENERAR CÓDIGO DE ACTIVACIÓN*\n\n` +
        `Formato: *${m.prefix}genactivacion <duración> <número> <nombre>*\n\n` +
        `Ejemplos:\n` +
        `• ${m.prefix}genactivacion 30d 54911223344 Juan Perez\n` +
        `• ${m.prefix}genactivacion 7 54911223344 Maria\n\n` +
        `Duración: número de días o 30d/12h/1m (permanente = lifetime)`,
    );
  }

  const durationStr = args[0];
  const number = String(args[1]).replace(/[^0-9]/g, "");
  const name = args.slice(2).join(" ").trim();

  const durationMs = parseDuration(durationStr);
  if (!durationMs) {
    return m.reply(`❌ Duración no válida. Usa días (30) o 30d/12h/1m.`);
  }
  if (!number || number.length < 8) {
    return m.reply(`❌ Número no válido.`);
  }
  if (!name) {
    return m.reply(`❌ Falta el nombre del comprador.`);
  }

  await m.react("🕕");

  try {
    const codes = db.setting("activationCodes") || {};
    let code = genCode();
    while (codes[code]) code = genCode();

    codes[code] = {
      code,
      buyerName: name,
      buyerNumber: number,
      durationMs,
      createdAt: Date.now(),
      used: false,
    };
    db.setting("activationCodes", codes);
    db.db.write();

    const expiresPreview = new Date(Date.now() + durationMs).toLocaleString("es-AR");

    // Send code to buyer PV
    const jid = `${number}@s.whatsapp.net`;
    try {
      await sock.sendMessage(jid, {
        text:
          `🎫 *CÓDIGO DE ACTIVACIÓN*\n\n` +
          `Hola *${name}*, tu código de activación del bot es:\n\n` +
          `*${code}*\n\n` +
          `Duración: *${formatDuration(durationMs)}*\n` +
          `Vence (si se activa ahora): *${expiresPreview}*\n\n` +
          `Para activar el bot en tu grupo, escribe en el grupo:\n` +
          `*.activar ${code}*\n\n` +
          `_El código es de un solo uso._`,
      });
    } catch (e) {
      // ignore send errors
    }

    await m.react("✅");
    return m.reply(
      `✅ *CÓDIGO GENERADO*\n\n` +
        `Código: *${code}*\n` +
        `Comprador: *${name}*\n` +
        `Número: *${number}*\n` +
        `Duración: *${formatDuration(durationMs)}*\n\n` +
        `El código se envió al PV del comprador (si fue posible).`,
    );
  } catch (error) {
    await m.react("☢");
    return m.reply("❌ Error al generar el código.");
  }
}

export { pluginConfig as config, handler };
