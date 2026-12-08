import { getDatabase } from "../../src/lib/data/database.js";

const pluginConfig = {
  name: "setmenuimg",
  alias: ["cambiarmenimagen", "menuimagen", "menimagen", "quitarmenimagen", "quitarmenuimg", "borrarmenuimg", "restablecermenuimagen"],
  category: "group",
  description: "Establece la imagen del menú (URL original)",
  usage: ".setmenuimg <url|reset>",
  example: ".setmenuimg https://ejemplo.com/imagen.jpg",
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

async function handler(m, { command }) {
  const db = getDatabase();
  const text = (m.fullArgs?.trim() || m.args.join(" ") || "").trim();
  const cmd = (command || "").toLowerCase();
  const isDelete = ["delmenuimg", "quitarmenuimg", "borrarmenuimg", "resetmenuimg"].includes(cmd);

  if (isDelete || /^(reset|borrar|eliminar|quitar|off|delete|remove)$/i.test(text)) {
    const group = db.getGroup(m.chat) || {};
    delete group.menuImage;
    delete group.menuImg;
    db.setGroup(m.chat, group);
    return m.reply("✅ Imagen del menú restablecida a la predeterminada.");
  }

  if (!text) {
    return m.reply(
      `🖼️ *IMAGEN DEL MENÚ*\n\n` +
        `Establece una imagen personalizada (URL original) para el menú de este grupo.\n\n` +
        `*Uso:*\n` +
        `• \`${m.prefix}setmenuimg https://ejemplo.com/imagen.jpg\`\n` +
        `• \`${m.prefix}setmenuimg reset\` (quitar imagen personalizada)\n\n` +
        `> También puedes usar: .delmenuimg`
    );
  }

  if (!isValidHttpUrl(text)) {
    return m.reply("❌ URL inválida. Usa un enlace http/https directo a la imagen.\n\nEjemplo: `.setmenuimg https://ejemplo.com/imagen.jpg`");
  }

  db.setGroup(m.chat, { menuImage: text, menuImg: text });
  return m.reply(`✅ Imagen del menú actualizada.\n\nURL: ${text}\n\n> Se usará en \`${m.prefix}menu\`. Para quitarla: \`${m.prefix}delmenuimg\``);
}

export default {
  config: pluginConfig,
  handler,
};
