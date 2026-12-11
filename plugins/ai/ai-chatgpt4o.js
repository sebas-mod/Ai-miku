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
  name: "chatgpt4o",
  alias: ["gpt4o", "gpt", "chatgpt", "ia4o", "preguntargpt"],
  category: "ai",
  description: "Preguntale lo que quieras a ChatGPT-4o",
  usage: ".chatgpt4o <pregunta>",
  example: ".chatgpt4o ¿qué es un agujero negro?",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

const API_URL = "https://api-gura-test.onrender.com/ai/chatgpt4o";
const MAX_TEXTO = 9000;

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

/** Convierte el markdown de la IA al formato de WhatsApp. */
function formatear(t) {
  return String(t || "")
    .replace(/^#{1,6}\s*(.+)$/gm, (_, h) => `*${h.replace(/\*/g, "").trim()}*`)
    .replace(/\*\*(.+?)\*\*/g, "*$1*")
    .replace(/^(\s*)[*-]\s+/gm, "$1• ")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 ($2)")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const ayuda = (p) =>
  [
    "╭─── ❖ 『 🤖 *CHATGPT-4O* 』 ❖",
    "│",
    "│ 🌸 Preguntame lo que quieras",
    "│",
    `│ ⌨️ *${p}chatgpt4o* ¿qué es un agujero negro?`,
    `│ 💬 O respondé a un mensaje con *${p}chatgpt4o*`,
    "│",
    "│ ✨ Escribo, explico y te ayudo con lo que necesites ♡",
    "╰──────────────────❖",
  ].join("\n");

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const prompt = (m.args || []).join(" ").trim() || (m.quoted?.text || "").trim();

  if (!prompt) return m.reply(ayuda(prefix));

  await m.react("🕕").catch(() => {});

  try {
    const { data } = await axios.get(API_URL, {
      params: { text: prompt },
      timeout: 120000,
      headers: HEADERS,
    });

    if (!data?.status) throw new Error(data?.message || "La API no devolvió una respuesta.");

    const respuesta = formatear(data?.result || "");
    if (!respuesta) throw new Error(data?.message || "La IA no devolvió una respuesta.");

    const recorte =
      respuesta.length > MAX_TEXTO
        ? `${respuesta.slice(0, MAX_TEXTO)}\n\n> ✂️ La respuesta era muy larga, te muestro el principio.`
        : respuesta;

    await sock.sendMessage(
      m.chat,
      {
        text:
          `╭─── ❖ 『 🤖 *CHATGPT-4O* 』 ❖\n` +
          `│ 🗨️ *Pregunta:* ${prompt.slice(0, 200)}\n` +
          `╰──────────────────❖\n\n` +
          `${recorte}\n\n` +
          `> 🍥 *${prefix}chatgpt4o* + tu pregunta para seguir charlando`,
      },
      { quoted: m },
    );

    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[CHATGPT4O]", err.message);
    await m.react("❌").catch(() => {});
    await m.reply(`❌ No pude responder eso.\n> ${err.message || "Probá de nuevo en unos segundos."}`);
  }
}

export { pluginConfig as config, handler };
