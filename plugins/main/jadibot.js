/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { startJadibot, isJadibotActive } from "../../src/lib/features/jadibot-manager.js";

const pluginConfig = {
  name: "jadibot",
  alias: ["jadibotqr", "becomebot", "serbot"],
  category: "jadibot",
  description: "Convierte tu número en un bot (código de emparejamiento / QR)",
  usage: ".jadibot [número con código de país] o .jadibot qr",
  example: ".jadibot",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 15,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock }) {
  const arg0 = String(m.args?.[0] || "").trim().toLowerCase();
  const useQR = arg0 === "qr" || m.command === "jadibotqr";

  let targetJid = m.sender;
  if (targetJid?.endsWith("@lid") && sock?.getJid) {
    targetJid = sock.getJid(targetJid) || targetJid;
  }

  // Si se escribe el número a mano, se usa exactamente como lo mandó el usuario
  // (con su código de país). No se agrega ningún prefijo: sirve para cualquier país.
  if (!useQR && arg0 && /^\+?[0-9]{9,15}$/.test(arg0.replace(/[\s-]/g, ""))) {
    const num = arg0.replace(/[^0-9]/g, "");
    if (num.startsWith("0")) {
      return m.reply(
        `❌ *ɴᴜ́ᴍᴇʀᴏ ɪɴᴄᴏᴍᴘʟᴇᴛᴏ*\n\n` +
          `> Escribe tu número con el *código de tu país* y sin el 0 del principio.\n` +
          `> Ejemplo: \`${m.prefix || "."}jadibot 1234567890\` → código de país + número\n\n` +
          `> O simplemente envía \`${m.prefix || "."}jadibot\` y uso tu propio número.`
      );
    }
    targetJid = `${num}@s.whatsapp.net`;
  }

  if (!targetJid || !targetJid.includes("@s.whatsapp.net")) {
    return m.reply(
      `❌ No se pudo identificar tu número de WhatsApp.\n` +
        `> Prueba con: \`${m.prefix || "."}jadibot\` (usa tu propio número)\n` +
        `> O escríbelo a mano con el código de tu país, sin el 0 y sin el +.`
    );
  }

  const cleanNum = targetJid.replace(/@.+/g, "").split(":")[0].replace(/[^0-9]/g, "");
  targetJid = `${cleanNum}@s.whatsapp.net`;

  if (isJadibotActive(targetJid)) {
    return m.reply(
      `⚠️ *ᴊᴀᴅɪʙᴏᴛ ʏᴀ ᴀᴄᴛɪᴠᴏ*\n\n` +
        `> El número *@${cleanNum}* ya es un bot.\n` +
        `> Escribe \`${m.prefix || "."}stopjadibot\` para detenerlo.`,
      { mentions: [targetJid] }
    );
  }

  if (useQR) {
    await m.reply(
      `🤖 *ᴊᴀᴅɪʙᴏᴛ — ᴍᴏᴅᴏ ǫʀ*\n\n` +
        `> 📱 Objetivo: *@${cleanNum}*\n` +
        `> ⏳ Preparando la conexión...\n` +
        `> Escanea el código QR que se enviará.`,
      { mentions: [targetJid] }
    );
  } else {
    await m.reply(
      `🤖 *ᴊᴀᴅɪʙᴏᴛ — ᴄᴏ́ᴅɪɢᴏ ᴅᴇ ᴇᴍᴘᴀʀᴇᴊᴀᴍɪᴇɴᴛᴏ*\n\n` +
        `> 📱 Objetivo: *@${cleanNum}*\n` +
        `> ⏳ Preparando la conexión y solicitando el código...`,
      { mentions: [targetJid] }
    );
  }

  try {
    await startJadibot(sock, m, targetJid, !useQR);
  } catch (e) {
    // Evita el mensaje duplicado si startJadibot ya avisó del error en el chat
    if (!e?.alreadyNotified) {
      await m.reply(
        `❌ *ᴊᴀᴅɪʙᴏᴛ ꜰᴀʟʟɪᴅᴏ*\n\n` +
          `> ${e.message || "Ocurrió un error al iniciar jadibot."}`
      );
    }
  }
}

export { pluginConfig as config, handler };
