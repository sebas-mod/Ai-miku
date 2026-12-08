/**
 * Minar en las cuevas: piedras, hierro, gemas y oro.
 * Uso: .rpgminar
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
  name: "rpgminar",
  alias: ["minarrpg", "rpgmina"],
  category: "rpg",
  description: "Mina en las cuevas para conseguir minerales y oro",
  usage: ".rpgminar",
  example: ".rpgminar",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const ESPERA = 3 * 60 * 1000;

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const espera = esperaDe(pj, "minar", ESPERA);
  if (espera) return m.reply(`⛏️ Estás agotado de picar piedra.\n\n> Vuelve en *${textoEspera(espera)}*.`);

  marcarUso(pj, "minar");
  const nivel = Math.max(1, Number(pj.nivel) || 1);
  const oro = aleatorio(60, 160) + nivel * 12;
  const exp = aleatorio(15, 30);
  const piedras = aleatorio(1, 3);
  const hierro = suerte(0.55) ? aleatorio(1, 2) : 0;
  const gema = suerte(0.08) ? 1 : 0;

  pj.oro = (Number(pj.oro) || 0) + oro;
  darObjeto(pj, "piedra", piedras);
  if (hierro) darObjeto(pj, "hierro", hierro);
  if (gema) darObjeto(pj, "gema", gema);

  let extra = "";
  if (suerte(0.12)) {
    const dano = aleatorio(8, 18);
    pj.hp = Math.max(1, (Number(pj.hp) || 1) - dano);
    extra = `Un derrumbe te lastimó (-${dano} de vida).`;
  }
  guardarRpg();
  const subida = agregarExp(pj, exp);

  const html = htmlEscena({
    emoji: "⛏️",
    titulo: "Cuevas de cristal",
    sub: pj.nombre,
    arte: "monedas",
    texto: `Picaste piedra y encontraste minerales.${extra ? ` ${extra}` : ""}`,
    etiquetas: [
      { texto: `+${numero(oro)} oro`, tipo: "ok" },
      { texto: `+${numero(exp)} EXP` },
      { texto: `🪨 ${piedras}` },
      ...(hierro ? [{ texto: `⛓️ ${hierro}` }] : []),
      ...(gema ? [{ texto: "💎 1", tipo: "ok" }] : []),
    ],
    datos: [["Oro", numero(pj.oro)], ["Vida", `${pj.hp} / ${pj.hpMax}`]],
  });

  const enviado = await enviarHtml(sock, m, html, "Minería RPG");
  if (!enviado) {
    await m.reply(
      `⛏️ +${numero(oro)} oro, +${numero(exp)} EXP, 🪨 x${piedras}${hierro ? `, ⛓️ x${hierro}` : ""}${gema ? ", 💎 x1" : ""}`
    );
  }
  if (subida.subio) await m.reply(`🎊 *¡Subiste a nivel ${subida.nivel}!*`);
}

export { pluginConfig as config, handler };
