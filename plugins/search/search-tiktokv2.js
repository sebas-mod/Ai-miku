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
  name: "tiktokv2",
  alias: ["ttv2", "buscartt", "tiktokbuscar2", "ttsearch"],
  category: "search",
  description: "Busca videos de TikTok por palabra clave",
  usage: ".tiktokv2 <búsqueda>",
  example: ".tiktokv2 gatos graciosos",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
};

const API_URL = "https://api-gura-test.onrender.com/search/tiktok";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const ayuda = (p) =>
  [
    "╭─── ❖ 『 🎵 *TIKTOK SEARCH* 』 ❖",
    "│",
    "│ 🔎 Escribí lo que querés buscar",
    "│",
    `│ ⌨️ *${p}tiktokv2* gatos graciosos`,
    `│ 💬 O respondé a un mensaje con *${p}tiktokv2*`,
    "│",
    "│ ✨ Te envío un video del resultado ♡",
    "╰──────────────────❖",
  ].join("\n");

/** Busca la lista de videos sin importar cómo venga anidada. */
function listaVideos(d) {
  for (const c of [
    d?.result?.data?.videos,
    d?.result?.videos,
    d?.data?.videos,
    d?.videos,
    d?.result?.data,
    d?.result,
    d?.data,
    d?.results,
  ]) {
    if (Array.isArray(c) && c.length) return c;
  }
  return [];
}

function normalizar(v) {
  if (!v || typeof v !== "object") return null;
  const autor = typeof v.author === "object" && v.author ? v.author : {};
  const play =
    v.play ||
    v.no_watermark ||
    v.nowm ||
    v.hdplay ||
    v.video ||
    v.video_url ||
    v.download ||
    (typeof v.url === "string" ? v.url : null);
  if (!play || typeof play !== "string") return null;

  return {
    titulo: String(v.title || v.desc || v.description || "Sin título").trim(),
    autor: autor.nickname || autor.name || v.nickname || v.author || "-",
    usuario: autor.unique_id || autor.username || v.unique_id || "",
    duracion: Number(v.duration || 0),
    likes: Number(v.digg_count ?? v.likes ?? 0),
    vistas: Number(v.play_count ?? v.views ?? 0),
    id: v.video_id || v.id || v.aweme_id || "",
    play: play.startsWith("http") ? play : `https://www.tikwm.com${play}`,
  };
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const query = (m.args || []).join(" ").trim() || (m.quoted?.text || "").trim();

  if (!query) return m.reply(ayuda(prefix));

  await m.react("🔎").catch(() => {});
  const carga = await startLoading(sock, m.chat, "tu tiktok");

  try {
    const { data } = await axios.get(API_URL, {
      params: { q: query },
      timeout: 60000,
      headers: { "User-Agent": UA, Accept: "application/json" },
    });

    if (!data?.status) throw new Error(data?.message || "La API no respondió.");

    const videos = listaVideos(data).map(normalizar).filter(Boolean);
    if (!videos.length) {
      const motivo = data?.result?.message || data?.message;
      throw new Error(
        motivo
          ? `El servidor de TikTok respondió con un error (${motivo}). Probá otra vez en un rato.`
          : "No encontré videos para esa búsqueda.",
      );
    }

    await carga.finish();

    const v = videos[Math.floor(Math.random() * Math.min(videos.length, 6))];
    const enlace = v.id
      ? `https://www.tiktok.com/@${v.usuario || "_"}/video/${v.id}`
      : v.play;

    const caption =
      `╭─── ❖ 『 🎵 *TIKTOK SEARCH* 』 ❖\n` +
      `│ 📝 *${v.titulo}*\n` +
      `│ 👤 ${v.autor}${v.usuario ? ` (@${v.usuario})` : ""}\n` +
      (v.duracion ? `│ ⏱ ${v.duracion}s\n` : "") +
      `│ ❤️ ${v.likes.toLocaleString("es-ES")}   👀 ${v.vistas.toLocaleString("es-ES")}\n` +
      `╰──────────────────❖\n` +
      `🔗 ${enlace}`;

    try {
      const res = await axios.get(v.play, {
        responseType: "arraybuffer",
        timeout: 60000,
        maxContentLength: 60 * 1024 * 1024,
        headers: { "User-Agent": UA, Referer: "https://www.tiktok.com/" },
      });
      const buffer = Buffer.from(res.data);
      if (buffer.length < 1024) throw new Error("archivo vacío");
      await sock.sendMessage(m.chat, { video: buffer, mimetype: "video/mp4", caption }, { quoted: m });
    } catch {
      await sock.sendMessage(m.chat, { video: { url: v.play }, mimetype: "video/mp4", caption }, { quoted: m });
    }

    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[TIKTOKV2]", err.message);
    await carga.finish();
    await m.react("❌").catch(() => {});
    await m.reply(`❌ ${err.message || "No pude buscar en TikTok."}\n\n${ayuda(prefix)}`);
  }
}

export { pluginConfig as config, handler };
