/**
 * Crafteo: convierte materiales en objetos.
 * Uso: .rpgcraftear [receta]
 */
import {
  OBJETOS,
  RECETAS,
  darObjeto,
  guardarRpg,
  numero,
  quitarObjeto,
} from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgcraftear",
  alias: ["craftear", "recetas", "rpgcraft"],
  category: "rpg",
  description: "Fabrica armas, armaduras y pociones con tus materiales",
  usage: ".rpgcraftear <receta>",
  example: ".rpgcraftear espada_acero",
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
  const pedido = (args[0] || "").toLowerCase();

  if (!pedido) {
    const lista = RECETAS.map((r) => {
      const salida = OBJETOS[r.resultado] || { nombre: r.resultado, emoji: "📦" };
      const mats = Object.entries(r.necesarios)
        .map(([id, n]) => `${OBJETOS[id]?.emoji || "📦"}${n}`)
        .join(" ");
      const tieneMats = Object.entries(r.necesarios).every(
        ([id, n]) => (Number(pj.inventario?.[id]) || 0) >= n
      );
      return (
        `│ ${tieneMats ? "✅" : "🔒"} ${salida.emoji} *${salida.nombre}* x${r.cantidad}\n` +
        `│    ↳ ${mats} + ${numero(r.oro)} oro\n` +
        `│    ↳ *${prefix}rpgcraftear ${r.id}*`
      );
    }).join("\n");

    return m.reply(
      `╭─── ❖ 『 🔨 *CRAFTEO* 』 ❖\n` +
        `│ ✦ Convierte materiales en objetos útiles.\n` +
        `├─── ❖ 『 📋 *RECETAS* 』 ❖\n` +
        `${lista}\n` +
        `├─── ❖ 『 🎒 *TUS MATERIALES* 』 ❖\n` +
        `│ ${Object.entries(pj.inventario || {})
          .filter(([, c]) => Number(c) > 0)
          .map(([id, c]) => `${OBJETOS[id]?.emoji || "📦"}${c}`)
          .join(" ") || "mochila vacía"}\n` +
        `╰──────────────────────────❖`
    );
  }

  const receta = RECETAS.find((r) => r.id === pedido);
  if (!receta) return m.reply(`❌ No existe esa receta.\n> Mira la lista con *${prefix}rpgcraftear*.`);

  for (const [id, cantidad] of Object.entries(receta.necesarios)) {
    if ((Number(pj.inventario?.[id]) || 0) < cantidad) {
      return m.reply(
        `❌ Te falta ${OBJETOS[id]?.emoji || ""} *${OBJETOS[id]?.nombre || id}* ` +
          `(tienes ${pj.inventario?.[id] || 0}, necesitas ${cantidad}).`
      );
    }
  }

  if ((Number(pj.oro) || 0) < receta.oro) {
    return m.reply(`❌ Necesitas *${numero(receta.oro)}* oro para fabricarlo.`);
  }

  for (const [id, cantidad] of Object.entries(receta.necesarios)) quitarObjeto(pj, id, cantidad);
  pj.oro -= receta.oro;
  darObjeto(pj, receta.resultado, receta.cantidad);
  guardarRpg();
  await m.react?.("🔨");

  const salida = OBJETOS[receta.resultado] || { nombre: receta.resultado, emoji: "📦" };
  return m.reply(
    `╭─── ❖ 『 🔨 *OBJETO FABRICADO* 』 ❖\n` +
      `│ ${salida.emoji} *${salida.nombre}* x${receta.cantidad}\n` +
      `│ 💰 Costo: ${numero(receta.oro)} oro\n` +
      `╰──────────────────────────❖\n` +
      `_Equípalo con *${prefix}rpgequipar ${receta.resultado}*_`
  );
}

export { pluginConfig as config, handler };
