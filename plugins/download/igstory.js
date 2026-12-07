/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import axios from "axios";
import config from "../../config.js";

const pluginConfig = {
  name: "igstory",
  alias: ["ighistoria", "ighistorias", "igstories", "historiasig"],
  category: "download",
  description: "Descarga las historias de un usuario de Instagram",
  usage: ".igstory <usuario>",
  example: ".igstory nasa",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 20,
  energi: 2,
  isEnabled: true,
};

const STORY_API = "https://api.lolhuman.xyz/api/igstory";
const MAX_HISTORIAS = 20;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

function clave() {
  return config.APIkey?.lolhuman || "";
}

async function tipoDe(url) {
  try {
    const res = await axios.head(url, { timeout: 20000, headers: HEADERS, validateStatus: () => true });
    return String(res.headers["content-type"] || "");
  } catch {
    return "";
  }
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const usuario = String((m.args || [])[0] || "").replace(/^@/, "").trim();

  if (!usuario) {
    return m.reply(
      [
        "╭─── ❖ 『 📸 *HISTORIAS IG* 』 ❖",
        "│",
        "│ 👤 Escribí el usuario de Instagram",
        "│",
        `│ ⌨️ *${prefix}igstory* nasa`,
        "│",
        "│ ✨ Bajo las historias activas de ese perfil ♡",
        "╰──────────────────❖",
      ].join("\n")
    );
  }

  if (!/^[A-Za-z0-9._]{1,30}$/.test(usuario)) {
    return m.reply(`❌ Ese usuario no es válido.\n> Ejemplo: \`${prefix}igstory nasa\``);
  }

  const API_KEY = clave();
  if (!API_KEY) {
    return m.reply(
      `🔑 *FALTA LA CLAVE DE API*\n\n` +
        `> Este comando usa el servicio *lolhuman*, que necesita una clave propia.\n` +
        `> Conseguila en https://api.lolhuman.xyz y pegala en el archivo *src/settings/apikey.js*, en la línea \`lolhuman: ""\`.\n` +
        `> Después de guardarla, \`${prefix}igstory ${usuario}\` va a funcionar.`
    );
  }

  await m.react("🕕").catch(() => {});

  try {
    const { data, status } = await axios.get(`${STORY_API}/${usuario}`, {
      params: { apikey: API_KEY },
      timeout: 60000,
      headers: HEADERS,
      validateStatus: () => true,
    });

    const lista = Array.isArray(data?.result) ? data.result.filter(Boolean) : [];
    if (status >= 400 || data?.status === 400 || !lista.length) {
      throw new Error(`No hay historias activas de *${usuario}* (o el perfil es privado).`);
    }

    const historias = lista.slice(0, MAX_HISTORIAS);
    await m.reply(
      [
        "╭─── ❖ 『 📸 *HISTORIAS IG* 』 ❖",
        "│",
        `│ 👤 *${usuario}*`,
        `│ 🖼️ *Historias:* ${historias.length}`,
        "│",
        "│ ⏳ Ahí van ♡",
        "╰──────────────────❖",
      ].join("\n")
    ).catch(() => {});

    let enviadas = 0;
    for (let i = 0; i < historias.length; i++) {
      const url = historias[i];
      const mime = await tipoDe(url);
      try {
        if (/video/.test(mime) || /\.mp4/i.test(url)) {
          await sock.sendMessage(
            m.chat,
            { video: { url }, mimetype: "video/mp4", caption: `📸 Historia ${i + 1}/${historias.length}` },
            { quoted: i === 0 ? m : undefined }
          );
        } else {
          await sock.sendMessage(
            m.chat,
            { image: { url }, caption: `📸 Historia ${i + 1}/${historias.length}` },
            { quoted: i === 0 ? m : undefined }
          );
        }
        enviadas++;
      } catch (e) {
        console.error("[IGSTORY] no se pudo enviar una historia:", e.message);
      }
    }

    if (!enviadas) throw new Error("Encontré las historias pero no pude enviarlas.");

    await m.reply(`✅ Listo, ${enviadas} historia(s) de *${usuario}* ♡`).catch(() => {});
    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[IGSTORY]", err.message);
    await m.react("❌").catch(() => {});
    await m.reply(`❌ ${err.message || "No pude bajar esas historias."}`);
  }
}

export { pluginConfig as config, handler };
