/**
 * Plugin: Reporte al Owner
 * Envía un mensaje del usuario al chat privado del dueño del bot.
 */
import config from "../../config.js";

const pluginConfig = {
  name: "reporte",
  alias: ["report", "reportar", "reportarbug", "bug"],
  category: "main",
  description: "Envía un reporte o mensaje al chat privado del dueño del bot.",
  usage: ".reporte <mensaje>",
  example: ".reporte El comando .sticker no funciona en grupos",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 30,
  energi: 0,
  isEnabled: true,
};

function cleanNumber(value) {
  return String(value || "").replace(/[^0-9]/g, "");
}

function normalizeJid(value) {
  if (!value) return "";
  const raw = String(value).split(":")[0];
  return raw.includes("@") ? raw : `${raw}@s.whatsapp.net`;
}

async function handler(m, { sock, config: botConfig, prefix, command, args, text }) {
  const reporte = (text || args.join(" ")).trim();

  if (!reporte) {
    await m.reply(
      `⚠️ *REPORTE VACÍO*\n\n` +
        `Debes escribir un mensaje para enviar al dueño.\n\n` +
        `Ejemplo:\n` +
        `${prefix || "."}${command || "reporte"} El comando .sticker falla al convertir videos`
    );
    return;
  }

  const ownerNumbers = [...new Set([...(botConfig?.owner?.number || []), ...(global.owner || [])])]
    .map(cleanNumber)
    .filter(Boolean);

  if (!ownerNumbers.length) {
    await m.reply("❌ No hay un dueño configurado en el bot. No se puede enviar el reporte.");
    return;
  }

  const senderNumber = cleanNumber(m.sender);
  const senderName = m.pushName || "Usuario";
  const chatName = m.isGroup ? "Grupo" : "Chat privado";
  const chatId = m.chat;

  const mensajeOwner =
    `📩 *NUEVO REPORTE*\n\n` +
    `╭┈┈⬡「 📋 *INFO* 」\n` +
    `┃ 👤 Usuario: ${senderName}\n` +
    `┃ 📱 Número: +${senderNumber}\n` +
    `┃ 💬 Origen: ${chatName}\n` +
    `┃ 🆔 Chat: ${chatId}\n` +
    `╰┈┈┈┈┈┈┈┈⬡\n\n` +
    `📝 *Mensaje:*\n${reporte}\n\n` +
    `> Enviado desde ${botConfig?.bot?.name || "Ai Miku"}`;

  let enviado = 0;
  for (const number of ownerNumbers) {
    const ownerJid = normalizeJid(number);
    try {
      await sock.sendMessage(ownerJid, { text: mensajeOwner });
      enviado++;
    } catch (err) {
      console.error("[REPORTE] Error enviando al owner:", err?.message || err);
    }
  }

  if (enviado > 0) {
    await m.reply(
      `✅ *REPORTE ENVIADO*\n\n` +
        `Tu mensaje fue entregado al dueño del bot.\n` +
        `Gracias por ayudar a mejorar ${botConfig?.bot?.name || "Ai Miku"} 🙏`
    );
  } else {
    await m.reply("❌ No se pudo enviar el reporte. Intenta más tarde.");
  }
}

export { pluginConfig as config, handler };