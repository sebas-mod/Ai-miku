/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'
import he from 'he'
import axios from 'axios'

const sendAlbum = MikuRuntime.sendAlbum;

  const BASE_URL = "https://workers-playground-cool-wood-c008.accoutydusra.workers.dev";

  function cleanText(text) {
    return he.decode(String(text || "")).replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function uniqueByUrl(list = []) {
    const seen = new Set();
    const result = [];
    for (const item of list) {
      if (!item?.url || seen.has(item.url)) continue;
      seen.add(item.url);
      result.push(item);
    }
    return result;
  }

  function normalizeResult(data = {}) {
    const result = [];

    const videoQualities = uniqueByUrl(data.video?.qualities || []);
    for (const item of videoQualities) {
      result.push({
        Type: "video",
        Quality: item.quality || null,
        Result_url: item.url
      });
    }

    const images = uniqueByUrl(data.images?.urls || []);
    for (const item of images) {
      result.push({
        Type: "image",
        Result_url: item.url
      });
    }

    return result;
  }

  const pluginConfig = {
    name: "threaddl",
    alias: ['threaddescargar'],
    category: "download",
    description: "¡Descarga fotos y videos de las publicaciones de Threads sin complicarte!",
    usage: ".threaddl <url>",
    example: ".threaddl https://www.threads.net/@xxx/post/xxx",
    cooldown: 10,
    energi: 1,
    isEnabled: true
  };

  async function handler(m, { sock }) {
    const url = m.text?.trim();

    if (!url || !/threads/i.test(url)) {
      return m.reply("❌ *¿Y el enlace de Threads?*\n\nDebes enviar el enlace de la publicación de Threads que quieres descargar. ¡Asegúrate de que sea correcto!\n\nEjemplo: `.threaddl https://www.threads.net/@zuck/post/xxx`");
    }

    await m.react("🕕");

    try {
      const res = await axios.get(BASE_URL, {
        timeout: 60000,
        validateStatus: () => true,
        params: { url: url, action: "info" },
        headers: {
          "sec-ch-ua-platform": `"Android"`,
          "user-agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Mobile Safari/537.36",
          "accept": "application/json",
          "sec-ch-ua": `"Google Chrome";v="147", "Not.A/Brand";v="8", "Chromium";v="147"`,
          "content-type": "application/json",
          "sec-ch-ua-mobile": "?1",
          "origin": "https://threadsvid.com",
          "sec-fetch-site": "cross-site",
          "sec-fetch-mode": "cors",
          "sec-fetch-dest": "empty",
          "referer": "https://threadsvid.com/",
          "accept-language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
          "priority": "u=1, i"
        }
      });

      const data = res.data || {};
      const info = data.data || {};
      const result = normalizeResult(info);

      if (res.status >= 300 || data.success !== true || result.length === 0) {
        await m.react("❌");
        return m.reply(`⚠️ *¡Uy, no se pudieron obtener los datos de Threads!*\n\nQuizá la publicación es privada, ya se eliminó o el enlace que enviaste no es correcto.\n\nMotivo del sistema: ${data.message || data.error || "Desconocido"}`);
      }

      const captionText = `*THREADS DOWNLOADER*

¡Hola! Este es el resultado de la descarga de Threads que pediste:

👤 *Autor*: ${info.author || "Unknown"}
📝 *Texto de la publicación*: ${cleanText(info.title) || cleanText(info.description) || "Sin descripción."}
📊 *Cantidad de archivos*: ${result.length} archivos

*¡Espero que te sirva!* No olvides volver cuando quieras descargar otra cosa. 🚀`;

      const mediaList = [];
      for (const item of result) {
        if (item.Type === "image") {
          mediaList.push({ image: { url: item.Result_url } });
        } else if (item.Type === "video") {
          mediaList.push({ video: { url: item.Result_url } });
        }
      }

      if (mediaList.length > 1) {
        await sendAlbum(sock, m.chat, mediaList.map((md, i) => ({
          type: md.video ? 'video' : 'image',
          url: (md.video || md.image).url,
          caption: i === 0 ? captionText : ''
        })), { quoted: m });
      } else if (mediaList.length === 1) {
        const media = mediaList[0];
        media.caption = captionText;
        await sock.sendMessage(m.chat, media, { quoted: m });
      }

      await m.react("✅");
    } catch (err) {
      console.error("[ThreadsDL]", err.message);
      await m.react("☢");
      m.reply("😔 *Parece que hay un problema en mi sistema.* \n\nOcurrió un error fatal al procesar ese enlace de Threads. ¡Inténtalo de nuevo más tarde!");
    }
  }

export { pluginConfig as config, handler }
