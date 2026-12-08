/**
 * Comprar objetos en la tienda RPG.
 * Uso: .rpgcomprar objeto [cantidad]
 */
import {
  buscarObjeto,
  darObjeto,
  guardarRpg,
  numero,
  objeto as datosObjeto,
} from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgcomprar",
  alias: ["comprarrpg", "rpgbuy"],
  category: "rpg",
  description: "Compra objetos de la tienda RPG",
  usage: ".rpgcomprar <objeto> [cantidad]",
  example: ".rpgcomprar pocion 2",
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

  const args = (m.args || []).map((a) => String(a).trim()).filter(Boolean);
  const id = buscarObjeto(args[0] || "");
  const cantidad = Math.max(1, Math.floor(Number(String(args[1] || "1").replace(/[^\d]/g, "")) || 1));

  if (!id) {
    return m.reply(
      `❌ No encontré ese objeto.\n> Mira la tienda con *${prefix}rpgtie*`
    );
  }

  const o = datosObjeto(id);
  const total = o.precio * cantidad;

  if (total > (Number(pj.oro) || 0)) {
    return m.reply(
      `❌ No tienes suficiente oro.\n> Necesitas *${numero(total)}* y tienes *${numero(pj.oro)}*\n> Trabaja con *${prefix}rpgtrabajar*.`
    );
  }

  pj.oro = (Number(pj.oro) || 0) - total;
  darObjeto(pj, id, cantidad);
  guardarRpg();

  await m.react?.("🛒");

  return m.reply(
    `╭─── ❖ 『 🛒 *COMPRA REALIZADA* 』 ❖\n` +
      `│ ${o.emoji} *${o.nombre}* x${numero(cantidad)}\n` +
      `│ 💰 Pagaste: *${numero(total)} oro*\n` +
      `│ 💵 Te queda: *${numero(pj.oro)} oro*\n` +
      `├─── ❖ 『 💡 *SIGUIENTE PASO* 』 ❖\n` +
      `│ ◦ ${o.tipo === "arma" || o.tipo === "armadura" ? `Equípalo con *${prefix}rpgequipar ${id}*` : o.tipo === "consumible" ? `Úsalo con *${prefix}rpgcurar ${id}*` : `Véndelo con *${prefix}rpgvender ${id}*`}\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
