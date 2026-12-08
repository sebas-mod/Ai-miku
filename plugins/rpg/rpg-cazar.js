/**
 * Cazar en el bosque: cuero, oro y EXP.
 * Uso: .rpgcazar
 */
import {
  agregarExp,
  darObjeto,
  esperaDe,
  guardarRpg,
  marcarUso,
  numero,
  textoEspera,
} from "../../src/lib/rpg/store.js";
import { aleatorio, personajeDe, suerte } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgcazar",
  alias: ["cazarrpg", "rpgcaza"],
  category: "rpg",
  description: "Caza animales del bosque para conseguir cuero y oro",
  usage: ".rpgcazar",
  example: ".rpgcazar",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const ESPERA = 4 * 60 * 1000;
const PRESAS = ["un jabalí", "un ciervo", "un conejo gigante", "un zorro plateado", "un oso joven"];

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta } = personajeDe(m, ctx, 15);
  if (falta) return m.reply(falta);

  const espera = esperaDe(pj, "cazar", ESPERA);
  if (espera) return m.reply(`🏹 Estás descansando de la cacería.\n\n> Vuelve en *${textoEspera(espera)}*.`);

  marcarUso(pj, "cazar");
  const nivel = Math.max(1, Number(pj.nivel) || 1);
  const presa = PRESAS[aleatorio(0, PRESAS.length - 1)];
  const cuero = aleatorio(1, 3);
  const oro = aleatorio(90, 210) + nivel * 18;
  const exp = aleatorio(25, 45) + nivel * 3;

  pj.oro = (Number(pj.oro) || 0) + oro;
  darObjeto(pj, "cuero", cuero);
  if (suerte(0.1)) darObjeto(pj, "gema", 1);
  guardarRpg();
  const subida = agregarExp(pj, exp);

  const html = htmlEscena({
    emoji: "🏹",
    titulo: "Bosque de sakura",
    sub: pj.nombre,
    arte: "bosque",
    texto: `Cazaste ${presa}. Conseguiste cuero y oro.`,
    etiquetas: [
      { texto: `+${numero(oro)} oro`, tipo: "ok" },
      { texto: `+${numero(exp)} EXP` },
      { texto: `🟫 ${cuero}` },
    ],
    datos: [["Oro", numero(pj.oro)], ["Nivel", String(pj.nivel)]],
  });

  const enviado = await enviarHtml(sock, m, html, "Cacería RPG");
  if (!enviado) await m.reply(`🏹 Cazaste ${presa}: +${numero(oro)} oro, +${numero(exp)} EXP, 🟫 x${cuero}`);
  if (subida.subio) await m.reply(`🎊 *¡Subiste a nivel ${subida.nivel}!*`);
}

export { pluginConfig as config, handler };
