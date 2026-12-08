/**
 * Energía del personaje RPG.
 * Uso: .rpgenergia
 */
import { ENERGIA_REGEN_MS, energiaActual, textoEspera } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgenergia",
  alias: ["energia", "rpgener"],
  category: "rpg",
  description: "Muestra tu energía RPG y cuándo se recupera",
  usage: ".rpgenergia",
  example: ".rpgenergia",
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

  const actual = energiaActual(pj);
  const lleno = actual >= pj.energiaMax;
  const siguiente = Date.now() + ENERGIA_REGEN_MS;
  const relleno = "▰".repeat(Math.round((actual / pj.energiaMax) * 12)).padEnd(12, "▱");

  return m.reply(
    `╭─── ❖ 『 🔋 *ENERGÍA RPG* 』 ❖\n` +
      `│ ⚡ ${actual}/${pj.energiaMax}\n` +
      `│ ${relleno}\n` +
      `│ ✦ ${lleno ? "Estás al máximo, ¡a jugar!" : `Siguiente punto en ${textoEspera(Math.max(0, siguiente - Date.now()))}`}\n` +
      `├─── ❖ 『 📉 *QUÉ GASTA* 』 ❖\n` +
      `│ ◦ Trabajar 10 • Pescar 10 • Explorar 10\n` +
      `│ ◦ Minar 15 • Cazar 15 • Crimen 15\n` +
      `│ ◦ Mazmorra 25 • Misión 10\n` +
      `╰──────────────────────────❖\n` +
      `_Se recupera 1 punto cada 90 segundos_`
  );
}

export { pluginConfig as config, handler };
