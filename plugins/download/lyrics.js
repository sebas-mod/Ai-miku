/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import axios from "axios";

const pluginConfig = {
  name: "lyrics",
  alias: ["letra", "letras", "lyric", "lyricfind", "lyricsfind"],
  category: "download",
  description: "Busca la letra de cualquier canción",
  usage: ".lyrics <canción o artista>",
  example: ".lyrics bohemian rhapsody",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

const LYRICS_API = "https://api-yosoyyo-api-ofc.onrender.com/api/lyrics";
const LYRICS_KEY = "sebasapi2024";
const MAX_TROZO = 3000;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

/** Corta la letra en mensajes que WhatsApp no rechace. */
function trocear(texto, max = MAX_TROZO) {
  const lineas = String(texto || "").split("\n");
  const trozos = [];
  let actual = "";
  for (const linea of lineas) {
    if ((actual + "\n" + linea).length > max && actual) {
      trozos.push(actual);
      actual = linea;
    } else {
      actual = actual ? `${actual}\n${linea}` : linea;
    }
  }
  if (actual.trim()) trozos.push(actual);
  return trozos.length ? trozos : [""];
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const query = (m.args || []).join(" ").trim() || (m.quoted?.text || "").trim();

  if (!query) {
    return m.reply(
      [
        "╭─── ❖ 『 🎤 *LETRAS* 』 ❖",
        "│",
        "│ 🎵 Escribí el nombre de la canción",
        "│",
        `│ ⌨️ *${prefix}lyrics* bohemian rhapsody`,
        `│ 🎙️ *${prefix}lyrics* queen bohemian rhapsody`,
        "│",
        "│ ✨ Te paso la letra completa ♡",
        "╰──────────────────❖",
      ].join("\n")
    );
  }

  await m.react("🕕").catch(() => {});

  try {
    const { data, status } = await axios.get(LYRICS_API, {
      params: { q: query, apiKey: LYRICS_KEY },
      timeout: 45000,
      headers: HEADERS,
      validateStatus: () => true,
    });

    const r = data?.result;
    if (data?.status === false || status >= 400 || !r?.lyrics) {
      throw new Error(data?.message || "No encontré esa canción.");
    }

    const titulo = r.title || query;
    const artista = r.artist || "";

    await m.reply(
      [
        "╭─── ❖ 『 🎤 *LETRA* 』 ❖",
        "│",
        `│ 🎵 *${titulo}*`,
        artista ? `│ 🎙️ ${artista}` : null,
        "│",
        `│ ⏳ Ahí va la letra ♡`,
        "╰──────────────────❖",
      ]
        .filter(Boolean)
        .join("\n")
    ).catch(() => {});

    const trozos = trocear(r.lyrics);
    for (let i = 0; i < trozos.length; i++) {
      const cabecera = i === 0 ? "" : `🎤 *${titulo}* (parte ${i + 1})\n\n`;
      await sock.sendMessage(
        m.chat,
        { text: `${cabecera}${trozos[i]}` },
        { quoted: i === 0 ? m : undefined }
      );
    }

    await m.reply(
      `✅ Esa es *${titulo}*${artista ? ` de ${artista}` : ""} ♡\n` +
        `> 🎧 Para escucharla: *${prefix}play ${titulo} ${artista}*`
    ).catch(() => {});

    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[LYRICS]", err.message);
    await m.react("❌").catch(() => {});
    await m.reply(
      `❌ ${err.message || "No encontré esa canción."}\n` +
        `> 💡 Probá agregando el artista: *${prefix}lyrics queen bohemian rhapsody*`
    );
  }
}

export { pluginConfig as config, handler };
