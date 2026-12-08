/**
 * Blackjack (21) contra la casa.
 * Uso: .rpgblackjack <oro> | pedir | plantarse
 */
import { guardarRpg, numero } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgblackjack",
  alias: ["blackjack", "21", "rpgbj"],
  category: "rpg",
  description: "Juega al blackjack apostando oro",
  usage: ".rpgblackjack <oro>",
  example: ".rpgblackjack 200",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const partidas = new Map();
const DURACION = 5 * 60 * 1000;

const carta = () => Math.floor(Math.random() * 10) + 2;
const total = (mano) => mano.reduce((a, b) => a + b, 0);

function mesa(jugador, banca, apuesta, estado) {
  return (
    `╭─── ❖ 『 🃏 *BLACKJACK* 』 ❖\n` +
    `│ 🧑 Tú: ${jugador.join(" + ")} = *${total(jugador)}*\n` +
    `│ 🏦 Banca: ${banca.join(" + ")} = *${total(banca)}*\n` +
    `│ 💰 Apuesta: ${numero(apuesta)} oro\n` +
    `│ ${estado}\n` +
    `├─── ❖ 『 🎮 *JUGADAS* 』 ❖\n` +
    `│ ◦ *${"."}rpgblackjack pedir*\n` +
    `│ ◦ *${"."}rpgblackjack plantarse*\n` +
    `╰──────────────────────────❖`
  );
}

async function handler(m, ctx) {
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const accion = (m.args?.[0] || "").toString().toLowerCase();
  const previa = partidas.get(pj.jid);
  if (previa && Date.now() - previa.inicio > DURACION) partidas.delete(pj.jid);
  const juego = partidas.get(pj.jid);

  if (accion === "pedir" || accion === "carta") {
    if (!juego) return m.reply(`🃏 No tienes una partida abierta.\n> Empieza con *${prefix}rpgblackjack 200*`);
    juego.jugador.push(carta());
    if (total(juego.jugador) > 21) {
      partidas.delete(pj.jid);
      guardarRpg();
      return m.reply(
        mesa(juego.jugador, juego.banca, juego.apuesta, "💥 Te pasaste de 21. Pierdes la apuesta.")
      );
    }
    return m.reply(mesa(juego.jugador, juego.banca, juego.apuesta, "🃏 Pide otra carta o plántate."));
  }

  if (accion === "plantarse" || accion === "quedarse") {
    if (!juego) return m.reply(`🃏 No tienes una partida abierta.\n> Empieza con *${prefix}rpgblackjack 200*`);
    while (total(juego.banca) < 17) juego.banca.push(carta());

    const yo = total(juego.jugador);
    const banca = total(juego.banca);
    let estado = "";
    let premio = 0;

    if (banca > 21 || yo > banca) {
      premio = juego.apuesta * 2;
      estado = `🏆 Ganaste ${numero(juego.apuesta)} oro.`;
    } else if (yo === banca) {
      premio = juego.apuesta;
      estado = "🤝 Empate: te devuelven la apuesta.";
    } else {
      estado = `💀 La banca gana. Pierdes ${numero(juego.apuesta)} oro.`;
    }

    pj.oro = (Number(pj.oro) || 0) + premio;
    guardarRpg();
    partidas.delete(pj.jid);

    return m.reply(mesa(juego.jugador, juego.banca, juego.apuesta, estado) + `\n> Cartera: ${numero(pj.oro)} oro`);
  }

  const apuesta = Math.floor(Number(String(accion).replace(/[^\d]/g, "")));
  if (!apuesta || apuesta <= 0) {
    return m.reply(
      `╭─── ❖ 『 🃏 *BLACKJACK* 』 ❖\n` +
        `│ ✦ Apuesta oro y acércate a 21 sin pasarte.\n` +
        `│ ◦ *${prefix}rpgblackjack 200* — empezar\n` +
        `│ ◦ *${prefix}rpgblackjack pedir* — otra carta\n` +
        `│ ◦ *${prefix}rpgblackjack plantarse* — quedarte\n` +
        `╰──────────────────────────❖`
    );
  }

  if (juego) {
    return m.reply(`🃏 Ya tienes una partida abierta.\n> Termínala con *${prefix}rpgblackjack pedir* o *${prefix}rpgblackjack plantarse*.`);
  }

  if (apuesta > (Number(pj.oro) || 0)) {
    return m.reply(`❌ No tienes *${numero(apuesta)}* oro.\n> En tu cartera: *${numero(pj.oro)}*`);
  }

  pj.oro -= apuesta;
  guardarRpg();

  const jugador = [carta(), carta()];
  const banca = [carta(), carta()];
  partidas.set(pj.jid, { jugador, banca, apuesta, inicio: Date.now() });

  if (total(jugador) === 21) {
    pj.oro += apuesta * 2;
    guardarRpg();
    partidas.delete(pj.jid);
    return m.reply(mesa(jugador, banca, apuesta, `🎉 ¡21 natural! Ganas ${numero(apuesta * 2)} oro.`));
  }

  return m.reply(mesa(jugador, banca, apuesta, "🃏 Pide otra carta o plántate."));
}

export { pluginConfig as config, handler };
