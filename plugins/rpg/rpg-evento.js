/**
 * Evento de temporada: regalo diario.
 * Uso: .rpgevento [reclamar]
 */
import { eventoActual, numero, reclamarEvento, textoEspera } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgevento",
  alias: ["evento", "eventorpg", "rpgfestival"],
  category: "rpg",
  description: "Muestra el evento de temporada y reclama tu regalo diario",
  usage: ".rpgevento [reclamar]",
  example: ".rpgevento reclamar",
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

  const evento = eventoActual();
  const accion = (m.args?.[0] || "").toLowerCase();

  if (accion === "reclamar" || accion === "regalo") {
    const resultado = reclamarEvento(pj);
    if (resultado.falta) {
      return m.reply(`🎁 Ya reclamaste el regalo de hoy.\n\n> Vuelve en *${textoEspera(resultado.falta)}*.`);
    }

    const html = htmlEscena({
      emoji: evento.emoji,
      titulo: evento.nombre,
      sub: pj.nombre,
      arte: "monedas",
      texto: "¡Disfruta el regalo del evento!",
      etiquetas: [
        { texto: `+${numero(resultado.oro)} oro`, tipo: "ok" },
        { texto: `${resultado.regalo} x1` },
      ],
      datos: [["Oro", numero(pj.oro)], ["Regalo", resultado.regalo]],
    });

    const enviado = await enviarHtml(sock, m, html, "Evento RPG");
    if (!enviado) {
      await m.reply(`🎁 +${numero(resultado.oro)} oro y ${resultado.regalo} x1.`);
    }
    return;
  }

  return m.reply(
    `╭─── ❖ 『 ${evento.emoji} *${evento.nombre.toUpperCase()}* 』 ❖\n` +
      `│ ✦ Evento activo en el mundo RPG.\n` +
      `│ 🎁 Regalo: oro + objetos exclusivos\n` +
      `├─── ❖ 『 🎮 *COMANDOS* 』 ❖\n` +
      `│ ◦ *${prefix}rpgevento reclamar* — regalo cada 24 h\n` +
      `╰──────────────────────────❖\n` +
      `_Los eventos cambian según la temporada del año_`
  );
}

export { pluginConfig as config, handler };
