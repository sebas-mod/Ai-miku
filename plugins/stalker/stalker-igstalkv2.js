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
  name: "igstalkv2",
  alias: ["ig2", "igstalk2", "stalkig", "perfiligv2"],
  category: "stalker",
  description: "Consulta un perfil de Instagram con la API nueva",
  usage: ".igstalkv2 <usuario o link>",
  example: ".igstalkv2 instagram",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  cooldown: 8,
  energi: 1,
  isEnabled: true,
};

const API_URL = "https://api-gura-test.onrender.com/stalk/instagram";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const ayuda = (p) =>
  [
    "╭─── ❖ 『 📸 *INSTAGRAM STALK* 』 ❖",
    "│",
    "│ 🔎 Escribí el usuario o el link del perfil",
    "│",
    `│ ⌨️ *${p}igstalkv2* instagram`,
    `│ 💬 O respondé a un mensaje con *${p}igstalkv2*`,
    "╰──────────────────❖",
  ].join("\n");

/** Saca el nombre de usuario de un link o de un @usuario. */
function limpiarUsuario(texto) {
  const link = texto.match(/instagram\.com\/([^/?#\s]+)/i);
  const base = link ? link[1] : texto;
  return String(base).trim().replace(/^@/, "").replace(/[/?#].*$/, "");
}

async function handler(m, { sock }) {
  const prefix = m.prefix || ".";
  const entrada = (m.args || []).join(" ").trim() || (m.quoted?.text || "").trim();
  if (!entrada) return m.reply(ayuda(prefix));

  const usuario = limpiarUsuario(entrada);
  if (!usuario) return m.reply(`❌ No entendí el usuario.\n\n${ayuda(prefix)}`);

  await m.react("🔎").catch(() => {});

  try {
    const { data } = await axios.get(API_URL, {
      params: { user: usuario },
      timeout: 60000,
      headers: { "User-Agent": UA, Accept: "application/json" },
    });

    if (!data?.status) throw new Error(data?.message || "La API no respondió.");

    const r = data?.result || {};
    const nombre = r.name || r.full_name || r.fullname || "";
    const user = r.username || r.user || "";
    const bio = r.bio || r.biography || "";

    if (!nombre && !user && !bio) {
      throw new Error("La API no devolvió datos del perfil. Puede estar bloqueada; probá otra vez en un rato.");
    }

    const caption =
      `╭─── ❖ 『 📸 *INSTAGRAM STALK* 』 ❖\n` +
      `│ 👤 *${nombre || "-"}*${r.verified ? " ☑️" : ""}\n` +
      `│ 🔖 @${user || usuario}\n` +
      (r.followers || r.followers_count ? `│ 👥 Seguidores: ${r.followers ?? r.followers_count}\n` : "") +
      (r.following || r.following_count ? `│ 🤝 Siguiendo: ${r.following ?? r.following_count}\n` : "") +
      (r.posts || r.posts_count ? `│ 🖼️ Publicaciones: ${r.posts ?? r.posts_count}\n` : "") +
      (r.private !== undefined ? `│ 🔒 Privado: ${r.private ? "Sí" : "No"}\n` : "") +
      `│\n` +
      `│ 📝 ${String(bio || "-").slice(0, 250)}\n` +
      `│ 🔗 https://instagram.com/${user || usuario}\n` +
      `╰──────────────────❖`;

    const avatar = r.avatar || r.profile_pic_url || r.profile_pic_url_hd || r.photo;
    if (avatar) {
      try {
        await sock.sendMessage(m.chat, { image: { url: avatar }, caption }, { quoted: m });
        await m.react("✅").catch(() => {});
        return;
      } catch {}
    }

    await sock.sendMessage(m.chat, { text: caption }, { quoted: m });
    await m.react("✅").catch(() => {});
  } catch (err) {
    console.error("[IGSTALKV2]", err.message);
    await m.react("❌").catch(() => {});
    await m.reply(`❌ ${err.message || "No pude consultar el perfil."}\n\n${ayuda(prefix)}`);
  }
}

export { pluginConfig as config, handler };
