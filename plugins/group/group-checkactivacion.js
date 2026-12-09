/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../../src/lib/data/database.js";
import * as timeHelper from "../../src/lib/core/time.js";

const pluginConfig = {
  name: "checkactivacion",
  alias: ["verificaractivacion", "restanteactivacion", "estadoactivacion", "checkactiv"],
  category: "group",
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

function formatCountdown(expiredAt, isLifetime) {
  if (isLifetime) return { text: "Permanente ♾️", expired: false };
  const diff = expiredAt - Date.now();
  if (diff <= 0) return { text: "EXPIRADO", expired: true };
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  let text = "";
  if (days > 0) text += `${days} días `;
  if (hours > 0) text += `${hours} horas `;
  if (minutes > 0 && days === 0) text += `${minutes} minutos`;
  return { text: text.trim(), expired: false };
}

async function handler(m) {
  const db = getDatabase();
  const activations = db.setting("activations") || [];
  const act = activations.find((a) => a.groupId === m.chat && !a.expired);

  if (!act) {
    // maybe expired one exists
    const expired = activations.find((a) => a.groupId === m.chat && a.expired);
    if (expired) {
      return m.reply(
        `❌ *ACTIVACIÓN EXPIRADA*\n\n` +
          `Grupo: *${expired.groupName}*\n` +
          `Venció: *${timeHelper.fromTimestamp(expired.expiresAt, "D MMMM YYYY HH:mm")}*\n\n` +
          `Contacta al dueño para renovar.`,
      );
    }
    return m.reply(
      `ℹ️ Este grupo no tiene una activación registrada.\n\nContacta al dueño del bot para activarlo.`,
    );
  }

  const countdown = formatCountdown(act.expiresAt, act.isLifetime);
  const expiredStr = act.isLifetime
    ? "Permanente"
    : timeHelper.fromTimestamp(act.expiresAt, "D MMMM YYYY HH:mm");
  const startStr = timeHelper.fromTimestamp(act.startAt, "D MMMM YYYY HH:mm");

  if (countdown.expired) {
    act.expired = true;
    db.setting("activations", activations);
    db.db.write();
    return m.reply(
      `❌ *ACTIVACIÓN EXPIRADA*\n\n` +
        `Grupo: *${act.groupName}*\n` +
        `Venció: *${expiredStr}*\n\n` +
        `Contacta al dueño para renovar.`,
    );
  }

  m.react(countdown.expired ? "❌" : "⏱️");
  let text = `⏱️ *ESTADO DE ACTIVACIÓN*\n\n`;
  text += `Grupo: *${act.groupName}*\n`;
  text += `Comprador: *${act.buyerName}*\n`;
  text += `Inicio: *${startStr}*\n`;
  text += `Tiempo restante: *${countdown.text}*\n`;
  text += `Vence: *${expiredStr}*\n`;

  return m.reply(text);
}

export { pluginConfig as config, handler };
