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
  name: "npmstalk",
  alias: ["stalkearnpm", "npminfo"],
  category: "stalker",
  description: "Consulta información de un paquete NPM (versión, autor y descargas semanales)",
  usage: ".npmstalk <nombre-paket>",
  example: ".npmstalk axios",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 5, energi: 1, isEnabled: true,
};

async function handler(m) {
  const pkg = String(m.text || "").trim();
  if (!pkg) return m.reply(`📦 ¡Escribe el nombre del paquete NPM!\n> Ejemplo: \`${m.prefix}npmstalk axios\``);

  await m.react("🔎");
  try {
    const [{ data }, dlRes] = await Promise.all([
      axios.get(`https://registry.npmjs.org/${encodeURIComponent(pkg)}`, { timeout: 12000 }),
      axios.get(`https://api.npmjs.org/downloads/point/last-week/${encodeURIComponent(pkg)}`, { timeout: 10000 }).catch(() => ({ data: {} })),
    ]);

    const latest = data["dist-tags"]?.latest || "-";
    const latestObj = data.versions?.[latest] || {};
    const author = typeof latestObj.author === "string" ? latestObj.author : latestObj.author?.name || "-";
    const updated = data.time?.modified ? new Date(data.time.modified).toLocaleDateString("es-ES", { dateStyle: "medium" }) : "-";
    const weekly = Number(dlRes.data?.downloads || 0).toLocaleString("es-ES");

    const text =
      `╭─❖「 📦 *NPM PACKAGE STALKER* 」\n` +
      `│ 🏷️ Paquete   : *${data.name}*\n` +
      `│ 🔖 Versión   : \`v${latest}\`\n` +
      `│ 👤 Autor     : ${author}\n` +
      `│ 📜 Licencia  : ${latestObj.license || data.license || "-"}\n` +
      `│ 📥 Descargas/sem : *${weekly}*\n` +
      `│ 🕒 Actualización: ${updated}\n` +
      `├───〔 *DESCRIPCIÓN* 〕\n` +
      `│ ${data.description || "-"}\n` +
      `│ 🔗 https://www.npmjs.com/package/${data.name}\n` +
      `╰─────────────────────❖`;

    await m.reply(text);
    await m.react("✅");
  } catch (err) {
    await m.react("❌");
    const msg = err?.response?.status === 404 ? `No se encontró el paquete NPM *${pkg}*.` : `No se pudieron obtener los datos de NPM: ${err.message}`;
    await m.reply(`❌ ${msg}`);
  }
}

export { pluginConfig as config, handler };
