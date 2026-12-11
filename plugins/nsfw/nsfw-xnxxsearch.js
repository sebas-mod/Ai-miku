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
  name: "xnxx",
  alias: ["xnxxsearch", "buscarxnxx", "xnxxbuscar"],
  category: "nsfw",
  description: "Busca videos +18 en XNXX",
  usage: ".xnxx <búsqueda>",
  example: ".xnxx ejemplo",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
};

const API_URL = "https://api-gura-test.onrender.com/search/xnxx";
const MAX_RESULTADOS = 6;

const ayuda = (p) =>
  [
    "╭─── ❖ 『 🔞 *XNXX SEARCH* 』 ❖",
    "│",
    "│ 🔎 Escribí lo que querés buscar",
    "│",
    `│ ⌨️ *${p}xnxx* tu búsqueda`,
    `│ 💬 O respondé a un mensaje con *${p}xnxx*`,
    "│",
    "│ ⚠️ Solo para mayores de 18 años",
    "╰──────────────────❖",
  ].join("\n");

/** Deja el texto "info" de la API en una sola línea corta. */
function limpiarInfo(info) {
  return String(info || "")
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => s && s !== "-")
    .join(" · ");
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const query = (m.args || []).join(" ").trim() || (m.quoted?.text || "").trim();

  if (!query) return m.reply(ayuda(prefix));

  await m.react("🔞").catch(() => {});

  try {
    const { data } = await axios.get(API_URL, {
      params: { q: query },
      timeout: 60000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
    });

    if (!data?.status) throw new Error(data?.message || "La API no respondió.");

    const lista = Array.isArray(data?.result) ? data.result : [];
    if (!lista.length) throw new Error(`No encontré videos para: *${query}*`);

    const lineas = [
      `╭─── ❖ 『 🔞 *XNXX SEARCH* 』 ❖`,
      `│ 🔎 *${query}*`,
      `│`,
    ];

    lista.slice(0, MAX_RESULTADOS).forEach((v, i) => {
      const info = limpiarInfo(v.info);
      lineas.push(`│ ${i + 1}. *${String(v.title || "Sin título").slice(0, 120)}*`);
      if (info) lineas.push(`│    ${info}`);
      lineas.push(`│    ${v.link}`);
      lineas.push(`│`);
    });

    lineas.push(`│ ⚠️ Solo para mayores de 18 años`);
    lineas.push(`╰──────────────────❖`);

    await sock.sendMessage(m.chat, { text: lineas.join("\n") }, { quoted: m });
    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[XNXX]", err.message);
    await m.react("❌").catch(() => {});
    await m.reply(`❌ ${err.message || "No pude buscar."}\n\n${ayuda(prefix)}`);
  }
}

export { pluginConfig as config, handler };
