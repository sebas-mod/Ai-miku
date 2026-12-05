/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { menu18, videos18, isMenu18Enabled } from "../../src/settings/menu18.js";

const pluginConfig = {
  name: "+18",
  alias: ["menu18", "videos18", "18", "adultos"],
  category: "nsfw",
  description: "Muestra el menú +18 de videos (solo si el dueño lo activó)",
  usage: ".+18",
  example: ".+18",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function buildText(prefix) {
  const lines = [];
  lines.push("🔞 *" + menu18.title + "* 🔞");
  lines.push("");
  lines.push("« " + menu18.note + " »");
  lines.push("");

  for (const section of menu18.sections) {
    lines.push("—–·「 " + section.emoji + " " + section.title + " 」·–—");
    for (const item of section.items) {
      const total = videos18[item.command]?.length || 0;
      lines.push("   ✧ *" + item.name + "* — " + item.desc + " *(" + total + ")*");
      lines.push("     `" + prefix + item.command + "`");
    }
    lines.push("");
  }

  lines.push("—–·「 AVISO 」·–—");
  lines.push("   ✧ Cada comando envía un video al azar");
  lines.push("   ✧ Contenido solo para adultos (+18)");
  lines.push("");
  lines.push("> Abrí este menú con `" + prefix + "+18`");
  return lines.join("\n");
}

async function handler(m, { db }) {
  const prefix = m.prefix || ".";

  if (!isMenu18Enabled(db)) {
    if (m.isOwner) {
      return m.reply(
        "🔒 *MENÚ +18 DESACTIVADO*\n\n" +
          "> Nadie puede verlo ahora.\n" +
          "> Activalo con `" + prefix + "nsfw on`",
      );
    }
    return m.reply(
      "🔒 *MENÚ +18 DESACTIVADO*\n\n" +
        "> El dueño todavía no habilitó este menú.",
    );
  }

  await m.react("🔞");
  return m.reply(buildText(prefix));
}

export { pluginConfig as config, handler };
