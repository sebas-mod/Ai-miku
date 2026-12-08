/**
 * Ranking de jugadores RPG.
 * Uso: .rpgtop
 */
import { CLASES, datosNivel, numero, rankingRpg } from "../../src/lib/rpg/store.js";

const pluginConfig = {
  name: "rpgtop",
  alias: ["rankingrpg", "toprpg", "rpgtop10"],
  category: "rpg",
  description: "Muestra el ranking de los jugadores RPG con más oro",
  usage: ".rpgtop",
  example: ".rpgtop",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 4,
  energi: 0,
  isEnabled: true,
};

const MEDALLAS = ["🥇", "🥈", "🥉"];

async function handler(m) {
  const top = rankingRpg(10);

  if (!top.length) {
    return m.reply("📊 Todavía no hay jugadores RPG.\n> Sé el primero con *.rpgregistro Nombre Clase*");
  }

  const lineas = top
    .map((pj, i) => {
      const clase = CLASES[pj.clase] || { emoji: "🎮" };
      const n = datosNivel(pj);
      const total = (Number(pj.oro) || 0) + (Number(pj.banco) || 0);
      return `│ ${MEDALLAS[i] || `${i + 1}.`} ${clase.emoji} *${pj.nombre}* — ${numero(total)} oro (Nv.${n.nivel})`;
    })
    .join("\n");

  return m.reply(
    `╭─── ❖ 『 🏆 *RANKING RPG* 』 ❖\n` +
      `│ ✦ Los más ricos del mundo RPG.\n` +
      `├─── ❖ 『 💰 *TOP ${top.length}* 』 ❖\n` +
      `${lineas}\n` +
      `╰──────────────────────────❖\n` +
      `_✦ Sigue trabajando para entrar al top ✦_`
  );
}

export { pluginConfig as config, handler };
