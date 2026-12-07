import fs from "fs";
import path from "path";
import { getDatabase } from "../../src/lib/data/database.js";

const audiosPath = path.resolve("./src/audios.json");
let audios = {};
try {
  audios = JSON.parse(fs.readFileSync(audiosPath));
} catch (e) {
  console.error("[❌] Error cargando src/audios.json:", e);
}

let handler = async (m, { conn }) => {
  const _arg = (m.text || m.body || "").trim().toLowerCase().split(/\s+/)[0];
  if (_arg === "activar" || _arg === "desactivar") {
    if (!m.isGroup) return m.reply("Este comando solo funciona en grupos.");
    try {
      const db = getDatabase();
      const enabled = _arg === "activar";
      db.setGroup(m.chat, { audios: enabled });
      return m.reply(enabled ? "✅ Audios automáticos activados en este grupo." : "❌ Audios automáticos desactivados en este grupo.");
    } catch (e) {
      console.error("[❌] Error toggling audios:", e);
      return m.reply("Ocurrió un error al cambiar la configuración.");
    }
  }
  const nombreBot = conn.user?.name || "Bot";
  const isPrincipal = conn === global.conn;
  const tipo = isPrincipal ? "Bot Oficial" : "Sub Bot";
  const taguser = "@" + m.sender.split("@")[0];
  const chatId = m.chat?.trim();
  const globalAudios = Object.keys(audios.global || {}).sort();
  const localAudios = Object.keys(audios[chatId] || {}).sort();
  const listaGlobal = globalAudios.map((v) => `* 🔊  _${v}_`).join("\n");
  const listaLocal = localAudios.map((v) => `* 🔊  _${v}_`).join("\n");

  let str = `\`Hola ${taguser} 💖彡\`

\`<MENU DE AUDIOS/>\`
> Escribe las palabras/frases tal como estan, no hace falta poner ningun prefijo (#, ., *, etc) 

${listaGlobal} ${listaLocal.length > 0 ? `\n\n---\n\n\`<LISTA LOCAL/>\`\n\n${listaLocal}` : ""}

*🅛🅞🅛🅘🅑🅞🅣-🅜🅓*`.trim();

  const contextInfo = {
    mentionedJid: await conn.parseMention(str),
    forwardingScore: 999,
    isForwarded: true,
  };
  if (process.env.CHANNEL_ID) {
    contextInfo.forwardedNewsletterMessageInfo = {
      newsletterJid: process.env.CHANNEL_ID,
      newsletterName: "LoliBot ✨️",
    };
  }

  const imgPath = path.resolve("./src/assets/thumbs/audiosmenu.jpg");
  let imgBuffer = null;
  try { imgBuffer = fs.readFileSync(imgPath); } catch (e) { console.error("[❌] No se pudo leer la imagen del menú de audios:", e); }
  if (imgBuffer) {
    await conn.sendMessage(m.chat, { image: imgBuffer, caption: str, contextInfo }, { quoted: m });
  } else {
    await conn.sendMessage(m.chat, { text: str, contextInfo }, { quoted: m });
  }
};
const pluginConfig = {
  name: "menuaudios",
  alias: ["menu2", "audios", "menú2", "memu2", "menuaudio", "menuaudios", "memuaudios", "memuaudio", "audio"],
  category: "audios",
  description: "Menú de audios automáticos",
  usage: ".audios",
  example: ".audios",
  isGroup: true,
  isEnabled: true,
};

handler.help = ["menu2", "audios", "audios activar", "audios desactivar"];
handler.tags = ["audios"];
handler.command = /^(menu2|audios|menú2|memu2|menuaudio|menuaudios|memuaudios|memuaudio|audios|audio)(\s+(activar|desactivar))?$/i;
handler.register = true;
export default handler;