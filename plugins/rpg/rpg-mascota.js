/**
 * Mascotas del RPG: ver y adoptar.
 * Uso: .rpgmascota [tipo] [nombre]
 */
import { MASCOTAS, crearMascota, guardarRpg, numero } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgmascota",
  alias: ["mascota", "mascotasrpg", "rpggato"],
  category: "rpg",
  description: "Adopta una mascota que te ayuda en el RPG",
  usage: ".rpgmascota <tipo> [nombre]",
  example: ".rpgmascota zorro Kitsune",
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
  const tipo = (args[0] || "").toLowerCase();

  if (pj.mascota) {
    if (tipo) {
      const nuevo = args.join(" ").slice(0, 20);
      pj.mascota.nombre = nuevo;
      guardarRpg();
      return m.reply(`✅ Tu mascota ahora se llama *${nuevo}*.`);
    }
    const base = MASCOTAS[pj.mascota.tipo] || { emoji: "🐾", bono: 0 };
    return m.reply(
      `╭─── ❖ 『 🐾 *TU MASCOTA* 』 ❖\n` +
        `│ ${base.emoji} *${pj.mascota.nombre}* (${pj.mascota.tipo})\n` +
        `│ ⭐ Nivel: ${pj.mascota.nivel} • EXP: ${pj.mascota.exp}/100\n` +
        `│ 🍖 Hambre: ${pj.mascota.hambre}/100\n` +
        `│ ⚔️ Bonus de ataque: +${base.bono}\n` +
        `├─── ❖ 『 🎮 *QUÉ PUEDES HACER* 』 ❖\n` +
        `│ ◦ *${prefix}rpgalimentar* — darle de comer\n` +
        `│ ◦ *${prefix}rpgbatalla @user* — pelear contra otra mascota\n` +
        `│ ◦ *${prefix}rpgmascota nombre* — cambiarle el nombre\n` +
        `╰──────────────────────────❖`
    );
  }

  if (!tipo) {
    const lista = Object.entries(MASCOTAS)
      .map(([id, m2]) => `│ ${m2.emoji} *${m2.nombre}* — ${numero(m2.precio)} oro (+${m2.bono} ataque)\n│    ↳ *${prefix}rpgmascota ${id}*`)
      .join("\n");
    return m.reply(
      `╭─── ❖ 『 🐾 *MASCOTAS* 』 ❖\n` +
        `│ ✦ Una mascota pelea contigo y te da ataque extra.\n` +
        `├─── ❖ 『 🐣 *DISPONIBLES* 』 ❖\n` +
        `${lista}\n` +
        `├─── ❖ 『 💰 *TU ORO* 』 ❖\n` +
        `│ ${numero(pj.oro)} oro\n` +
        `╰──────────────────────────❖\n` +
        `_Ejemplo: *${prefix}rpgmascota zorro Kitsune*_`
    );
  }

  const base = MASCOTAS[tipo];
  if (!base) {
    return m.reply(`❌ No existe la mascota *${tipo}*.\n> Mira la lista con *${prefix}rpgmascota*.`);
  }

  if ((Number(pj.oro) || 0) < base.precio) {
    return m.reply(`❌ Necesitas *${numero(base.precio)}* oro y tienes *${numero(pj.oro)}*.`);
  }

  const nombre = args.slice(1).join(" ").slice(0, 20) || base.nombre;
  pj.oro -= base.precio;
  const mascota = crearMascota(pj, tipo, nombre);
  guardarRpg();
  await m.react?.("🐾");

  return m.reply(
    `╭─── ❖ 『 🎉 *¡MASCOTA ADOPTADA!* 』 ❖\n` +
      `│ ${base.emoji} *${mascota.nombre}*\n` +
      `│ ⭐ Nivel: ${mascota.nivel}\n` +
      `│ ⚔️ Bonus de ataque: +${base.bono}\n` +
      `│ 💰 Te queda: ${numero(pj.oro)} oro\n` +
      `╰──────────────────────────❖\n` +
      `_Aliméntala con *${prefix}rpgalimentar*_`
  );
}

export { pluginConfig as config, handler };
