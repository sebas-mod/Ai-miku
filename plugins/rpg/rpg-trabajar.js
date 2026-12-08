/**
 * Trabajar para ganar oro y EXP (escena HTML animada).
 * Uso: .rpgtrabajar
 */
import {
  TRABAJO_ESPERA,
  agregarExp,
  esperaRestante,
  estadoRpg,
  getPersonaje,
  numero,
} from "../../src/lib/rpg/store.js";
import { enviarHtml, htmlTrabajo } from "../../src/lib/rpg/ui.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgtrabajar",
  alias: ["trabajarrpg", "workrpg", "rpgwork"],
  category: "rpg",
  description: "Trabaja para ganar oro y experiencia en el RPG",
  usage: ".rpgtrabajar",
  example: ".rpgtrabajar",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const TRABAJOS = [
  "repartidor de ramen",
  "mesero del café de Miku",
  "minero en las cuevas de cristal",
  "entrenador de mascotas",
  "recolector de flores de sakura",
  "técnico de luces del escenario",
  "cocinero de takoyaki",
  "guardia del templo",
  "pescador del puerto",
  "herrero del pueblo",
];

const aleatorio = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const prefix = ctx.prefix || m.prefix || ".";

  if (!estadoRpg(m.chat)) {
    return m.reply(
      `⛔ El RPG está desactivado en este chat.\n> Un administrador debe activarlo con *${prefix}rpgon*.`
    );
  }

  const { pj, falta: sinPj } = personajeDe(m, ctx, 10);
  if (sinPj) return m.reply(sinPj);
  if (!pj) {
    return m.reply(
      `⚠️ Primero crea tu personaje.\n> Escribe *${prefix}rpgregistro Nombre Clase*`
    );
  }

  const espera = esperaRestante(pj.ultimoTrabajo, TRABAJO_ESPERA);
  if (espera) {
    return m.reply(`🕕 Estás cansado.\n\n> Vuelve a trabajar en *${espera}*.`);
  }

  const nivel = Math.max(1, Number(pj.nivel) || 1);
  const oficio = TRABAJOS[aleatorio(0, TRABAJOS.length - 1)];
  const ganancia = aleatorio(120, 220) + nivel * 35;
  const exp = aleatorio(20, 40) + nivel * 5;

  pj.oro = (Number(pj.oro) || 0) + ganancia;
  pj.trabajos = (Number(pj.trabajos) || 0) + 1;
  pj.ultimoTrabajo = Date.now();
  const subida = agregarExp(pj, exp);

  const enviado = await enviarHtml(sock, m, htmlTrabajo(pj, oficio, ganancia, exp), "Trabajo RPG");

  if (!enviado) {
    await m.reply(
      `🛠️ Trabajaste como *${oficio}*.\n` +
        `💰 +${numero(ganancia)} oro | ✨ +${numero(exp)} EXP\n` +
        `⭐ Nivel: ${pj.nivel}`
    );
  }

  if (subida.subio) {
    await m.reply(
      `🎊 *¡SUBISTE DE NIVEL!*\n\n` +
        `│ ⭐ Nivel ${subida.nivelAnterior} ➜ *${subida.nivel}*\n` +
        `│ ❤️ Vida máxima: ${pj.hpMax}\n` +
        `│ 💙 Maná máximo: ${pj.manaMax}\n\n` +
        `> ¡Tu personaje se curó por completo!`
    );
  }
}

export { pluginConfig as config, handler };
