/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../../src/lib/data/database.js";
import moment from "moment-timezone";

const TZ = "America/Argentina/Buenos_Aires";

const pluginConfig = {
  name: "checkactivacion",
  alias: ["verificaractivacion", "restanteactivacion", "estadoactivacion", "checkactiv"],
  category: "alquiler",
  description: "Consulta el tiempo restante de activación del bot en este grupo",
  usage: ".checkactivacion",
  example: ".checkactivacion",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

function fmtDate(ts) {
  if (!ts) return "Permanente ♾️";
  return moment.tz(ts, TZ).format("DD/MM/YYYY HH:mm [(GMT-3)]");
}

function formatCountdown(expiresAt, isLifetime) {
  if (isLifetime) return { text: "Permanente ♾️", expired: false };
  const diff = expiresAt - Date.now();
  if (diff <= 0) return { text: "EXPIRADO", expired: true };
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  let text = "";
  if (days > 0) text += `${days} día${days === 1 ? "" : "s"} `;
  if (hours > 0) text += `${hours} hora${hours === 1 ? "" : "s"} `;
  if (minutes > 0 && days === 0) text += `${minutes} minuto${minutes === 1 ? "" : "s"}`;
  return { text: text.trim(), expired: false };
}

async function handler(m) {
  const db = getDatabase();
  const activations = db.setting("activations") || [];
  const act = activations.find((a) => a.groupId === m.chat && !a.expired);

  if (!act) {
    const expired = activations.find((a) => a.groupId === m.chat && a.expired);
    if (expired) {
      return m.reply(
        `❌ *ACTIVACIÓN EXPIRADA*\n\n` +
          `Grupo: *${expired.groupName}*\n` +
          `Inicio: *${fmtDate(expired.startAt)}*\n` +
          `Venció: *${fmtDate(expired.expiresAt)}*\n\n` +
          `Contacta al dueño para renovar.`,
      );
    }
    return m.reply(
      `ℹ️ Este grupo no tiene una activación registrada.\n\nContacta al dueño del bot para activarlo.`,
    );
  }

  const countdown = formatCountdown(act.expiresAt, act.isLifetime);

  if (countdown.expired) {
    act.expired = true;
    db.setting("activations", activations);
    db.db.write();
    return m.reply(
      `❌ *ACTIVACIÓN EXPIRADA*\n\n` +
        `Grupo: *${act.groupName}*\n` +
        `Inicio: *${fmtDate(act.startAt)}*\n` +
        `Venció: *${fmtDate(act.expiresAt)}*\n\n` +
        `Contacta al dueño para renovar.`,
    );
  }

  await m.react("⏱️");
  let text = `⏱️ *ESTADO DE ACTIVACIÓN*\n\n`;
  text += `Grupo: *${act.groupName}*\n`;
  text += `Comprador: *${act.buyerName}*\n`;
  text += `Inicio: *${fmtDate(act.startAt)}*\n`;
  text += `Tiempo restante: *${countdown.text}*\n`;
  text += `Vence: *${fmtDate(act.expiresAt)}*\n`;
  if (act.activatedBy) text += `Activado por: @${String(act.activatedBy).split("@")[0]}\n`;

  return m.reply(text, act.activatedBy ? { mentions: [act.activatedBy] } : {});
}

export { pluginConfig as config, handler };
