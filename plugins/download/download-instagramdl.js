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
  alias: ["descargarig", "ig", "instagram"],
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

const IG_API = "https://api-gura-test.onrender.com/download/instagram";
const HEADERS = {
  Accept: "application/json",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

function extraerEnlaceInstagram(texto) {
  const encontrado = String(texto || "").match(/https?:\/\/[^\s<>"']+/i)?.[0];
  if (!encontrado) return null;

  const limpio = encontrado.replace(/[),.!?;]+$/, "");
  try {
    const url = new URL(limpio);
    const host = url.hostname.toLowerCase();
    if (!/^https?:$/.test(url.protocol)) return null;
    if (host !== "instagram.com" && !host.endsWith(".instagram.com")) return null;

    const segmentos = url.pathname.split("/").filter(Boolean);
    const tiposValidos = new Set(["p", "reel", "reels", "tv"]);
    const esPublicacion = segmentos.some((segmento, index) =>
      tiposValidos.has(segmento.toLowerCase()) && /^[A-Za-z0-9_-]+$/.test(segmentos[index + 1] || "")
    );
    return esPublicacion ? url.href : null;
  } catch {
    return null;
  }
}

function normalizarMedia(valor, tipo = "") {
  if (typeof valor !== "string" || !valor.trim()) return null;
  try {
    const url = new URL(valor.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const tipoTexto = String(tipo || "").toLowerCase();
    const esVideo = /video|reel|mp4/.test(tipoTexto) || /\.mp4$/i.test(url.pathname);
    return { url: url.href, type: esVideo ? "video" : "image" };
  } catch {
    return null;
  }
}

/** Lee tanto el formato de Gura como algunas respuestas antiguas del proveedor. */
function extraerMedia(data) {
  const r = data?.result || data?.data || data || {};
  const encontrados = new Map();

  const push = (valor, tipo) => {
    if (valor && typeof valor === "object" && !Array.isArray(valor)) {
      const url = valor.url || valor.download || valor.downloadUrl || valor.src;
      const tipoObjeto = valor.type || valor.media_type || valor.kind || valor.mimeType || tipo;
      return push(url, tipoObjeto);
    }
    const media = normalizarMedia(valor, tipo);
    if (!media) return;
    const existente = encontrados.get(media.url);
    if (!existente || (existente.type === "image" && media.type === "video")) {
      encontrados.set(media.url, media);
    }
  };

  const pushLista = (valor, tipo) => {
    if (Array.isArray(valor)) {
      for (const item of valor) push(item, tipo);
    } else if (valor) {
      push(valor, tipo);
    }
  };

  // Los campos tipados son necesarios: las URLs CDN de video no siempre terminan en .mp4.
  pushLista(r.videos, "video");
  pushLista(r.images, "image");
  pushLista(r.video_url || r.video, "video");
  pushLista(r.image_url || r.image, "image");

  for (const key of ["downloadUrls", "media", "medias", "items", "links", "urls", "slides", "carousel"]) {
    pushLista(r[key], r.type);
  }

  push(r.url, r.type);
  push(r.download, r.type);
  push(r.dl, r.type);
  push(r.downloadUrl, r.type);

  return [...encontrados.values()].slice(0, 10);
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

  const link = extraerEnlaceInstagram(texto);
  if (!link) {
    return m.reply(
      `❌ Ese link no parece una publicación válida de Instagram.\n> Ejemplo: \`${prefix}instagramdl https://www.instagram.com/p/xxxx/\``
    );
  }

  await m.react("🕕").catch(() => {});

  try {
    const { data, status } = await axios.get(IG_API, {
      params: { url: link },
      timeout: 60000,
      headers: HEADERS,
      validateStatus: () => true,
    });

    if (data?.status === false || status >= 400) {
      throw new Error(
        data?.message || data?.error ||
          "El servidor no pudo leer ese post. Puede ser privado o Instagram está limitando la descarga."
      );
    }

    const media = extraerMedia(data);
    if (!media.length) throw new Error("No encontré fotos ni videos en ese post.");

    const resultado = data?.result || data?.data || {};
    const autor = resultado.author || resultado.username || resultado.user || "";
    const pie = String(resultado.caption || resultado.title || "").slice(0, 200);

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

    await m.reply(
      `✅ Listo, ${enviados} archivo(s) de Instagram ♡\n> 💡 *${prefix}instagramdl* + link para otra descarga`
    ).catch(() => {});
    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[INSTAGRAMDL]", err.message);
    await m.react("❌").catch(() => {});
    await m.reply(`❌ ${err.message || "No pude descargar ese post."}`);
  }
}

export { pluginConfig as config, handler };
