/**
 * Inventario del personaje RPG.
 * Uso: .rpginventario
 */
import { OBJETOS, datosNivel, numero } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpginventario",
  alias: ["rpginv", "mochila", "rpgbolsa"],
  category: "rpg",
  description: "Muestra los objetos que lleva tu personaje RPG",
  usage: ".rpginventario",
  example: ".rpginventario",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const n = datosNivel(pj);
  const entradas = Object.entries(pj.inventario || {}).filter(([, c]) => Number(c) > 0);

  const equipo = [
    pj.arma && OBJETOS[pj.arma] ? `🗡️ Arma: *${OBJETOS[pj.arma].nombre}* (+${OBJETOS[pj.arma].ataque} ataque)` : "🗡️ Arma: sin equipar",
    pj.armadura && OBJETOS[pj.armadura]
      ? `🛡️ Armadura: *${OBJETOS[pj.armadura].nombre}* (+${OBJETOS[pj.armadura].defensa} defensa)`
      : "🛡️ Armadura: sin equipar",
  ];

  const lista = entradas.length
    ? entradas
        .map(([id, cant]) => {
          const o = OBJETOS[id] || { nombre: id, emoji: "📦", precio: 0 };
          return `│ ${o.emoji} *${o.nombre}* x${numero(cant)}\n│    ↳ vale ${numero(Math.floor((o.precio || 0) / 2))} oro al vender`;
        })
        .join("\n")
    : "│ 📦 La mochila está vacía.\n│    ↳ Compra con *" + prefix + "rpgcomprar*";

  return m.reply(
    `╭─── ❖ 『 🎒 *MOCHILA DE ${String(pj.nombre).toUpperCase()}* 』 ❖\n` +
      `│ ⭐ Nivel: ${n.nivel} • ❤️ ${pj.hp}/${pj.hpMax}\n` +
      `├─── ❖ 『 ⚔️ *EQUIPAMIENTO* 』 ❖\n` +
      equipo.map((l) => `│ ${l}`).join("\n") +
      `\n├─── ❖ 『 📦 *OBJETOS* 』 ❖\n` +
      `${lista}\n` +
      `╰──────────────────────────❖\n` +
      `_${numero(pj.oro)} oro • ${numero(pj.banco)} en el banco_`
  );
}

export { pluginConfig as config, handler };
