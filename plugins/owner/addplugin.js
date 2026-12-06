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
import { hotReloadPlugin } from "../../src/lib/core/plugins.js";
import te from "../../src/lib/core/error.js";

const pluginConfig = {
  name: "addplugin",
  alias: ["addpl", "tambahplugin", "agregarplugin"],
  category: "owner",
  description: "Añade un plugin nuevo a partir del código que respondas",
  usage: ".addplugin [nombrefile] [folder]",
  example: ".addplugin bliblidl downloader",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function extractPluginInfo(code) {
  const info = { name: null, category: null };
  const nameMatch = code.match(/name:\s*['"`]([^'"`]+)['"]/i);
  if (nameMatch) info.name = nameMatch[1];
  const categoryMatch = code.match(/category:\s*['"`]([^'"`]+)['"]/i);
  if (categoryMatch) info.category = categoryMatch[1];
  return info;
}

async function handler(m, { sock }) {
  const quoted = m.quoted;

  if (!quoted) {
    return m.reply(
      `📦 *AÑADIR PLUGIN*\n\n` +
        `Responde al código del plugin con el texto:\n` +
        `\`${m.prefix}addplugin\` - Auto detect\n` +
        `\`${m.prefix}addplugin namafile\` - Nombre personalizado\n` +
        `\`${m.prefix}addplugin nombrearchivo carpeta\` - Nombre y carpeta personalizados`,
    );
  }

  let code = quoted.text || quoted.body || "";

  if (
    quoted.mimetype === "application/javascript" ||
    quoted.filename?.endsWith(".js")
  ) {
    try {
      code = (await quoted.download()).toString();
    } catch (e) {
      return m.reply(`❌ *ERROR*\n\nNo se pudo descargar el archivo`);
    }
  }

  if (!code || code.length < 50) {
    return m.reply(`❌ *ERROR*\n\nEl código es demasiado corto o no es válido`);
  }

  const hasExport = code.includes("module.exports") || code.includes("export ");
  const hasConfig = code.includes("pluginConfig") || code.includes("config");
  if (!hasExport || !hasConfig) {
    return m.reply(
      `❌ *ERROR*\n\nEl código no tiene un formato de plugin válido\nDebe incluir export y config`,
    );
  }

  const extracted = extractPluginInfo(code);
  const args = m.args;

  let fileName = args[0] || extracted.name;
  let folderName = args[1] || extracted.category;

  if (!fileName) {
    return m.reply(
      `❌ *ERROR*\n\nNo se pudo detectar el nombre del plugin\nUsa \`${m.prefix}addplugin <nombrearchivo>\``,
    );
  }

  if (!folderName) folderName = "other";

  fileName = fileName.toLowerCase().replace(/[^a-z0-9\-_]/g, "");
  folderName = folderName.toLowerCase().replace(/[^a-z0-9\-_]/g, "");

  if (!fileName) {
    return m.reply(`❌ *ERROR*\n\nNombre de archivo no válido`);
  }

  await m.react("🕕");

  try {
    const pluginsDir = path.join(process.cwd(), "plugins");
    const folderPath = path.join(pluginsDir, folderName);
    const filePath = path.join(folderPath, `${fileName}.js`);

    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
    }

    if (fs.existsSync(filePath)) {
      await m.react("❌");
      return m.reply(
        `❌ *ERROR*\n\n` +
          `El archivo \`${fileName}.js\` ya existe en la carpeta \`${folderName}\`\n\n` +
          `💡 Usa \`${m.prefix}ganticode ${fileName} ${folderName}\` para reemplazar el código existente`,
      );
    }

    fs.writeFileSync(filePath, code);

    let reloadResult = { success: false };
    try {
      reloadResult = (await hotReloadPlugin(filePath)) || { success: true };
    } catch {}

    await m.react("✅");
    return m.reply(
      `✅ *PLUGIN AÑADIDO*\n\n` +
        `╭─〔 *DETAIL* 〕───⬣\n` +
        `│ Archivo: \`${fileName}.js\`\n` +
        `│ Carpeta: \`${folderName}\`\n` +
        `│ Size: \`${code.length} bytes\`\n` +
        `│ Hot Reload: ${reloadResult.success ? "✅ Éxito" : "⚠️ Pending"}\n` +
        `╰───────⬣\n\n` +
        `¡El plugin ya está activo y listo para usar!`,
    );
  } catch (error) {
    await m.react("☢");
    await m.reply(te(m.prefix, m.command, m.pushName));
  }
}

export { pluginConfig as config, handler };
