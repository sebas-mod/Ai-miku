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
  name: "instagramdl",
  alias: ["igdl", "ig", "instagram", "igdown", "instadl"],
  category: "download",
  description: "Descarga fotos, videos y reels de Instagram",
  usage: ".instagramdl <link>",
  example: ".instagramdl https://www.instagram.com/p/xxxx/",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 20,
  energi: 2,
  isEnabled: true,
};

const IG_API = "https://api-yosoyyo-api-ofc.onrender.com/api/instagram";
const IG_KEY = "sebasapi2024";
const IG_REGEX = /instagram\.com\/(?:[A-Za-z0-9._]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

function esVideo(url) {
  return /\.mp4|video|reel/i.test(String(url || ""));
}

function normalizar(url, tipo) {
  const u = String(url || "");
  if (!/^https?:\/\//i.test(u)) return null;
  const t = /video|reel/i.test(String(tipo || "")) || /\.mp4/i.test(u) ? "video" : "image";
  return { url: u, type: t };
}

/** Lee la respuesta de la API sin depender de una forma exacta. */
function extraerMedia(data) {
  const r = data?.result || data?.data || data || {};
  const encontrados = [];
  const push = (u, t) => {
    const n = normalizar(u, t);
    if (n) encontrados.push(n);
  };

  push(r.url, r.type);
  push(r.download, r.type);
  push(r.dl, r.type);
  push(r.downloadUrl, r.type);
  push(r.video_url || r.video, "video");
  push(r.image_url || r.image, "image");

  for (const key of ["media", "medias", "items", "links", "urls", "slides", "carousel", "images", "videos"]) {
    const arr = r?.[key];
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      if (typeof item === "string") push(item);
      else if (item) {
        push(item.url || item.download || item.downloadUrl || item.src, item.type || item.media_type || item.kind);
      }
    }
  }

  const unicos = [];
  const vistos = new Set();
  for (const item of encontrados) {
    if (vistos.has(item.url)) continue;
    vistos.add(item.url);
    unicos.push(item);
  }
  return unicos.slice(0, 10);
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const texto = (m.args || []).join(" ").trim() || (m.quoted?.text || "").trim();

  if (!texto) {
    return m.reply(
      [
        "╭─── ❖ 『 📸 *INSTAGRAM* 』 ❖",
        "│",
        "│ 🔗 Pasame el link del post, reel o video",
        "│",
        `│ ⌨️ *${prefix}instagramdl* https://www.instagram.com/p/xxxx/`,
        "│",
        "│ ✨ Bajo fotos, videos y los carruseles completos ♡",
        "╰──────────────────❖",
      ].join("\n")
    );
  }

  const match = texto.match(IG_REGEX);
  if (!match) {
    return m.reply(`❌ Ese link no parece de Instagram.\n> Ejemplo: \`${prefix}instagramdl https://www.instagram.com/p/xxxx/\``);
  }

  const link = `https://www.instagram.com/${match[1]}/${match[2]}/`;

  await m.react("🕕").catch(() => {});

  try {
    const { data, status } = await axios.get(IG_API, {
      params: { url: link, apiKey: IG_KEY },
      timeout: 60000,
      headers: HEADERS,
      validateStatus: () => true,
    });

    if (data?.status === false || status >= 400) {
      throw new Error(
        data?.message ||
          "El servidor no pudo leer ese post. Puede ser privado o Instagram está limitando la descarga."
      );
    }

    const media = extraerMedia(data);
    if (!media.length) throw new Error("No encontré fotos ni videos en ese post.");

    const autor = data?.result?.author || data?.result?.username || data?.result?.user || "";
    const pie = String(data?.result?.caption || data?.result?.title || "").slice(0, 200);

    await m.reply(
      [
        "╭─── ❖ 『 📸 *INSTAGRAM* 』 ❖",
        "│",
        `│ 📦 Encontrados: ${media.length} archivo(s)`,
        autor ? `│ 👤 ${autor}` : null,
        pie ? `│ 📝 ${pie}` : null,
        "│",
        "│ ⏳ Enviando... ♡",
        "╰──────────────────❖",
      ]
        .filter(Boolean)
        .join("\n")
    ).catch(() => {});

    let enviados = 0;
    for (const item of media) {
      try {
        if (item.type === "video") {
          await sock.sendMessage(
            m.chat,
            { video: { url: item.url }, mimetype: "video/mp4", caption: `📸 ${autor || "Instagram"}` },
            { quoted: m }
          );
        } else {
          await sock.sendMessage(
            m.chat,
            { image: { url: item.url }, caption: `📸 ${autor || "Instagram"}` },
            { quoted: m }
          );
        }
        enviados++;
      } catch (e) {
        console.error("[IG] no se pudo enviar un archivo:", e.message);
      }
    }

    if (!enviados) throw new Error("Encontré los archivos pero no pude enviarlos.");

    await m.reply(`✅ Listo, ${enviados} archivo(s) de Instagram ♡\n> 💡 *${prefix}instagramdl* + link para otra descarga`).catch(() => {});
    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[INSTAGRAMDL]", err.message);
    await m.react("❌").catch(() => {});
    await m.reply(`❌ ${err.message || "No pude descargar ese post."}`);
  }
}

export { pluginConfig as config, handler };
