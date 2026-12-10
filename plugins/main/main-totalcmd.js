/**
 * Totales del bot: cuenta plugins, comandos, alias y categorías.
 * También muestra el total de autos del gacha y tu colección.
 * Uso: .totalcmd
 */
import fs from "node:fs";
import path from "node:path";
import {
  getAllPlugins,
  getAllCommandNames,
  getCategories,
  getCommandsByCategory,
} from "../../src/lib/core/plugins.js";
import config from "../../config.js";
import { AUTOS } from "../game/game-gachaauto.js";

const pluginConfig = {
  name: "totalcmd",
  alias: ["total", "ctotal", "contarcmds", "totalbot"],
  category: "main",
  description: "Muestra el total de plugins, comandos, alias y categorías del bot",
  usage: ".totalcmd",
  example: ".totalcmd",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

const ARCHIVO_GACHA = path.join(process.cwd(), "database", "gacha_autos.json");

function clave(jid = "") {
  const numero = String(jid || "").split("@")[0].split(":")[0].replace(/\D/g, "");
  return numero ? `${numero}@s.whatsapp.net` : String(jid || "");
}

function garageDelUsuario(jid) {
  try {
    if (!fs.existsSync(ARCHIVO_GACHA)) return { tiros: 0, unicos: 0 };
    const leido = JSON.parse(fs.readFileSync(ARCHIVO_GACHA, "utf8"));
    const datos = leido?.usuarios?.[clave(jid)];
    if (!datos) return { tiros: 0, unicos: 0 };
    return {
      tiros: Number(datos.tiros) || 0,
      unicos: Object.keys(datos.garage || {}).length,
    };
  } catch {
    return { tiros: 0, unicos: 0 };
  }
}

async function handler(m) {
  const plugins = getAllPlugins();
  const comandos = getAllCommandNames();
  const categorias = getCategories();
  const porCategoria = getCommandsByCategory();

  const unicos = Array.from(new Set(plugins));
  const activos = unicos.filter((p) => p.config?.isEnabled !== false).length;
  const apagados = unicos.length - activos;
  const nombres = new Set(
    unicos
      .map((p) => (Array.isArray(p.config?.name) ? p.config.name[0] : p.config?.name))
      .filter(Boolean),
  ).size;
  const alias = Math.max(comandos.length - nombres, 0);

  const detalle = Object.entries(porCategoria)
    .map(([cat, lista]) => ({ cat, total: lista.length }))
    .sort((a, b) => b.total - a.total);

  const garage = garageDelUsuario(m.sender);

  let texto = `📊 *ᴛᴏᴛᴀʟᴇs ᴅᴇʟ ʙᴏᴛ* 📊\n\n`;
  texto += `╭━━━━━━━━━━━━━━━━━━━━━⬣\n`;
  texto += `┃ 🧩 Plugins cargados: *${unicos.length}*\n`;
  texto += `┃ ✅ Activos: *${activos}*\n`;
  texto += `┃ ⛔ Apagados: *${apagados}*\n`;
  texto += `┃ ⌨️ Comandos: *${nombres}*\n`;
  texto += `┃ 🔁 Alias: *${alias}*\n`;
  texto += `┃ 🗂️ Categorías: *${categorias.length}*\n`;
  texto += `╰━━━━━━━━━━━━━━━━━━━━━⬣\n\n`;

  texto += `🏎️ *ɢᴀᴄʜᴀ ᴅᴇ ᴀᴜᴛᴏs*\n`;
  texto += `╭━━━━━━━━━━━━━━━━━━━━━⬣\n`;
  texto += `┃ 🚗 Autos en el juego: *${AUTOS.length}*\n`;
  texto += `┃ 🎯 Tus tiros: *${garage.tiros}*\n`;
  texto += `┃ 📦 Tu garage: *${garage.unicos}/${AUTOS.length}*\n`;
  texto += `╰━━━━━━━━━━━━━━━━━━━━━⬣\n\n`;

  texto += `🗂️ *ᴄᴏᴍᴀɴᴅᴏs ᴘᴏʀ ᴄᴀᴛᴇɢᴏʀíᴀ*\n`;
  texto += `╭━━━━━━━━━━━━━━━━━━━━━⬣\n`;
  texto += detalle.map((d) => `┃ • ${d.cat}: *${d.total}*`).join("\n");
  texto += `\n╰━━━━━━━━━━━━━━━━━━━━━⬣\n\n`;
  texto += `> _${config.bot?.name || "Ai Miku"}_`;

  await m.react?.("📊").catch?.(() => {});
  return m.reply(texto);
}

export { pluginConfig as config, handler };
