/**
 * Mercado entre jugadores: ver publicaciones.
 * Uso: .rpgmercado
 */
import { OBJETOS, mercado, numero } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgmercado",
  alias: ["mercadorpg", "rpgshop", "rpgferia"],
  category: "rpg",
  description: "Muestra los objetos que otros jugadores ponen en venta",
  usage: ".rpgmercado",
  example: ".rpgmercado",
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

  const lista = mercado().filter((p) => p.vendedor !== pj.jid);

  if (!lista.length) {
    return m.reply(
      `🏪 El mercado está vacío.\n> Publica algo con *${prefix}rpgvendermercado objeto cantidad precio*`
    );
  }

  const filas = lista
    .slice(0, 15)
    .map((p) => {
      const o = OBJETOS[p.objeto] || { nombre: p.objeto, emoji: "📦" };
      return (
        `│ ${o.emoji} *${o.nombre}* x${p.cantidad} — ${numero(p.precio)} oro\n` +
        `│    ↳ vendedor: ${p.vendedorNombre}\n` +
        `│    ↳ comprar: *${prefix}rpgcomprarmercado ${p.id}*`
      );
    })
    .join("\n");

  return m.reply(
    `╭─── ❖ 『 🏪 *MERCADO RPG* 』 ❖\n` +
      `│ 💰 Tu oro: ${numero(pj.oro)}\n` +
      `├─── ❖ 『 📦 *EN VENTA* 』 ❖\n` +
      `${filas}\n` +
      `├─── ❖ 『 💡 *VENDER* 』 ❖\n` +
      `│ ◦ *${prefix}rpgvendermercado objeto cantidad precio*\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
