/**
 * Crimen: acción arriesgada con escena HTML animada.
 * Uso: .rpgcrimen
 */
import {
  CLASES,
  CRIMEN_ESPERA,
  agregarExp,
  esperaRestante,
  estadoRpg,
  getPersonaje,
  numero,
} from "../../src/lib/rpg/store.js";
import { enviarHtml, htmlAtraco } from "../../src/lib/rpg/ui.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";
import { carcelRestante, encarcelar, textoEspera } from "../../src/lib/rpg/store.js";

const pluginConfig = {
  name: "rpgcrimen",
  alias: ["crimenrpg", "asaltarrpg", "robarrpg"],
  category: "rpg",
  description: "Comete un crimen: puedes ganar mucho oro o perderlo",
  usage: ".rpgcrimen",
  example: ".rpgcrimen",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const EXITOS = [
  "Robaste una joyería sin dejar rastro.",
  "Asaltaste el camión de caudales y escapaste.",
  "Hackeaste la caja fuerte del casino.",
  "Vendiste mercancía ilegal en el puerto.",
];

const FALLOS = [
  "La policía te atrapó y tuviste que pagar una multa.",
  "Un guardia te vio y te dio una paliza.",
  "Tu plan falló y perdiste parte de tu oro.",
  "Escapaste, pero te costó caro.",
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

  const { pj, falta: sinPj } = personajeDe(m, ctx, 15);
  if (sinPj) return m.reply(sinPj);

  const preso = carcelRestante(pj);
  if (preso) {
    return m.reply(`⛓️ Estás en la cárcel por tus delitos.\n\n> Sal en *${textoEspera(preso)}* o paga con *${prefix}rpgcarcel fianza*.`);
  }

  const espera = esperaRestante(pj.ultimoCrimen, CRIMEN_ESPERA);
  if (espera) {
    return m.reply(`🚨 La policía sigue buscándote.\n\n> Espera *${espera}* antes de otro crimen.`);
  }

  const nivel = Math.max(1, Number(pj.nivel) || 1);
  const clase = CLASES[pj.clase] || { nombre: "Aventurero" };

  let probabilidad = 0.55;
  if (pj.clase === "arquero") probabilidad += 0.06;
  if (pj.clase === "mago") probabilidad += 0.04;
  if (pj.clase === "sanador") probabilidad += 0.02;
  if (pj.clase === "guerrero") probabilidad += 0.01;
  probabilidad = Math.min(0.85, probabilidad);

  const exito = Math.random() < probabilidad;
  pj.crimenes = (Number(pj.crimenes) || 0) + 1;
  pj.ultimoCrimen = Date.now();

  let cambio = 0;
  let exp = 0;
  let texto = "";
  let subida = { subio: false };

  if (exito) {
    cambio = aleatorio(350, 650) + nivel * 45;
    pj.oro = (Number(pj.oro) || 0) + cambio;
    exp = aleatorio(35, 70) + nivel * 6;
    pj.exitos = (Number(pj.exitos) || 0) + 1;
    texto = `${EXITOS[aleatorio(0, EXITOS.length - 1)]} (${clase.nombre})`;
    subida = agregarExp(pj, exp);
  } else {
    cambio = Math.min(Number(pj.oro) || 0, aleatorio(120, 320) + nivel * 20);
    pj.oro = Math.max(0, (Number(pj.oro) || 0) - cambio);
    const dano = aleatorio(15, 30);
    pj.hp = Math.max(1, (Number(pj.hp) || 1) - dano);
    pj.fallos = (Number(pj.fallos) || 0) + 1;
    encarcelar(pj, 5);
    texto = `${FALLOS[aleatorio(0, FALLOS.length - 1)]} (-${dano} de vida)`;
  }

  const enviado = await enviarHtml(
    sock,
    m,
    htmlAtraco(pj, { exito, cambio, exp, texto, carcel: !exito }),
    "Crimen RPG"
  );

  if (!enviado) {
    await m.reply(
      `${exito ? "🕶️" : "👮"} ${texto}\n` +
        `💰 ${exito ? "+" : "-"}${numero(Math.abs(cambio))} oro` +
        (exito ? ` | ✨ +${numero(exp)} EXP` : "") +
        `\n❤️ Vida: ${pj.hp}/${pj.hpMax}`
    );
  }

  if (subida.subio) {
    await m.reply(
      `🎊 *¡SUBISTE DE NIVEL!*\n\n> Ahora eres nivel *${subida.nivel}* y tus stats se restauraron.`
    );
  }
}

export { pluginConfig as config, handler };
