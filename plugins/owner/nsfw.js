/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../../src/lib/data/database.js";
import { MENU18_SETTING } from "../../src/settings/menu18.js";

const pluginConfig = {
  name: "nsfw",
  alias: ["modo18", "activar18", "menu18on"],
  category: "owner",
  description: "Activa o desactiva el menú +18 (solo el dueño)",
  usage: ".nsfw on/off",
  example: ".nsfw on",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m) {
  const db = getDatabase();
  const action = String(m.args?.[0] || "").toLowerCase();
  const current = db.setting(MENU18_SETTING) || { enabled: false };
  const p = m.prefix || ".";

  if (!["on", "off", "activar", "desactivar"].includes(action)) {
    return m.reply(
      `🔞 *MENÚ +18*\n\n` +
        `> Estado actual: *${current.enabled ? "✅ ACTIVADO" : "❌ DESACTIVADO"}*\n` +
        (current.enabled && current.by
          ? `> Lo activó: *${current.by}*\n`
          : "") +
        `\n*CÓMO USAR (solo dueño):*\n` +
        `> \`${p}nsfw on\` — Activar el menú +18\n` +
        `> \`${p}nsfw off\` — Desactivar el menú +18\n\n` +
        `> Los usuarios ven el menú con \`${p}+18\` y solo funciona mientras esté activado.`,
    );
  }

  const enable = action === "on" || action === "activar";

  db.setting(MENU18_SETTING, {
    enabled: enable,
    by: m.pushName || m.sender,
    at: Date.now(),
  });
  db.save();
  await m.react(enable ? "🔞" : "✅");

  if (enable) {
    return m.reply(
      `🔞 *MENÚ +18 ACTIVADO*\n\n` +
        `> Los usuarios ya pueden abrirlo con \`${p}+18\`\n` +
        `> Para cerrarlo: \`${p}nsfw off\``,
    );
  }

  return m.reply(
    `✅ *MENÚ +18 DESACTIVADO*\n\n` +
      `> Nadie puede abrir el menú +18 hasta que lo actives de nuevo con \`${p}nsfw on\``,
  );
}

export { pluginConfig as config, handler };
