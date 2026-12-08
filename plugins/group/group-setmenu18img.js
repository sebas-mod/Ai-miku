import { getDatabase } from "../../src/lib/data/database.js";

const pluginConfig = {
  name: "setmenu18img",
  alias: ["cambiarmenu18imagen", "menu18img", "menu18imagen", "quitarmen18imagen", "quitarmenu18img", "borrarmenu18img", "resetmenu18img"],
  category: "group",
  description: "Establece la imagen del menú +18 (URL original)",
  usage: ".setmenu18img <url|reset>",
  example: ".setmenu18img https://ejemplo.com/imagen.jpg",
  isGroup: true,
  isAdmin: true,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function isValidHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

async function handler(m) {
  const db = getDatabase();
  const text = (m.fullArgs?.trim() || m.args.join(" ") || "").trim();
  const cmd = (m.command || "").toLowerCase();
  const isDelete = ["delmenu18img", "quitarmenu18img", "borrarmenu18img", "resetmenu18img"].includes(cmd);

  if (isDelete || /^(reset|borrar|eliminar|quitar|off|delete|remove)$/i.test(text)) {
    const group = db.getGroup(m.chat) || {};
    delete group.menu18Image;
    delete group.menu18Img;
    db.setGroup(m.chat, group);
    return m.reply("✅ Imagen del menú +18 restablecida a la predeterminada.");
  }

  if (!text) {
    return m.reply(
      `🖼️ *IMAGEN DEL MENÚ +18*\n\n` +
        `Establece una imagen personalizada (URL original) para el menú +18 de este grupo.\n\n` +
        `*Uso:*\n` +
        `• \`${m.prefix}setmenu18img https://ejemplo.com/imagen.jpg\`\n` +
        `• \`${m.prefix}setmenu18img reset\` (quitar imagen personalizada)\n\n` +
        `> También puedes usar: .delmenu18img`
    );
  }

  if (!isValidHttpUrl(text)) {
    return m.reply("❌ URL inválida. Usa un enlace http/https directo a la imagen.\n\nEjemplo: `.setmenu18img https://ejemplo.com/imagen.jpg`");
  }

  db.setGroup(m.chat, { menu18Image: text, menu18Img: text });
  return m.reply(`✅ Imagen del menú +18 actualizada.\n\nURL: ${text}\n\n> Se usará en \`${m.prefix}menu18\`. Para quitarla: \`${m.prefix}delmenu18img\``);
}

export default {
  config: pluginConfig,
  handler,
};
