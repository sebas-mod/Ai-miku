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
  name: "activarbot",
  alias: ["canjear", "redeem", "activarclave", "codigoactivar"],
  category: "alquiler",
  description: "Activa el bot en este grupo con un código de activación",
  usage: ".activarbot <código>",
  example: ".activarbot ABCD1234",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function fmtDate(ts) {
  if (!ts) return "Permanente ♾️";
  return moment.tz(ts, TZ).format("DD/MM/YYYY HH:mm [(GMT-3)]");
}

function formatDuration(ms) {
  if (ms === Infinity || !ms) return "Permanente";
  const totalHours = Math.round(ms / 3600000);
  if (totalHours < 24) return `${totalHours} hora${totalHours === 1 ? "" : "s"}`;
  const days = Math.round(ms / 86400000);
  if (days % 30 === 0) {
    const months = days / 30;
    return `${months} mes${months === 1 ? "" : "es"}`;
  }
  return `${days} día${days === 1 ? "" : "s"}`;
}

async function handler(m, { sock }) {
  const db = getDatabase();
  const code = (m.args || []).join("").trim().toUpperCase();
  if (!code) {
    return m.reply(
      `🎫 *ACTIVAR BOT*\n\n` +
        `Uso: *${m.prefix}activarbot <código>*\n\n` +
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

    const activations = db.setting("activations") || [];
    const existing = activations.find((a) => a.groupId === m.chat && !a.expired);
    if (existing) {
      await m.react("❌");
      return m.reply(
        `⚠️ Este grupo ya tiene una activación activa.\n\n` +
          `Vence: *${fmtDate(existing.expiresAt)}*\n` +
          `Usa *${m.prefix}checkactivacion* para ver el estado.`,
      );
    }

    const now = Date.now();
    const startAt = typeof entry.startAt === "number" ? entry.startAt : now;
    const isLifetime = entry.durationMs === Infinity || entry.expiresAt === 0 && entry.durationMs === Infinity;
    const expiresAt = isLifetime
      ? 0
      : (typeof entry.expiresAt === "number" && entry.expiresAt > 0
          ? entry.expiresAt
          : (entry.durationMs === Infinity ? 0 : startAt + (entry.durationMs || 0)));

    let groupName = m.chat.split("@")[0];
    try {
      const meta = await sock.groupMetadata(m.chat);
      groupName = meta?.subject || groupName;
    } catch {}

    const activator = m.sender;
    const activatorNum = String(activator).split("@")[0];

    const activation = {
      code,
      groupId: m.chat,
      groupName,
      buyerName: m.pushName || entry.buyerName || activatorNum,
      buyerNumber: activatorNum,
      startAt,
      expiresAt: isLifetime ? 0 : expiresAt,
      isLifetime,
      reminded: false,
      expired: false,
      activatedBy: activator,
      activatedByName: m.pushName || activatorNum,
      activatedAt: now,
    };

    activations.push(activation);
    db.setting("activations", activations);

    entry.used = true;
    entry.usedAt = now;
    entry.usedBy = activator;
    entry.usedByGroup = m.chat;
    codes[code] = entry;
    db.setting("activationCodes", codes);
    db.db.write();

    const startFmt = fmtDate(startAt);
    const expiryFmt = isLifetime ? "Permanente ♾️" : fmtDate(expiresAt);

    // Notificar al comprador por PV (etiquetando/mencionando a quien activó)
    const buyerNum = String(entry.buyerNumber || activatorNum || "").replace(/[^0-9]/g, "");
    const buyerJid = buyerNum ? `${buyerNum}@s.whatsapp.net` : null;
    let buyerNotified = false;
    if (buyerJid) {
      try {
        await sock.sendMessage(buyerJid, {
          text:
            `✅ *BOT ACTIVADO*\n\n` +
            `Tu bot ya fue activado en el grupo *${groupName}*.\n\n` +
            `👤 Activado por: @${activatorNum}\n` +
            `📅 Inicio del alquiler: *${startFmt}*\n` +
            `📆 Vencimiento: *${expiryFmt}*\n` +
            `⏱️ Duración: *${isLifetime ? "Permanente" : formatDuration(entry.durationMs || 0)}*\n\n` +
            `_Se te avisará un día antes del vencimiento._`,
          mentions: [activator],
        });
        buyerNotified = true;
      } catch {}
    }

    await m.react("✅");
    return m.reply(
      `✅ *BOT ACTIVADO*\n\n` +
        `Grupo: *${groupName}*\n` +
        `Comprador: *${entry.buyerName}*\n` +
        `Activado por: @${activatorNum}\n` +
        `Inicio: *${startFmt}*\n` +
        `Vence: *${expiryFmt}*\n` +
        `Duración: *${isLifetime ? "Permanente" : formatDuration(entry.durationMs || 0)}*\n\n` +
        (buyerNotified
          ? `Se notificó al comprador por privado.`
          : `⚠️ No se pudo notificar al comprador por privado.`),
      { mentions: [activator] },
    );
  } catch (error) {
    await m.react("☢");
    return m.reply("❌ Error al activar el código.");
  }
}

export { pluginConfig as config, handler };
