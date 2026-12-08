/**
 * Torneo PvP entre jugadores.
 * Uso: .rpgtorneo [entrar|pelear]
 */
import {
  COSTO_TORNEO,
  guardarRpg,
  getPersonaje,
  inscribirTorneo,
  numero,
  torneo,
} from "../../src/lib/rpg/store.js";
import { aleatorio, personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgtorneo",
  alias: ["torneo", "torneopvp", "rpgtournament"],
  category: "rpg",
  description: "Inscríbete en el torneo PvP y pelea por el pozo de oro",
  usage: ".rpgtorneo [entrar|pelear]",
  example: ".rpgtorneo entrar",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 4,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const accion = (m.args?.[0] || "").toLowerCase();
  const t = torneo();
  const inscrito = t.inscritos.find((i) => i.jid === pj.jid);

  if (accion === "entrar" || accion === "inscribirse") {
    try {
      inscribirTorneo(pj);
      return m.reply(
        `🏟️ ¡Estás dentro del torneo!\n\n│ 🎟️ Inscritos: ${t.inscritos.length}\n│ 💰 Pozo: ${numero(t.premio)} oro\n\n> Cualquiera puede iniciar con *${prefix}rpgtorneo pelear*.`
      );
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  if (accion === "pelear" || accion === "iniciar") {
    if (t.inscritos.length < 2) {
      return m.reply(`🏟️ Faltan jugadores.\n> Hay ${t.inscritos.length} inscrito(s); mínimo 2.`);
    }

    const participantes = t.inscritos.map((i) => ({ ...i, poder: (Number(i.nivel) || 1) * 10 + aleatorio(0, 60) }));
    participantes.sort((a, b) => b.poder - a.poder);
    const ganador = participantes[0];
    const premio = Math.floor(t.premio * 0.9);
    const quien = getPersonaje(ganador.jid);
    if (quien) {
      quien.oro = (Number(quien.oro) || 0) + premio;
      guardarRpg();
    }

    t.inscritos = [];
    t.premio = 0;
    t.abierto = true;
    guardarRpg();

    const html = htmlEscena({
      emoji: "🏟️",
      titulo: "Torneo PvP",
      sub: `${participantes.length} participantes`,
      arte: "monedas",
      texto: `El campeón es <b>${ganador.nombre}</b>.`,
      etiquetas: [{ texto: `+${numero(premio)} oro`, tipo: "ok" }, { texto: "Campeón 🏆" }],
      datos: [["Ganador", ganador.nombre], ["Pozo", numero(t.premio)]],
    });

    const enviado = await enviarHtml(sock, m, html, "Torneo RPG");
    if (!enviado) await m.reply(`🏆 El campeón del torneo es ${ganador.nombre} (+${numero(premio)} oro).`);
    return;
  }

  return m.reply(
    `╭─── ❖ 『 🏟️ *TORNEO PVP* 』 ❖\n` +
      `│ 🎟️ Inscritos: ${t.inscritos.length}\n` +
      `│ 💰 Pozo: ${numero(t.premio)} oro\n` +
      `│ 🎫 Entrada: ${numero(COSTO_TORNEO)} oro\n` +
      `│ ${inscrito ? "✅ Ya estás inscrito" : "❌ No estás inscrito"}\n` +
      `├─── ❖ 『 🎮 *COMANDOS* 』 ❖\n` +
      `│ ◦ *${prefix}rpgtorneo entrar*\n` +
      `│ ◦ *${prefix}rpgtorneo pelear* — resuelve el torneo\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
