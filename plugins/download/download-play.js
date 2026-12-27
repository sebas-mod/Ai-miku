/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import {
  extractVideoId,
  searchYouTube,
  downloadYouTube,
  fetchAudioBuffer,
  DownloadError,
} from "../../src/lib/features/yt-download.js";
import { startLoading } from "../../src/lib/core/menu-loading.js";

const pluginConfig = {
  name: "play1",
  alias: ["play", "p", "musica", "cancion", "reproduciryoutube", "reproducir"],
  category: "download",
  description: "Busca y descarga audio o video de YouTube",
  usage: ".play1 <nombre o link> | .play1 video <nombre o link>",
  example: ".play1 rick astley",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 20,
  energi: 2,
  isEnabled: true,
};

const FORMAT_WORDS = {
  audio: "mp3",
  mp3: "mp3",
  cancion: "mp3",
  canción: "mp3",
  musica: "mp3",
  música: "mp3",
  video: "mp4",
  mp4: "mp4",
  vid: "mp4",
};

function card(info) {
  const lineas = [
    "╭─── ❖ 『 🎧 *PLAY* 』 ❖",
    "│",
    `│ 🎵 *${info.title}*`,
  ];
  if (info.channel) lineas.push(`│ 👤 ${info.channel}`);
  if (info.duration) lineas.push(`│ ⏱ ${info.duration}`);
  lineas.push(
    "│",
    "│ ✨ Elegí cómo querés descargarlo ♡",
    "╰──────────────────❖"
  );
  return lineas.join("\n");
}

async function enviarBotones(sock, m, texto, pie, botones) {
  try {
    await sock.relayMessage(
      m.chat,
      {
        buttonsMessage: {
          contentText: texto,
          footerText: pie,
          headerType: 1,
          buttons: botones,
        },
      },
      {}
    );
  } catch (e) {
    console.error("[PLAY botones]", e.message);
    await m.reply(`${texto}\n\n${pie}`);
  }
}

async function handler(m, { sock }) {
  const args = [...(m.args || [])];
  const prefix = m.prefix || ".";

  let formato = null;
  const first = String(args[0] || "").toLowerCase();
  if (FORMAT_WORDS[first]) {
    formato = FORMAT_WORDS[first];
    args.shift();
  }

  const query = args.join(" ").trim() || (m.quoted?.text || "").trim();

  if (!query) {
    return enviarBotones(
      sock,
      m,
      [
        "╭─── ❖ 『 🎧 *PLAY* 』 ❖",
        "│",
        "│ 📝 Escribí el nombre de la canción o el link ↓",
        "│",
        `│ ⌨️ *${prefix}play1* nombre o link`,
        `│ 🎬 *${prefix}play1 video* nombre o link`,
        "│",
        "│ ✨ Te muestro los botones para elegir audio o video",
        "╰──────────────────❖",
      ].join("\n"),
      "💡 Ejemplo: .play1 rick astley"
    );
  }

  await m.react("🕕").catch(() => {});

  try {
    let videoId = extractVideoId(query);
    let info = null;

    if (!videoId) {
      info = await searchYouTube(query);
      videoId = info.id;
    }

    // Sin formato elegido: muestra la ficha con los dos botones
    if (!formato) {
      const ficha = info || { title: "Video de YouTube", channel: "", duration: "" };
      await enviarBotones(
        sock,
        m,
        card(ficha),
        `💡 ${prefix}play1 audio ${videoId}  ·  ${prefix}play1 video ${videoId}`,
        [
          {
            buttonId: `${prefix}play1 audio ${videoId}`,
            buttonText: { displayText: "🎧 Audio" },
            type: 1,
          },
          {
            buttonId: `${prefix}play1 video ${videoId}`,
            buttonText: { displayText: "🎬 Video" },
            type: 1,
          },
        ]
      );
      return m.react("✅").catch(() => {});
    }

    const esAudio = formato === "mp3";
    const carga = await startLoading(sock, m.chat, esAudio ? "música de YouTube" : "video de YouTube");

    let result;
    try {
      result = await downloadYouTube(videoId, formato);
    } catch (e) {
      await carga.finish();
      throw e;
    }

    const title = result.title || info?.title || "YouTube";
    await carga.finish();

    if (esAudio) {
      const buffer = await fetchAudioBuffer(result.url);
      if (buffer) {
        await sock.sendMessage(
          m.chat,
          { audio: buffer, mimetype: "audio/mpeg", fileName: `${title}.mp3`, ptt: false },
          { quoted: m }
        );
      } else {
        await sock.sendMessage(
          m.chat,
          { audio: { url: result.url }, mimetype: "audio/mpeg", fileName: `${title}.mp3`, ptt: false },
          { quoted: m }
        );
      }
      await m.reply(`✅ *${title}*\n> 💡 Escribí *${prefix}play1* + nombre para buscar otra ♡`).catch(() => {});
    } else {
      await sock.sendMessage(
        m.chat,
        {
          video: { url: result.url },
          mimetype: "video/mp4",
          fileName: `${title}.mp4`,
          caption: `🎬 *${title}*\n\n> 💡 *${prefix}play1* + nombre para buscar otro ♡`,
        },
        { quoted: m }
      );
    }

    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[PLAY]", err);
    await m.react("❌").catch(() => {});
    const msg = err instanceof DownloadError ? err.message : err.message || "No pude descargarlo.";
    await m.reply(`❌ ${msg}`);
  }
}

export { pluginConfig as config, handler };
