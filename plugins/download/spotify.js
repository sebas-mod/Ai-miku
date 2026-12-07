/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import axios from "axios";
import {
  searchYouTube,
  downloadYouTube,
  fetchAudioBuffer,
} from "../../src/lib/features/yt-download.js";

const pluginConfig = {
  name: "spotify",
  alias: ["sp", "spdl", "spotifydl", "spsearch", "spotifysearch", "musicspotify"],
  category: "download",
  description: "Busca una canción en Spotify y te manda el audio",
  usage: ".spotify <nombre o link>",
  example: ".spotify a thousand years",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 20,
  energi: 2,
  isEnabled: true,
};

const SPOTIFY_SEARCH = "https://api-yosoyyo-api-ofc.onrender.com/api/spotifysearch";
const SPOTIFY_KEY = "sebasapi2024";
const SPOTIFY_TRACK_REGEX = /open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/([a-zA-Z0-9]{22})/;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

function duracion(ms) {
  const seg = Math.round((Number(ms) || 0) / 1000);
  if (!seg) return "";
  const m = Math.floor(seg / 60);
  const s = String(seg % 60).padStart(2, "0");
  return `${m}:${s}`;
}

/** Busca en Spotify y devuelve el primer tema. */
async function buscarEnSpotify(query) {
  const { data } = await axios.get(SPOTIFY_SEARCH, {
    params: { q: query, apiKey: SPOTIFY_KEY },
    timeout: 30000,
    headers: HEADERS,
  });

  const tracks = data?.result?.tracks || [];
  const track = tracks.find((t) => t?.name) || (data?.result?.top_results || []).find((t) => t?.type === "Track");
  if (!track?.name) throw new Error(`No encontré *${query}* en Spotify.`);

  const artistas = Array.isArray(track.artists)
    ? track.artists.map((a) => a?.name).filter(Boolean).join(", ")
    : "";

  return {
    title: track.name,
    artist: artistas,
    duration: duracion(track.duration_ms),
    cover: track.album?.images?.[0]?.url || track.images?.[0]?.url || null,
    url: track.url || (track.id ? `https://open.spotify.com/track/${track.id}` : ""),
  };
}

/** Lee un link de Spotify (título y portada) sin necesidad de clave. */
async function infoDeLink(url) {
  const { data } = await axios.get("https://open.spotify.com/oembed", {
    params: { url },
    timeout: 20000,
    headers: HEADERS,
  });
  const titulo = String(data?.title || "").replace(/^Spotify Embed:\s*/i, "").trim();
  if (!titulo) throw new Error("No pude leer ese link de Spotify.");
  return {
    title: titulo,
    artist: "",
    duration: "",
    cover: data?.thumbnail_url || null,
    url,
  };
}

function ficha(info) {
  const lineas = ["╭─── ❖ 『 🎵 *SPOTIFY* 』 ❖", "│", `│ 🎶 *${info.title}*`];
  if (info.artist) lineas.push(`│ 👤 ${info.artist}`);
  if (info.duration) lineas.push(`│ ⏱ ${info.duration}`);
  lineas.push("│", "│ ✨ Buscando el audio ♡", "╰──────────────────❖");
  return lineas.join("\n");
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const query = (m.args || []).join(" ").trim() || (m.quoted?.text || "").trim();

  if (!query) {
    return m.reply(
      [
        "╭─── ❖ 『 🎵 *SPOTIFY* 』 ❖",
        "│",
        "│ 📝 Escribí el nombre de la canción o el link ↓",
        "│",
        `│ ⌨️ *${prefix}spotify* a thousand years`,
        `│ 🔗 *${prefix}spotify* https://open.spotify.com/track/...`,
        "│",
        "│ ✨ Te mando el audio con la portada y los datos ♡",
        "╰──────────────────❖",
      ].join("\n")
    );
  }

  await m.react("🕕").catch(() => {});

  try {
    const link = query.match(SPOTIFY_TRACK_REGEX);
    const info = link ? await infoDeLink(query) : await buscarEnSpotify(query);

    const texto = ficha(info);
    try {
      if (info.cover) {
        await sock.sendMessage(
          m.chat,
          { image: { url: info.cover }, caption: texto },
          { quoted: m }
        );
      } else {
        await m.reply(texto);
      }
    } catch {
      await m.reply(texto).catch(() => {});
    }

    const busqueda = [info.title, info.artist].filter(Boolean).join(" ");
    const yt = await searchYouTube(busqueda);
    const result = await downloadYouTube(yt.id, "mp3");
    const titulo = `${info.title}${info.artist ? ` - ${info.artist}` : ""}`;

    const buffer = await fetchAudioBuffer(result.url);
    if (buffer) {
      await sock.sendMessage(
        m.chat,
        {
          audio: buffer,
          mimetype: "audio/mpeg",
          fileName: `${titulo}.mp3`,
          ptt: false,
        },
        { quoted: m }
      );
    } else {
      await sock.sendMessage(
        m.chat,
        { audio: { url: result.url }, mimetype: "audio/mpeg", fileName: `${titulo}.mp3`, ptt: false },
        { quoted: m }
      );
    }

    await m.reply(
      `✅ *${titulo}*\n` +
        (info.url ? `> 🔗 ${info.url}\n` : "") +
        `> 💡 Escribí *${prefix}spotify* + nombre para buscar otra ♡`
    ).catch(() => {});

    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[SPOTIFY]", err);
    await m.react("❌").catch(() => {});
    await m.reply(`❌ ${err.message || "No pude descargar esa canción."}`);
  }
}

export { pluginConfig as config, handler };
