/**
 * Estadísticas de combate del personaje.
 * Uso: .rpgstats
 */
import {
  CLASES,
  OBJETOS,
  ataqueTotal,
  datosNivel,
  defensaTotal,
  numero,
} from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgstats",
  alias: ["statsrpg", "rpgestadisticas", "rpgatributos"],
  category: "rpg",
  description: "Muestra ataque, defensa, equipo y estadísticas de tu personaje RPG",
  usage: ".rpgstats",
  example: ".rpgstats",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const clase = CLASES[pj.clase] || { nombre: pj.clase, emoji: "🎮" };
  const n = datosNivel(pj);
  const arma = pj.arma && OBJETOS[pj.arma] ? OBJETOS[pj.arma] : null;
  const armadura = pj.armadura && OBJETOS[pj.armadura] ? OBJETOS[pj.armadura] : null;

  const html = htmlEscena({
    emoji: "📊",
    titulo: "Atributos",
    sub: `${pj.nombre} • ${clase.emoji} ${clase.nombre}`,
    arte: "estrellas",
    texto:
      `Nivel <b>${n.nivel}</b> • ${n.expEnNivel}/${n.expRequerida} EXP (${n.pct}%)<br>` +
      `Arma: <b>${arma ? `${arma.emoji} ${arma.nombre}` : "ninguna"}</b><br>` +
      `Armadura: <b>${armadura ? `${armadura.emoji} ${armadura.nombre}` : "ninguna"}</b>`,
    etiquetas: [
      { texto: `⚔️ Ataque ${numero(ataqueTotal(pj))}`, tipo: "ok" },
      { texto: `🛡️ Defensa ${numero(defensaTotal(pj))}` },
    ],
    datos: [
      ["❤️ Vida", `${pj.hp} / ${pj.hpMax}`],
      ["💙 Maná", `${pj.mana} / ${pj.manaMax}`],
      ["🛠️ Trabajos", numero(pj.trabajos)],
      ["🕶️ Crímenes", numero(pj.crimenes)],
      ["⚔️ Duelos", numero(pj.duelos)],
      ["🥷 Robos", numero(pj.robo)],
    ],
  });

  const enviado = await enviarHtml(sock, m, html, "Stats RPG");
  if (!enviado) {
    return m.reply(
      `📊 *${pj.nombre}*\n⚔️ Ataque: ${ataqueTotal(pj)}\n🛡️ Defensa: ${defensaTotal(pj)}\n` +
        `❤️ ${pj.hp}/${pj.hpMax} • 💙 ${pj.mana}/${pj.manaMax}\n` +
        `> Equipa objetos con *${prefix}rpgequipar*`
    );
  }
}

export { pluginConfig as config, handler };
