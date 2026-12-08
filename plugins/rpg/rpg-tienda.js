/**
 * Tienda del RPG.
 * Uso: .rpgtie
 */
import { OBJETOS, numero } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgtie",
  alias: ["tiendarapg", "tiendarpg", "rpgt"],
  category: "rpg",
  description: "Muestra la tienda RPG con los precios de cada objeto",
  usage: ".rpgtie",
  example: ".rpgtie",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const GRUPOS = [
  { titulo: "🧪 CONSUMIBLES", tipo: "consumible" },
  { titulo: "🗡️ ARMAS", tipo: "arma" },
  { titulo: "🛡️ ARMADURAS", tipo: "armadura" },
  { titulo: "📦 MATERIALES", tipo: "material" },
];

async function handler(m, ctx) {
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const secciones = GRUPOS.map((g) => {
    const filas = Object.entries(OBJETOS)
      .filter(([, o]) => o.tipo === g.tipo)
      .map(([id, o]) => {
        const extra = o.ataque ? ` (+${o.ataque} ataque)` : o.defensa ? ` (+${o.defensa} defensa)` : o.cura ? ` (cura ${o.cura})` : "";
        return `│ ${o.emoji} *${o.nombre}* — ${numero(o.precio)} oro${extra}\n│    ↳ *${prefix}rpgcomprar ${id}*`;
      })
      .join("\n");
    return `├─── ❖ 『 ${g.titulo} 』 ❖\n${filas}`;
  }).join("\n");

  return m.reply(
    `╭─── ❖ 『 🏪 *TIENDA RPG* 』 ❖\n` +
      `│ 💰 Tu oro: *${numero(pj.oro)}*\n` +
      `${secciones}\n` +
      `├─── ❖ 『 💸 *VENTA* 』 ❖\n` +
      `│ ◦ Vende a la mitad del precio con *${prefix}rpgvender objeto*\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
