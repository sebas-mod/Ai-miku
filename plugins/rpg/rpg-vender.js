/**
 * Vender objetos del inventario.
 * Uso: .rpgvender objeto [cantidad]
 */
import {
  buscarObjeto,
  guardarRpg,
  numero,
  objeto as datosObjeto,
  quitarObjeto,
} from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgvender",
  alias: ["venderrpg", "rpgsell"],
  category: "rpg",
  description: "Vende objetos de tu mochila por oro",
  usage: ".rpgvender <objeto> [cantidad]",
  example: ".rpgvender hierro 3",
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

  if (!id) {
    return m.reply(`❌ No encontré ese objeto.\n> Mira tu mochila con *${prefix}rpginventario*`);
  }

  const o = datosObjeto(id);
  const tiene = Number(pj.inventario?.[id]) || 0;

  if (!tiene) {
    return m.reply(`❌ No tienes *${o.nombre}* en la mochila.`);
  }

  const cantidad = Math.min(
    tiene,
    Math.max(1, Math.floor(Number(String(args[1] || "1").replace(/[^\d]/g, "")) || 1))
  );

  if (pj.arma === id) pj.arma = null;
  if (pj.armadura === id) pj.armadura = null;

  quitarObjeto(pj, id, cantidad);
  const ganancia = Math.floor((o.precio / 2) * cantidad);
  pj.oro = (Number(pj.oro) || 0) + ganancia;
  guardarRpg();

  return m.reply(
    `╭─── ❖ 『 💸 *VENTA REALIZADA* 』 ❖\n` +
      `│ ${o.emoji} *${o.nombre}* x${cantidad}\n` +
      `│ 💰 Ganaste: *${numero(ganancia)} oro*\n` +
      `│ 💵 Cartera: *${numero(pj.oro)} oro*\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
