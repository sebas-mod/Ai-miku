/**
 * Recompensa diaria del RPG.
 * Uso: .rpgdiario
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
import { personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgdiario",
  alias: ["diariorpg", "rpgdaily", "rpgcofre"],
  category: "rpg",
  description: "Reclama tu recompensa diaria del RPG cada 24 horas",
  usage: ".rpgdiario",
  example: ".rpgdiario",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const ESPERA = 24 * 60 * 60 * 1000;

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const espera = esperaDe(pj, "diario", ESPERA);
  if (espera) return m.reply(`🎁 Ya reclamaste el cofre de hoy.\n\n> Vuelve en *${textoEspera(espera)}*.`);

  marcarUso(pj, "diario");
  const nivel = Math.max(1, Number(pj.nivel) || 1);
  const oro = 300 + nivel * 50;
  const exp = 60 + nivel * 8;

  pj.oro = (Number(pj.oro) || 0) + oro;
  darObjeto(pj, "pocion", 1);
  guardarRpg();
  agregarExp(pj, exp);

  const html = htmlEscena({
    emoji: "🎁",
    titulo: "Cofre diario",
    sub: pj.nombre,
    arte: "monedas",
    texto: "¡Volviste! Aquí está tu recompensa de hoy.",
    etiquetas: [
      { texto: `+${numero(oro)} oro`, tipo: "ok" },
      { texto: `+${numero(exp)} EXP`, tipo: "ok" },
      { texto: "🧪 Poción x1" },
    ],
    datos: [["Oro", numero(pj.oro)], ["Nivel", String(pj.nivel)]],
  });

  const enviado = await enviarHtml(sock, m, html, "Diario RPG");
  if (!enviado) {
    await m.reply(`🎁 +${numero(oro)} oro, +${numero(exp)} EXP y 🧪 1 poción. Cartera: ${numero(pj.oro)}`);
  }
}

export { pluginConfig as config, handler };
