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
  name: "pinterest",
  alias: ["buscarpinterest", "imagenpinterest", "pinterestimagenes", "imagenespinterest"],
  category: "download",
  description: "Busca imágenes en Pinterest",
  usage: ".pinterest <búsqueda> | .pinterest <cantidad> <búsqueda>",
  example: ".pinterest zhao lusi",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 15,
  energi: 1,
  isEnabled: true,
};

const PIN_API = "https://api-yosoyyo-api-ofc.onrender.com/api/pinterest";
const PIN_KEY = "sebasapi2024";
const CANTIDAD_DEFECTO = 5;
const CANTIDAD_MAX = 10;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

/** Baja la imagen a memoria para que no falle por el link directo. */
async function bajarImagen(url) {
  try {
    const res = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: 60000,
      maxContentLength: 20 * 1024 * 1024,
      headers: HEADERS,
    });
    const buf = Buffer.from(res.data);
    return buf.length > 1000 ? buf : null;
  } catch {
    return null;
  }
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const args = [...(m.args || [])];
  let cantidad = CANTIDAD_DEFECTO;
  const primero = String(args[0] || "");

  if (/^\d+$/.test(primero)) {
    cantidad = Math.min(Math.max(parseInt(primero, 10), 1), CANTIDAD_MAX);
    args.shift();
  }

  const query = args.join(" ").trim() || (m.quoted?.text || "").trim();

  if (!query) {
    return m.reply(
      [
        "╭─── ❖ 『 📌 *PINTEREST* 』 ❖",
        "│",
        "│ 🔎 Escribí qué querés buscar",
        "│",
        `│ ⌨️ *${prefix}pinterest* zhao lusi`,
        `│ 🔢 *${prefix}pinterest* 8 anime`,
        "│",
        `│ ✨ Te mando hasta ${CANTIDAD_MAX} imágenes ♡`,
        "╰──────────────────❖",
      ].join("\n")
    );
  }

  await m.react("🕕").catch(() => {});

  try {
    const { data, status } = await axios.get(PIN_API, {
      params: { q: query, limite: cantidad, apiKey: PIN_KEY },
      timeout: 60000,
      headers: HEADERS,
      validateStatus: () => true,
    });

    const resultados = Array.isArray(data?.result) ? data.result.filter((p) => p?.descarga) : [];
    if (data?.status === false || status >= 400 || !resultados.length) {
      throw new Error(data?.message || `No encontré imágenes de *${query}*.`);
    }

    const lista = resultados.slice(0, cantidad);

    await m.reply(
      [
        "╭─── ❖ 『 📌 *PINTEREST* 』 ❖",
        "│",
        `│ 🔎 *Búsqueda:* ${query}`,
        `│ 🖼️ *Imágenes:* ${lista.length}`,
        "│",
        "│ ⏳ Ahí van ♡",
        "╰──────────────────❖",
      ].join("\n")
    ).catch(() => {});

    let enviadas = 0;
    for (let i = 0; i < lista.length; i++) {
      const pin = lista[i];
      const buffer = await bajarImagen(pin.descarga);
      const pie = `📌 *${i + 1}/${lista.length}*` + (pin.autor ? `\n> 👤 ${pin.autor}` : "");
      try {
        if (buffer) {
          await sock.sendMessage(
            m.chat,
            { image: buffer, caption: pie },
            { quoted: i === 0 ? m : undefined }
          );
        } else {
          await sock.sendMessage(
            m.chat,
            { image: { url: pin.descarga }, caption: pie },
            { quoted: i === 0 ? m : undefined }
          );
        }
        enviadas++;
      } catch (e) {
        console.error("[PINTEREST] no se pudo enviar una imagen:", e.message);
      }
      await new Promise((r) => setTimeout(r, 700));
    }

    if (!enviadas) throw new Error("Encontré las imágenes pero no pude enviarlas.");

    await m.reply(
      `✅ Listo, ${enviadas} imagen(es) de *${query}* ♡\n` +
        `> 💡 *${prefix}pinterest* + otra búsqueda`
    ).catch(() => {});

    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[PINTEREST]", err.message);
    await m.react("❌").catch(() => {});
    await m.reply(`❌ ${err.message || "No pude buscar esas imágenes."}`);
  }
}

export { pluginConfig as config, handler };
