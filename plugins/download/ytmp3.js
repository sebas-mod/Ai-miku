/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'
import axios from 'axios'

const fallbackToMp3Buffer = MikuRuntime.fallbackToMp3Buffer;
const ytdl = MikuRuntime.ytdl;

  const pluginConfig = {
    name: "ytmp3",
    alias: ["ytm3", "musikyt", "youtubeaudio"],
    category: "download",
    description: "Descarga audio de YouTube",
    usage: ".ytmp3 <url>",
    example: ".ytmp3 https://youtube.com/watch?v=xxx",
    cooldown: 20,
    energi: 2,
    isEnabled: true,
  };

  async function getAudioDownload(url) {
    try {
      const { data } = await axios.get(
        `https://my.izuka-api.xyz/api/downloader/ytmp3?url=${encodeURIComponent(url)}`, { timeout: 60000 }
      );
      const download = data?.result?.download_url;
      const title = data?.result?.title;
      if (download) {
        return { download, title };
      }
    } catch {}

    const fallback = await ytdl(url, "mp3");
    if (fallback?.status && fallback?.dl) {
      return { download: fallback.dl, title: fallback.title, isFallback: true };
    }

    throw new Error(fallback?.mess || "Error al obtener la URL de descarga del audio");
  }

  async function handler(m, { sock }) {
    const url = m.text?.trim();
    if (!url)
      return m.reply(`Ejemplo: ${m.prefix}ytmp3 https://youtube.com/watch?v=xxx`);
    if (!url.includes("youtube.com") && !url.includes("youtu.be"))
      return m.reply("❌ La URL debe ser de YouTube");

    m.react("🕕");

    try {
      const result = await getAudioDownload(url);

      if (result.isFallback) {
        const mp3Buffer = await fallbackToMp3Buffer(result.download);
        await sock.sendMessage(
          m.chat,
          {
            audio: mp3Buffer,
            mimetype: "audio/mpeg",
            ptt: false,
            fileName: `${result.title || "audio"}.mp3`,
          },
          { quoted: m },
        );
      } else {
        await sock.sendMedia(m.chat, result.download, null, m, {
          type: "audio",
          mimetype: "audio/mpeg",
          ptt: false,
          fileName: result.title || "audio.mp3",
        });
      }
      m.react("✅");
    } catch (err) {
      console.error("[YTMP3]", err);
      m.react("❌");
      m.reply("Error al descargar audio.");
    }
  }

export { pluginConfig as config, handler }
