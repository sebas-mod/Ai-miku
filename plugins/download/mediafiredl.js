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
  name: "mediafiredl",
  alias: ["mf", "mediafire", "mfdl", "mediafirelinks"],
  category: "download",
  description: "Descarga archivos de MediaFire",
  usage: ".mediafiredl <link>",
  example: ".mediafiredl https://www.mediafire.com/file/xxxx/archivo.zip/file",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 20,
  energi: 2,
  isEnabled: true,
};

const MF_API = "https://api-yosoyyo-api-ofc.onrender.com/api/mediafire";
const MF_KEY = "sebasapi2024";
const MF_REGEX = /mediafire\.com\/(?:file|file_premium|view)?\/?([A-Za-z0-9]{10,})/i;
const LIMITE_ENVIO = 64 * 1024 * 1024;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

function bytes(n) {
  const num = Number(n) || 0;
  if (!num) return "";
  const u = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = num;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(1)} ${u[i]}`;
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const texto = (m.args || []).join(" ").trim() || (m.quoted?.text || "").trim();

  if (!texto) {
    return m.reply(
      [
        "╭─── ❖ 『 📁 *MEDIAFIRE* 』 ❖",
        "│",
        "│ 🔗 Pasame el link del archivo",
        "│",
        `│ ⌨️ *${prefix}mediafiredl* https://www.mediafire.com/file/xxxx`,
        "│",
        "│ ✨ Te mando los datos y el archivo ♡",
        "╰──────────────────❖",
      ].join("\n")
    );
  }

  const match = texto.match(MF_REGEX);
  if (!match) {
    return m.reply(
      `❌ Ese link no parece de MediaFire.\n> Ejemplo: \`${prefix}mediafiredl https://www.mediafire.com/file/xxxx/archivo.zip/file\``
    );
  }

  await m.react("🕕").catch(() => {});

  try {
    const { data, status } = await axios.get(MF_API, {
      params: { url: texto, apiKey: MF_KEY },
      timeout: 60000,
      headers: HEADERS,
      validateStatus: () => true,
    });

    if (data?.status === false || status >= 400) {
      throw new Error(data?.message || "No pude leer ese archivo de MediaFire.");
    }

    const r = data?.result || {};
    const enlace = r.downloadLink || r.download || r.url;
    if (!enlace) throw new Error("MediaFire no devolvió un link de descarga.");

    const nombre = r.fileName || `mediafire_${match[1]}`;
    const peso = r.sizeText || bytes(r.sizeBytes);
    const tipo = r.mimeType || "";

    // Cuando MediaFire marca el archivo, el "link" es una página de aviso.
    const esAviso = /download_repair\.php/i.test(enlace) || /\.php($|\?)/i.test(nombre);

    const ficha = [
      "╭─── ❖ 『 📁 *MEDIAFIRE* 』 ❖",
      "│",
      `│ 📄 *${nombre}*`,
      peso ? `│ ⚖️ ${peso}` : null,
      tipo ? `│ 🧩 ${tipo}` : null,
      "│",
      esAviso ? "│ ⚠️ MediaFire marcó este archivo como riesgoso" : "│ ⏳ Preparando la descarga ♡",
      "╰──────────────────❖",
    ]
      .filter(Boolean)
      .join("\n");

    await m.reply(ficha).catch(() => {});

    if (esAviso) {
      await m.reply(
        `⚠️ *MediaFire bloqueó la descarga directa*\n\n` +
          `> Ese archivo está marcado como riesgoso, así que MediaFire no entrega el archivo.\n` +
          `> 🔗 ${enlace}`
      );
      return m.react("⚠️").catch(() => {});
    }

    // 1) Intentar mandar el archivo si no es enorme
    let enviado = false;
    try {
      const head = await axios.head(enlace, {
        timeout: 20000,
        headers: HEADERS,
        maxRedirects: 5,
        validateStatus: () => true,
      });
      const tamano = Number(head.headers["content-length"] || r.sizeBytes || 0);
      if (!tamano || tamano <= LIMITE_ENVIO) {
        const res = await axios.get(enlace, {
          responseType: "arraybuffer",
          timeout: 180000,
          maxContentLength: LIMITE_ENVIO,
          headers: HEADERS,
        });
        const buffer = Buffer.from(res.data);
        const contentType = String(res.headers["content-type"] || "").toLowerCase();
        if (buffer.length > 1000 && !contentType.includes("text/html")) {
          await sock.sendMessage(
            m.chat,
            {
              document: buffer,
              mimetype: tipo || res.headers["content-type"] || "application/octet-stream",
              fileName: nombre,
              caption: `📁 *${nombre}*${peso ? `\n> ⚖️ ${peso}` : ""}\n> ✨ Descargado de MediaFire ♡`,
            },
            { quoted: m }
          );
          enviado = true;
        }
      }
    } catch (e) {
      console.error("[MEDIAFIRE] no se pudo enviar el archivo:", e.message);
    }

    if (!enviado) {
      await m.reply(
        `📁 *${nombre}*\n` +
          (peso ? `> ⚖️ ${peso}\n` : "") +
          `> 🔗 ${enlace}\n` +
          `> 💡 Es muy grande o MediaFire no lo permitió, así que te dejo el link directo.`
      );
    } else {
      await m.reply(
        `✅ Listo, ahí tenés *${nombre}* ♡\n> 💡 *${prefix}mediafiredl* + link para otro archivo`
      ).catch(() => {});
    }

    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[MEDIAFIREDL]", err.message);
    await m.react("❌").catch(() => {});
    await m.reply(`❌ ${err.message || "No pude descargar ese archivo."}`);
  }
}

export { pluginConfig as config, handler };
