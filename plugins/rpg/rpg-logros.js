/**
 * Logros del personaje RPG.
 * Uso: .rpglogros
 */
import { LOGROS, numero, revisarLogros } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpglogros",
  alias: ["logrosrpg", "mislogros", "rpgachievements"],
  category: "rpg",
  description: "Muestra los logros que conseguiste y los que faltan",
  usage: ".rpglogros",
  example: ".rpglogros",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const { pj, falta } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const nuevos = revisarLogros(pj);
  const filas = LOGROS.map((l) => {
    const hecho = Boolean(pj.logros?.[l.id]);
    return `│ ${hecho ? "✅" : "🔒"} ${l.emoji} *${l.nombre}* — ${l.descripcion}\n│    ↳ premio: ${numero(l.premio)} oro`;
  }).join("\n");

  const hechos = LOGROS.filter((l) => pj.logros?.[l.id]).length;

  let texto =
    `╭─── ❖ 『 🏅 *LOGROS RPG* 』 ❖\n` +
    `│ ${pj.nombre} • ${hechos}/${LOGROS.length} completados\n` +
    `├─── ❖ 『 📋 *LISTA* 』 ❖\n` +
    `${filas}\n` +
    `╰──────────────────────────❖\n` +
    `_Los premios se entregan automáticamente_`;

  if (nuevos.length) {
    texto +=
      `\n\n🎁 *¡LOGRO NUEVO!*\n` +
      nuevos.map((l) => `│ ${l.emoji} ${l.nombre} — +${numero(l.premio)} oro`).join("\n");
  }

  return m.reply(texto);
}

export { pluginConfig as config, handler };
