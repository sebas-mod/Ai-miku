/**
 * Plugin: Cambiar imagen por defecto (cmbimg)
 * Establece una URL de imagen por defecto para una clave (ej: menu, small, etc.)
 * y la guarda en la base de datos para que persista tras reinicios.
 */
import { getDatabase } from "../../src/lib/data/database.js";
import { getThumbUrl, fetchThumb } from "../../src/lib/core/media.js";
import sharp from "sharp";
import config from "../../config.js";

const pluginConfig = {
  name: "cmbimg",
  alias: ["cmbimagen", "cambiarimagen", "setimg", "setimage"],
  category: "owner",
  description: "Establece una imagen por defecto para una clave (ej: menu, small) y la guarda en la base de datos.",
  usage: ".cmbimg <clave> <url>",
  example: ".cmbimg menu https://example.com/menu.jpg",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const isUrl = (v) => /^https?:\/\/\S+$/i.test(v || "");

async function handler(m, { args, prefix, command }) {
  const db = getDatabase();
  const thumbKeys = Object.keys(config.thumbUrl || {});
  const [key, value] = args;

  if (!key) {
    const rows = thumbKeys.map((k) => `• ${k}: ${getThumbUrl(k) || "-"}`);
    return m.reply(
      `🖼️ *IMÁGENES POR DEFECTO*\n\n${rows.join("\n")}\n\n` +
        `Cambiar: \`${prefix || "."}${command || "cmbimg"} <clave> <url>\`\n` +
        `Eliminar: \`${prefix || "."}${command || "cmbimg"} <clave> reset\``
    );
  }

  const name = key === "ppkosong" ? "ppKosong" : key;
  const valid = [...thumbKeys];
  if (!valid.includes(name)) {
    return m.reply(`❌ Clave no reconocida.\nOpciones: ${valid.join(", ")}`);
  }

  const current = { ...(db.setting("mediaUrl") || {}) };

  if (value === "reset") {
    delete current[name];
    db.setting("mediaUrl", current);
    return m.reply(`♻️ Se eliminó la personalización de *${name}*; se vuelve a usar config.js`);
  }

  if (!isUrl(value)) {
    return m.reply(
      `❌ URL no válida.\nEjemplo: \`${prefix || "."}${command || "cmbimg"} ${name} https://example.com/file\``
    );
  }

  current[name] = value;
  db.setting("mediaUrl", current);

  try {
    const buf = await fetchThumb(name, false);
    if (!buf) throw new Error("No se pudo descargar la imagen");
    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height) throw new Error("El archivo no es una imagen válida");
  } catch (e) {
    delete current[name];
    db.setting("mediaUrl", current);
    return m.reply(`❌ No se pudo usar esa imagen: ${e.message}\nVerifica que la URL sea directa y accesible.`);
  }

  return m.reply(`✅ *${name}* configurado a:\n${value}\n\n> Se guardó en la base de datos y persistirá tras reinicios.`);
}

export { pluginConfig as config, handler };