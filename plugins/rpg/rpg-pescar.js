/**
 * Pescar en el puerto de Ai Miku.
 * Uso: .rpgpescar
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
  name: "rpgpescar",
  alias: ["pescarrpg", "rpgpesca"],
  category: "rpg",
  description: "Pesca en el puerto para conseguir pescado y objetos raros",
  usage: ".rpgpescar",
  example: ".rpgpescar",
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
  const { pj, falta } = personajeDe(m, ctx, 10);
  if (falta) return m.reply(falta);

  const espera = esperaDe(pj, "pescar", ESPERA);
  if (espera) return m.reply(`🎣 Los peces se asustaron.\n\n> Vuelve en *${textoEspera(espera)}*.`);

  marcarUso(pj, "pescar");
  const nivel = Math.max(1, Number(pj.nivel) || 1);
  const suertePesca = suerte(0.15);
  const peces = suertePesca ? aleatorio(3, 6) : aleatorio(1, 3);
  const oro = aleatorio(40, 120) + nivel * 8;
  const exp = aleatorio(12, 26);
  const cuerda = suerte(0.25) ? 1 : 0;
  const gema = suerte(0.04) ? 1 : 0;

  pj.oro = (Number(pj.oro) || 0) + oro;
  darObjeto(pj, "pescado", peces);
  if (cuerda) darObjeto(pj, "cuerda", cuerda);
  if (gema) darObjeto(pj, "gema", gema);
  guardarRpg();
  const subida = agregarExp(pj, exp);

  const html = htmlEscena({
    emoji: "🎣",
    titulo: "Puerto de Ai Miku",
    sub: pj.nombre,
    arte: "estrellas",
    texto: suertePesca
      ? "¡Gran pesca! Sacaste un banco entero de peces."
      : "Una pesca tranquila junto al agua.",
    etiquetas: [
      { texto: `+${numero(oro)} oro`, tipo: "ok" },
      { texto: `+${numero(exp)} EXP` },
      { texto: `🐟 ${peces}` },
      ...(cuerda ? [{ texto: "🪢 1" }] : []),
      ...(gema ? [{ texto: "💎 1", tipo: "ok" }] : []),
    ],
    datos: [["Oro", numero(pj.oro)], ["Nivel", String(pj.nivel)]],
  });

  const enviado = await enviarHtml(sock, m, html, "Pesca RPG");
  if (!enviado) {
    await m.reply(`🎣 +${numero(oro)} oro, +${numero(exp)} EXP, 🐟 x${peces}`);
  }
  if (subida.subio) await m.reply(`🎊 *¡Subiste a nivel ${subida.nivel}!*`);
}

export { pluginConfig as config, handler };
