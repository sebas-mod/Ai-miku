/**
 * Alimentar a tu mascota.
 * Uso: .rpgalimentar
 */
import { alimentarMascota, curar, guardarRpg, numero, quitarObjeto } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgalimentar",
  alias: ["alimentarmascota", "rpgcomida", "rpgfeed"],
  category: "rpg",
  description: "Da de comer a tu mascota para que suba de nivel",
  usage: ".rpgalimentar",
  example: ".rpgalimentar",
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

  if (!pj.mascota) {
    return m.reply(`🐾 No tienes mascota.\n> Adopta una con *${prefix}rpgmascota*.`);
  }

  if ((Number(pj.mascota.hambre) || 0) >= 95) {
    return m.reply(`🍖 *${pj.mascota.nombre}* ya está lleno. Vuelve más tarde.`);
  }

  let comida = null;
  for (const id of ["pescado", "cuero"]) {
    if ((Number(pj.inventario?.[id]) || 0) > 0) {
      comida = id;
      break;
    }
  }

  if (comida) {
    quitarObjeto(pj, comida, 1);
  } else if ((Number(pj.oro) || 0) >= 150) {
    pj.oro -= 150;
    comida = "comida comprada";
  } else {
    return m.reply(
      `🍖 No tienes pescado ni cuero, y comprar comida cuesta *150* oro (tienes *${numero(pj.oro)}*).\n` +
        `> Pesca con *${prefix}rpgpescar* o caza con *${prefix}rpgcazar*.`
    );
  }

  const mascota = alimentarMascota(pj, 35);
  guardarRpg();

  return m.reply(
    `╭─── ❖ 『 🍖 *MASCOTA ALIMENTADA* 』 ❖\n` +
      `│ 🐾 *${mascota.nombre}*\n` +
      `│ 🍽️ Comió: ${comida}\n` +
      `│ 🍖 Hambre: ${mascota.hambre}/100\n` +
      `│ ⭐ Nivel: ${mascota.nivel} • EXP: ${mascota.exp}/100\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
