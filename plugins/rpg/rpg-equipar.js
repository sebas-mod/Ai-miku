/**
 * Equipar un arma o armadura que tengas en la mochila.
 * Uso: .rpgequipar objeto
 */
import {
  ataqueTotal,
  defensaTotal,
  guardarRpg,
  numero,
  objeto as datosObjeto,
  buscarObjeto,
} from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgequipar",
  alias: ["equiparrpg", "rpgequip"],
  category: "rpg",
  description: "Equipa un arma o armadura para subir tu ataque y defensa",
  usage: ".rpgequipar <objeto>",
  example: ".rpgequipar espada_acero",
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
  if (o.tipo !== "arma" && o.tipo !== "armadura") {
    return m.reply(`❌ *${o.nombre}* no se puede equipar.`);
  }

  if (!(Number(pj.inventario?.[id]) > 0)) {
    return m.reply(`❌ No tienes *${o.nombre}* en la mochila.\n> Cómpralo con *${prefix}rpgcomprar ${id}*`);
  }

  if (o.tipo === "arma") pj.arma = id;
  else pj.armadura = id;
  guardarRpg();

  await m.react?.("⚔️");

  return m.reply(
    `╭─── ❖ 『 ⚔️ *EQUIPADO* 』 ❖\n` +
      `│ ${o.emoji} *${o.nombre}*\n` +
      `│ ⚔️ Ataque total: *${numero(ataqueTotal(pj))}*\n` +
      `│ 🛡️ Defensa total: *${numero(defensaTotal(pj))}*\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
