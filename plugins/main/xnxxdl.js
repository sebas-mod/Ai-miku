/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import axios from "axios";
import { isMenu18Enabled } from "../../src/settings/menu18.js";

const pluginConfig = {
  name: "xnxxdl",
  alias: ["xnxx", "xnxxdownload"],
  category: "nsfw",
  description: "Descarga un video de xnxx desde su enlace",
  usage: ".xnxxdl <enlace>",
  example: ".xnxxdl https://www.xnxx.com/video-xxxx/titulo",
  isOwner: false,
  isPremium: true,
  isRegistered: true,
  isGroup: false,
  isPrivate: false,
  cooldown: 20,
  energi: 0,
  isEnabled: true,
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

function buscar(texto, patron) {
  const m = texto.match(patron);
  return m ? m[1] : null;
}

async function xnxxdl(enlace) {
  const { data: html } = await axios.get(enlace, {
    timeout: 30000,
    headers: { "user-agent": UA },
    responseType: "text",
  });

  const titulo =
    buscar(html, /<meta property="og:title" content="([^"]*)"/i) ||
    "video-xnxx";
  const alto = buscar(html, /setVideoUrlHigh\('([^']+)'\)/i);
  const bajo = buscar(html, /setVideoUrlLow\('([^']+)'\)/i);
  const video = alto || bajo;

  if (!video) throw new Error("No encontré el video en esa página.");

  return { titulo, video };
}

async function handler(m, { sock, text, prefix, db }) {
  if (!isMenu18Enabled(db)) {
    return m.reply(
      "🔒 *MENÚ +18 DESACTIVADO*\n\n" +
        "> El dueño todavía no habilitó este menú.",
    );
  }

  const enlace = String(text || "").trim();
  if (!/^https?:\/\//i.test(enlace) || !/xnxx\./i.test(enlace)) {
    return m.reply(
      "🔞 *DESCARGA DE XNXX*\n\n" +
        "> Pasame el enlace del video:\n" +
        "> `" + prefix + "xnxxdl https://www.xnxx.com/video-xxxx/titulo`",
    );
  }

  await m.react("🕒");

  try {
    const { titulo, video } = await xnxxdl(enlace);
    await sock.sendMessage(
      m.chat,
      {
        document: { url: video },
        mimetype: "video/mp4",
        fileName: titulo.replace(/[\\/:*?"<>|]/g, "").slice(0, 80) + ".mp4",
        caption: "🔞 *" + titulo + "*",
      },
      { quoted: m },
    );
    await m.react("✅");
  } catch (e) {
    await m.react("❌");
    return m.reply("❌ " + e.message);
  }
}

export { pluginConfig as config, handler };
