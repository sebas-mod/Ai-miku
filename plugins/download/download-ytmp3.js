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
  name: "ytmp3",
  alias: ["bajaraudio", "descargaraudio", "audioyoutube"],
  category: "download",
  description: "Descarga el audio (MP3) de un link de YouTube",
  usage: ".ytmp3 <link de YouTube>",
  example: ".ytmp3 https://youtube.com/watch?v=xxx",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 20,
  energi: 2,
  isEnabled: true,
};

const AYUDA_PLAY = (prefix) =>
  `> 💡 *O usá ${prefix}play para descargar la música*\n` +
  `> Escribí *${prefix}play* + el nombre y te muestro los botones 🎧 Audio / 🎬 Video`;

function extractUrl(text) {
  const m = text.match(/https?:\/\/[^\s]+/i);
  return m ? m[0] : text.trim();
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const query = (m.args || []).join(" ").trim() || (m.quoted?.text || "").trim();

  if (!query) {
    return m.reply(
      [
        "╭─── ❖ 『 🎧 *YTMP3* 』 ❖",
        "│",
        "│ 📎 Pasame el link del video de YouTube",
        "│",
        `│ ⌨️ *${prefix}ytmp3* https://youtu.be/xxxx`,
        "│",
        AYUDA_PLAY(prefix),
        "╰──────────────────❖",
      ].join("\n")
    );
  }

  const url = extractUrl(query);
  if (!/youtube\.com|youtu\.be/i.test(url)) {
    return m.reply(
      [
        "❌ Eso no parece un link de YouTube.",
        "",
        AYUDA_PLAY(prefix),
      ].join("\n")
    );
  }

  await m.react("🕕").catch(() => {});

  try {
    await m.reply(
      `╭─── ❖ 『 🎧 *YTMP3* 』 ❖\n` +
        `│ ⏳ Convirtiendo el audio...\n` +
        `│ 🌸 Un momento, por favor ♡\n` +
        `╰──────────────────❖`
    ).catch(() => {});

    const apiUrl = `https://api-gura-test.onrender.com/download/ytdl?url=${encodeURIComponent(url)}`;
    const { data } = await axios.get(apiUrl, { timeout: 60000 });

    if (!data || !data.status || !data.result) {
      throw new Error("No se pudo obtener el audio.");
    }

    const r = data.result;
    const title = r.title || "Audio de YouTube";
    const audioUrl = r.mp3 || r.m4a;
    if (!audioUrl) throw new Error("No se encontró enlace de audio.");

    let buffer = null;
    try {
      const res = await axios.get(audioUrl, { responseType: "arraybuffer", timeout: 120000 });
      buffer = Buffer.from(res.data);
    } catch (e) {
      console.error("[YTMP3] buffer fetch failed, falling back to url", e?.message);
    }

    if (buffer) {
      await sock.sendMessage(
        m.chat,
        { audio: buffer, mimetype: "audio/mpeg", fileName: `${title}.mp3`, ptt: false },
        { quoted: m }
      );
    } else {
      await sock.sendMessage(
        m.chat,
        { audio: { url: audioUrl }, mimetype: "audio/mpeg", fileName: `${title}.mp3`, ptt: false },
        { quoted: m }
      );
    }

    await m.reply(
      `✅ *${title}*\n\n` +
        `> 🎧 Ya está tu música lista\n` +
        AYUDA_PLAY(prefix)
    ).catch(() => {});

    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[YTMP3]", err);
    await m.react("❌").catch(() => {});
    const msg = err?.message || "No pude descargar el audio.";
    await m.reply(`❌ ${msg}\n\n${AYUDA_PLAY(prefix)}`);
  }
}

export { pluginConfig as config, handler };
