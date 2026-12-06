/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import fs from "fs";
import path from "path";
import { unloadPlugin } from "../../src/lib/core/plugins.js";
import te from "../../src/lib/core/error.js";

const pluginConfig = {
  name: "delplugin",
  alias: ["delpl", "hapusplugin", "removeplugin", "eliminarplugin"],
  category: "owner",
  description: "Elimina un plugin por su nombre",
  usage: ".delplugin <nombre>",
  example: ".delplugin bliblidl",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function findPluginFile(pluginsDir, name) {
  const folders = fs
    .readdirSync(pluginsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  for (const folder of folders) {
    const folderPath = path.join(pluginsDir, folder);
    const files = fs.readdirSync(folderPath).filter((f) => f.endsWith(".js"));

    for (const file of files) {
      const baseName = file.replace(".js", "");
      if (baseName.toLowerCase() === name.toLowerCase()) {
        return { folder, file, path: path.join(folderPath, file) };
      }
    }
  }

  return null;
}

async function handler(m, { sock }) {
  const name = m.fullArgs?.trim() || m.args?.[0];

  if (!name) {
    return m.reply(
      `🗑️ *DEL PLUGIN*\n\n` +
        `Elimina un plugin por su nombre\n\n` +
        `*Ejemplo:*\n` +
        `\`${m.prefix}delplugin bliblidl\``,
    );
  }

  await m.react("🕕");

  try {
    const pluginsDir = path.join(process.cwd(), "plugins");
    const found = findPluginFile(pluginsDir, name);

    if (!found) {
      await m.react("❌");
      return m.reply(`❌ *ERROR*\n\nPlugin \`${name}\` no encontrado`);
    }

    let unloadResult = { success: false };
    try {
      unloadResult = unloadPlugin(found.path) || { success: true };
    } catch {}

    fs.unlinkSync(found.path);

    await m.react("✅");
    return m.reply(
      `✅ *PLUGIN ELIMINADO*\n\n` +
        `╭─〔 *DETAIL* 〕───⬣\n` +
        `│ Archivo: \`${found.file}\`\n` +
        `│ Folder: \`${found.folder}\`\n` +
        `│ Unload: ${unloadResult.success ? "✅ Éxito" : "⚠️ Pending"}\n` +
        `╰───────⬣\n\n` +
        `¡El plugin se eliminó y ya no está activo!`,
    );
  } catch (error) {
    await m.react("☢");
    await m.reply(te(m.prefix, m.command, m.pushName));
  }
}

export { pluginConfig as config, handler };
