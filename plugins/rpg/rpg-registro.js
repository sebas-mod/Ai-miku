/**
 * Registro del sistema RPG (en texto, sin HTML).
 * Uso: .rpgregistro Nombre Clase
 */
import {
  CLASES,
  crearPersonaje,
  datosNivel,
  estadoRpg,
  getPersonaje,
  numero,
} from "../../src/lib/rpg/store.js";

const pluginConfig = {
  name: "rpgregistro",
  alias: ["registrarrpg", "crearpersonaje", "rpgregistro"],
  category: "rpg",
  description: "Crea tu personaje del RPG con un nombre y una clase",
  usage: ".rpgregistro <nombre> <clase>",
  example: ".rpgregistro Miku mago",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

const normalizar = (texto = "") =>
  String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

const nombresClases = () => Object.keys(CLASES).join(", ");

function ayuda(prefix) {
  const lista = Object.values(CLASES)
    .map((c) => `│ ${c.emoji} *${c.nombre}:* ${c.descripcion}`)
    .join("\n");
  return (
    `╭─── ❖ 『 🪪 *REGISTRO RPG* 』 ❖\n` +
    `│ ✦ Escribe tu nombre y tu clase.\n` +
    `│ ✦ Formato: *${prefix}rpgregistro Nombre Clase*\n` +
    `│ ✦ Ejemplo: *${prefix}rpgregistro Miku mago*\n` +
    `├─── ❖ 『 🎭 *CLASES DISPONIBLES* 』 ❖\n` +
    `${lista}\n` +
    `╰──────────────────────────❖\n` +
    `_✦ Clases: ${nombresClases()}_`
  );
}

async function handler(m, ctx) {
  const prefix = ctx.prefix || m.prefix || ".";

  if (!estadoRpg(m.chat)) {
    return m.reply(
      `⛔ El RPG está desactivado en este chat.\n> Un administrador debe activarlo con *${prefix}rpgon*.`
    );
  }

  const existente = getPersonaje(m.sender);
  if (existente) {
    const n = datosNivel(existente);
    return m.reply(
      `⚠️ Ya tienes un personaje.\n\n` +
        `│ 👤 *Nombre:* ${existente.nombre}\n` +
        `│ ⭐ *Nivel:* ${n.nivel}\n` +
        `│ 💰 *Oro:* ${numero(existente.oro)}\n\n` +
        `> Escribe *${prefix}rpgperfil* para verlo completo.`
    );
  }

  const args = (m.args || []).map((a) => String(a).trim()).filter(Boolean);
  if (!args.length) return m.reply(ayuda(prefix));

  let claseKey = "guerrero";
  let partesNombre = [...args];

  if (partesNombre.length > 1) {
    const posible = normalizar(partesNombre[partesNombre.length - 1]);
    if (CLASES[posible]) {
      claseKey = posible;
      partesNombre = partesNombre.slice(0, -1);
    } else if (posible === "guerrera") {
      claseKey = "guerrero";
      partesNombre = partesNombre.slice(0, -1);
    } else if (posible === "maga" || posible === "hechicero") {
      claseKey = "mago";
      partesNombre = partesNombre.slice(0, -1);
    } else if (posible === "curandero" || posible === "sanadora") {
      claseKey = "sanador";
      partesNombre = partesNombre.slice(0, -1);
    }
  } else if (CLASES[normalizar(partesNombre[0])]) {
    partesNombre = [];
  }

  const nombre = (partesNombre.join(" ") || m.pushName || "").trim();

  if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]{3,20}$/.test(nombre)) {
    return m.reply(
      `❌ Usa un nombre de 3 a 20 letras, sin números ni símbolos.\n> Ejemplo: *${prefix}rpgregistro Miku mago*`
    );
  }

  try {
    const pj = crearPersonaje(m.sender, nombre, claseKey);
    const clase = CLASES[claseKey];
    const n = datosNivel(pj);

    await m.react?.("🎉");

    return m.reply(
      `╭─── ❖ 『 🎉 *¡PERSONAJE CREADO!* 』 ❖\n` +
        `│ 👤 *Nombre:* ${pj.nombre}\n` +
        `│ 🎭 *Clase:* ${clase.emoji} ${clase.nombre}\n` +
        `│ ⭐ *Nivel:* ${n.nivel}\n` +
        `│ ❤️ *Vida:* ${pj.hp}/${pj.hpMax}\n` +
        `│ 💙 *Maná:* ${pj.mana}/${pj.manaMax}\n` +
        `│ 💰 *Oro inicial:* ${numero(pj.oro)}\n` +
        `├─── ❖ 『 🚀 *PRÓXIMOS PASOS* 』 ❖\n` +
        `│ ◦ *${prefix}rpgtrabajar* — ganar oro y EXP\n` +
        `│ ◦ *${prefix}rpgbanco* — guardar tu oro\n` +
        `│ ◦ *${prefix}rpgcrimen* — arriesgarlo todo\n` +
        `│ ◦ *${prefix}rpgperfil* — ver tu ficha\n` +
        `╰──────────────────────────❖\n` +
        `_✨ ${clase.descripcion}_`
    );
  } catch (e) {
    return m.reply(`❌ ${e.message}`);
  }
}

export { pluginConfig as config, handler };
