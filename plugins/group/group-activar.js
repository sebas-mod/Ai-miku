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
  name: "activar",
  alias: ["activarbot", "activacion", "activarcodigo", "redeem"],
  category: "group",
  description: "Activa el bot en este grupo con un código de activación",
  usage: ".activar <código>",
  example: ".activar ABCD1234",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock }) {
  const db = getDatabase();
  const code = (m.args || []).join("").trim().toUpperCase();
  if (!code) {
    return m.reply(
      `🎫 *ACTIVAR BOT*\n\n` +
        `Uso: *${m.prefix}activar <código>*\n\n` +
        `Ingresa el código que te envió el dueño del bot.`,
    );
  }

  await m.react("🕕");

  try {
    const codes = db.setting("activationCodes") || {};
    const entry = codes[code];

    if (!entry) {
      await m.react("❌");
      return m.reply(`❌ Código no válido.`);
    }
    if (entry.used) {
      await m.react("❌");
      return m.reply(`❌ Este código ya fue usado.`);
    }

    const now = Date.now();
    const expiresAt =
      entry.durationMs === Infinity ? 0 : now + entry.durationMs;
    const isLifetime = entry.durationMs === Infinity;

    let groupName = m.chat.split("@")[0];
    try {
      const meta = await sock.groupMetadata(m.chat);
      groupName = meta?.subject || groupName;
    } catch {}

    const activation = {
      code,
      groupId: m.chat,
      groupName,
      buyerName: entry.buyerName,
      buyerNumber: entry.buyerNumber,
      startAt: now,
      expiresAt: isLifetime ? 0 : expiresAt,
      isLifetime,
      reminded: false,
      expired: false,
      activatedBy: m.sender,
    };

    const activations = db.setting("activations") || [];
    activations.push(activation);
    db.setting("activations", activations);

    entry.used = true;
    entry.usedAt = now;
    entry.usedByGroup = m.chat;
    codes[code] = entry;
    db.setting("activationCodes", codes);
    db.db.write();

    // Notify buyer PV with expiry date
    const jid = `${entry.buyerNumber}@s.whatsapp.net`;
    const expiryStr = isLifetime
      ? "Permanente"
      : timeHelper.fromTimestamp(expiresAt, "D MMMM YYYY HH:mm");
    try {
      await sock.sendMessage(jid, {
        text:
          `✅ *ACTIVACIÓN COMPLETADA*\n\n` +
          `El bot se activó en el grupo *${groupName}*.\n\n` +
          `Inicio: *${timeHelper.fromTimestamp(now, "D MMMM YYYY HH:mm")}*\n` +
          `Vencimiento: *${expiryStr}*\n\n` +
          `_Se te avisará un día antes del vencimiento._`,
      });
    } catch {}

    await m.react("✅");
    return m.reply(
      `✅ *BOT ACTIVADO*\n\n` +
        `Grupo: *${groupName}*\n` +
        `Comprador: *${entry.buyerName}*\n` +
        `Duración: *${isLifetime ? "Permanente" : Math.round(entry.durationMs / 86400000) + " días"}*\n` +
        `Vence: *${expiryStr}*\n\n` +
        `El comprador fue notificado por PV.`,
    );
  } catch (error) {
    await m.react("☢");
    return m.reply("❌ Error al activar el código.");
  }
}

export { pluginConfig as config, handler };
