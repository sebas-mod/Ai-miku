/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import axios from "axios";
import { startLoading } from "../../src/lib/core/menu-loading.js";

const pluginConfig = {
  name: "ytdl3",
  alias: ["yt3", "ytdl2", "ytv2", "youtubedlv2"],
  category: "download",
  description: "Descarga audio o video de YouTube (servidor v2)",
  usage: ".ytdl3 <link> | .ytdl3 video <link>",
  example: ".ytdl3 https://youtu.be/xxxx",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 20,
  energi: 2,
  isEnabled: true,
};

const API_URL = "https://api-gura-test.onrender.com/download/ytdl-v2";

const FORMAT_WORDS = {
  audio: "mp3",
  mp3: "mp3",
  musica: "mp3",
  música: "mp3",
  cancion: "mp3",
  canción: "mp3",
  video: "mp4",
  mp4: "mp4",
  vid: "mp4",
};

function extractUrl(text) {
  const found = text.match(/https?:\/\/[^\s]+/i);
  return found ? found[0] : "";
}

const ayuda = (p) =>
  [
    "╭─── ❖ 『 📥 *YTDL 3* 』 ❖",
    "│",
    "│ 📎 Pasame el link del video de YouTube",
    "│",
    `│ 🎧 *${p}ytdl3* link  → audio MP3`,
    `│ 🎬 *${p}ytdl3 video* link  → video MP4`,
    "│",
    "│ ✨ También podés responder a un mensaje con el link ♡",
    "╰──────────────────❖",
  ].join("\n");

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const args = [...(m.args || [])];

  let formato = "mp3";
  const first = String(args[0] || "").toLowerCase();
  if (FORMAT_WORDS[first]) {
    formato = FORMAT_WORDS[first];
    args.shift();
  }

  const query = args.join(" ").trim() || (m.quoted?.text || "").trim();
  if (!query) return m.reply(ayuda(prefix));

  const url = extractUrl(query);
  if (!url || !/youtube\.com|youtu\.be/i.test(url)) {
    return m.reply(`❌ Eso no parece un link de YouTube.\n\n${ayuda(prefix)}`);
  }

  const esAudio = formato === "mp3";
  await m.react("🕕").catch(() => {});
  const carga = await startLoading(sock, m.chat, esAudio ? "música de YouTube" : "video de YouTube");

  try {
    const { data } = await axios.get(API_URL, {
      params: { url },
      timeout: 90000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });

    if (!data?.status || !data?.result) throw new Error(data?.message || "No se pudo obtener el archivo.");

    const info = data.result.metadata || {};
    const dl = data.result.download || {};
    const audio = dl.audio || {};
    const video = dl.video || dl.formats?.[0] || {};

    const title = String(info.title || "Video de YouTube").replace(/[\\/:*?"<>|]/g, "").trim();
    const mediaUrl = esAudio ? audio.mp3 || audio.m4a : video.url;
    if (!mediaUrl) throw new Error(esAudio ? "No se encontró enlace de audio." : "No se encontró enlace de video.");

    const ficha =
      `╭─── ❖ 『 ${esAudio ? "🎧" : "🎬"} *${esAudio ? "AUDIO" : "VIDEO"}* 』 ❖\n` +
      `│ 🎵 *${title}*\n` +
      (info.author ? `│ 👤 ${info.author}\n` : "") +
      (info.duration ? `│ ⏱ ${info.duration}\n` : "") +
      (esAudio
        ? audio.bitrateKbps
          ? `│ 💾 ${audio.bitrateKbps} kbps\n`
          : ""
        : (video.quality ? `│ 📺 ${video.quality}\n` : "") + (video.size ? `│ 💾 ${video.size}\n` : "")) +
      `╰──────────────────❖`;

    await carga.finish();

    if (esAudio) {
      let buffer = null;
      try {
        const res = await axios.get(mediaUrl, { responseType: "arraybuffer", timeout: 120000 });
        buffer = Buffer.from(res.data);
      } catch (e) {
        console.error("[YTDL3] no pude bajar el audio, uso el enlace", e?.message);
      }

      await sock.sendMessage(
        m.chat,
        buffer
          ? { audio: buffer, mimetype: "audio/mpeg", fileName: `${title}.mp3`, ptt: false }
          : { audio: { url: mediaUrl }, mimetype: "audio/mpeg", fileName: `${title}.mp3`, ptt: false },
        { quoted: m },
      );
    } else {
      await sock.sendMessage(
        m.chat,
        {
          video: { url: mediaUrl },
          mimetype: "video/mp4",
          fileName: `${title}.mp4`,
          caption: `🎬 *${title}*\n\n> 💡 *${prefix}ytdl3* link para bajar otro ♡`,
        },
        { quoted: m },
      );
    }

    await m.reply(`${ficha}\n\n> ✅ Listo. Los enlaces de la API duran unos 10 minutos.`).catch(() => {});
    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[YTDL3]", err.message);
    await carga.finish();
    await m.react("❌").catch(() => {});
    await m.reply(`❌ ${err.message || "No pude descargarlo."}\n\n${ayuda(prefix)}`);
  }
}

export { pluginConfig as config, handler };
