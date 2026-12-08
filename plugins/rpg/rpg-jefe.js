/**
 * Jefe mundial: todos los jugadores le pegan.
 * Uso: .rpgjefe [atacar]
 */
import {
  atacarJefe,
  ataqueTotal,
  guardarRpg,
  jefeActual,
  numero,
  textoEspera,
} from "../../src/lib/rpg/store.js";
import { aleatorio, personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgjefe",
  alias: ["jefe", "jefemundial", "rpgboss"],
  category: "rpg",
  description: "Ataca al jefe mundial junto a todos los jugadores",
  usage: ".rpgjefe [atacar]",
  example: ".rpgjefe atacar",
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
  const jefe = jefeActual();
  const pct = Math.max(0, Math.round((jefe.hp / jefe.hpMax) * 100));

  if (accion !== "atacar" && accion !== "pelear") {
    return m.reply(
      `╭─── ❖ 『 ${jefe.emoji} *${jefe.nombre.toUpperCase()}* 』 ❖\n` +
        `│ ❤️ Vida: ${numero(jefe.hp)}/${numero(jefe.hpMax)} (${pct}%)\n` +
        `│ 👥 Participantes: ${Object.keys(jefe.participantes || {}).length}\n` +
        `│ ⏳ Termina en: ${textoEspera(Math.max(0, jefe.hasta - Date.now()))}\n` +
        `├─── ❖ 『 ⚔️ *ATACAR* 』 ❖\n` +
        `│ ◦ *${prefix}rpgjefe atacar* — golpear al jefe\n` +
        `│ ◦ El que más daño hace se lleva *${numero(jefe.premio)} oro* y 3 gemas\n` +
        `╰──────────────────────────❖`
    );
  }

  const dano = ataqueTotal(pj) + aleatorio(5, 25) + (pj.mascota ? 8 : 0);
  const resultado = atacarJefe(pj, dano);
  guardarRpg();

  let etiquetas = [{ texto: `-${numero(dano)} vida al jefe`, tipo: "ok" }];
  let texto = `Golpeaste a <b>${jefe.nombre}</b>.`;

  if (resultado.premio) {
    const gano = resultado.premio.ganador === pj.jid;
    texto = gano
      ? `¡Diste el golpe final a <b>${jefe.nombre}</b>!`
      : `<b>${jefe.nombre}</b> cayó. Otro jugador se llevó el mayor premio.`;
    etiquetas.push({ texto: gano ? "¡MVP del jefe!" : "Participaste", tipo: gano ? "ok" : "" });
  }

  const html = htmlEscena({
    emoji: jefe.emoji,
    titulo: "Jefe mundial",
    sub: `${jefe.nombre} • ${pct}% de vida`,
    arte: "peligro",
    texto,
    etiquetas,
    datos: [["Vida del jefe", `${numero(Math.max(0, resultado.jefe.hp))}/${numero(jefe.hpMax)}`], ["Tu golpe", numero(dano)]],
  });

  const enviado = await enviarHtml(sock, m, html, "Jefe mundial");
  if (!enviado) await m.reply(`⚔️ Le hiciste ${numero(dano)} de daño a ${jefe.nombre}.`);
}

export { pluginConfig as config, handler };
