/**
 * Intentar robar oro a otro jugador.
 * Uso: .rpgrobar @usuario
 */
import {
  ataqueTotal,
  carcelRestante,
  defensaTotal,
  encarcelar,
  esperaDe,
  guardarRpg,
  getPersonaje,
  marcarUso,
  numero,
  textoEspera,
} from "../../src/lib/rpg/store.js";
import { aleatorio, personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgrobar",
  alias: ["robarrpg", "rpgrrobo", "rpghurtar"],
  category: "rpg",
  description: "Intenta robarle oro a otro jugador (puede salir mal)",
  usage: ".rpgrobar <@usuario>",
  example: ".rpgrobar @5491100000002",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 4,
  energi: 0,
  isEnabled: true,
};

const ESPERA = 5 * 60 * 1000;

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const preso = carcelRestante(pj);
  if (preso) {
    return m.reply(`⛓️ Sigues en la cárcel por robar.\n\n> Sal en *${textoEspera(preso)}* o paga la fianza con *${prefix}rpgcarcel fianza*.`);
  }

  const espera = esperaDe(pj, "robar", ESPERA);
  if (espera) {
    return m.reply(`🚔 La policía te está vigilando.\n\n> Vuelve a intentarlo en *${textoEspera(espera)}*.`);
  }

  const victimaJid = m.mentionedJid?.[0] || m.quoted?.sender;
  if (!victimaJid) {
    return m.reply(`❌ Menciona a quién quieres robar.\n> Ejemplo: *${prefix}rpgrobar @usuario*`);
  }

  const victima = getPersonaje(victimaJid);
  if (!victima) return m.reply("❌ Esa persona no tiene personaje RPG.");
  if (victima.jid === pj.jid) return m.reply("❌ No puedes robarte a ti mismo.");

  marcarUso(pj, "robar");

  const ataque = ataqueTotal(pj);
  const defensa = defensaTotal(victima);
  let probabilidad = 0.5 + (ataque - defensa) / 200;
  probabilidad = Math.max(0.2, Math.min(0.8, probabilidad));
  const exito = Math.random() < probabilidad;

  if (exito) {
    const maximo = Math.min(Number(victima.oro) || 0, 200 + Math.max(1, pj.nivel) * 40);
    const robado = Math.min(maximo, aleatorio(60, 350));
    if (robado <= 0) {
      return m.reply("😅 Esa persona no tiene oro en la cartera. No vale la pena robarle.");
    }
    pj.oro = (Number(pj.oro) || 0) + robado;
    victima.oro = Math.max(0, (Number(victima.oro) || 0) - robado);
    pj.robo = (Number(pj.robo) || 0) + 1;
    guardarRpg();

    const html = htmlEscena({
      emoji: "🥷",
      titulo: "Robo exitoso",
      sub: `${pj.nombre} ➜ ${victima.nombre}`,
      arte: "monedas",
      texto: `Le robaste la cartera a <b>${victima.nombre}</b>.`,
      etiquetas: [{ texto: `+${numero(robado)} oro`, tipo: "ok" }],
      datos: [["Tu oro", numero(pj.oro)], ["Su oro", numero(victima.oro)]],
    });
    return enviarHtml(sock, m, html, "Robo RPG");
  }

  const multa = Math.min(Number(pj.oro) || 0, aleatorio(80, 220));
  const dano = aleatorio(10, 25);
  pj.oro = Math.max(0, (Number(pj.oro) || 0) - multa);
  pj.hp = Math.max(1, (Number(pj.hp) || 1) - dano);
  encarcelar(pj, 5);
  guardarRpg();

  const html = htmlEscena({
    emoji: "👮",
    titulo: "Te atraparon",
    sub: pj.nombre,
    arte: "peligro",
    texto: `<b>${victima.nombre}</b> te descubrió y llamó a la policía.`,
    etiquetas: [
      { texto: `-${numero(multa)} oro`, tipo: "bad" },
      { texto: `-${numero(dano)} vida`, tipo: "bad" },
      { texto: "⛓️ 5 min de cárcel", tipo: "bad" },
    ],
    datos: [["Tu oro", numero(pj.oro)], ["Vida", `${pj.hp} / ${pj.hpMax}`]],
  });
  return enviarHtml(sock, m, html, "Robo RPG");
}

export { pluginConfig as config, handler };
