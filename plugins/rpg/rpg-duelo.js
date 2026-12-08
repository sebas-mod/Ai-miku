/**
 * Duelo con apuesta entre dos jugadores.
 * Uso: .rpgduelo @usuario <oro>
 */
import {
  ataqueTotal,
  defensaTotal,
  guardarRpg,
  getPersonaje,
  numero,
} from "../../src/lib/rpg/store.js";
import { aleatorio, personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgduelo",
  alias: ["duelorrpg", "rpgrival"],
  category: "rpg",
  description: "Reta a otro jugador a un duelo con apuesta de oro",
  usage: ".rpgduelo <@usuario> <oro>",
  example: ".rpgduelo @5491100000002 100",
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

  const rivalJid = m.mentionedJid?.[0] || m.quoted?.sender;
  if (!rivalJid) {
    return m.reply(`❌ Menciona a tu rival.\n> Ejemplo: *${prefix}rpgduelo @usuario 100*`);
  }

  const rival = getPersonaje(rivalJid);
  if (!rival) return m.reply("❌ Esa persona no tiene personaje RPG.");
  if (rival.jid === pj.jid) return m.reply("❌ No puedes retarte a ti mismo.");

  const args = (m.args || []).map((a) => String(a).trim());
  const monto = Math.floor(Number(String(args.filter((a) => /\d/.test(a)).pop() || "").replace(/[^\d]/g, "")));

  if (!monto || monto <= 0) {
    return m.reply(`❌ Indica la apuesta.\n> Ejemplo: *${prefix}rpgduelo @usuario 100*`);
  }

  if (monto > (Number(pj.oro) || 0)) return m.reply(`❌ No tienes *${numero(monto)}* oro en la cartera.`);
  if (monto > (Number(rival.oro) || 0)) return m.reply(`❌ Tu rival no tiene *${numero(monto)}* oro.`);

  const poderMio = ataqueTotal(pj) + defensaTotal(pj) * 0.5 + aleatorio(0, 30);
  const poderRival = ataqueTotal(rival) + defensaTotal(rival) * 0.5 + aleatorio(0, 30);
  const gano = poderMio >= poderRival;

  pj.duelos = (Number(pj.duelos) || 0) + 1;
  rival.duelos = (Number(rival.duelos) || 0) + 1;

  if (gano) {
    pj.oro = (Number(pj.oro) || 0) + monto;
    rival.oro = Math.max(0, (Number(rival.oro) || 0) - monto);
    rival.hp = Math.max(1, (Number(rival.hp) || 1) - aleatorio(5, 15));
  } else {
    pj.oro = Math.max(0, (Number(pj.oro) || 0) - monto);
    rival.oro = (Number(rival.oro) || 0) + monto;
    pj.hp = Math.max(1, (Number(pj.hp) || 1) - aleatorio(5, 15));
  }
  guardarRpg();

  const html = htmlEscena({
    emoji: gano ? "🏆" : "💀",
    titulo: "Duelo",
    sub: `${pj.nombre} vs ${rival.nombre}`,
    arte: gano ? "monedas" : "peligro",
    texto: gano
      ? `Ganaste el duelo contra <b>${rival.nombre}</b>.`
      : `Perdiste el duelo contra <b>${rival.nombre}</b>.`,
    etiquetas: [
      { texto: `${gano ? "+" : "-"}${numero(monto)} oro`, tipo: gano ? "ok" : "bad" },
      { texto: `Poder ${Math.round(poderMio)} vs ${Math.round(poderRival)}` },
    ],
    datos: [["Tu oro", numero(pj.oro)], ["Tu vida", `${pj.hp} / ${pj.hpMax}`]],
  });

  const enviado = await enviarHtml(sock, m, html, "Duelo RPG");
  if (!enviado) {
    await m.reply(`${gano ? "🏆 Ganaste" : "💀 Perdiste"} el duelo contra ${rival.nombre}.`);
  }
}

export { pluginConfig as config, handler };
