/**
 * Ruleta: apuesta a rojo, negro o un número.
 * Uso: .rpgruleta <rojo|negro|numero> [oro]
 */
import { esperaDe, guardarRpg, marcarUso, numero, textoEspera } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgruleta",
  alias: ["ruletarpg", "rpgrleta"],
  category: "rpg",
  description: "Juega a la ruleta apostando oro a un color o número",
  usage: ".rpgruleta <rojo|negro|numero> <oro>",
  example: ".rpgruleta rojo 100",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 4,
  energi: 0,
  isEnabled: true,
};

const ESPERA = 2 * 60 * 1000;
const ROJOS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const espera = esperaDe(pj, "ruleta", ESPERA);
  if (espera) return m.reply(`🎰 La ruleta sigue girando.\n\n> Vuelve en *${textoEspera(espera)}*.`);

  const args = (m.args || []).map((a) => String(a).trim().toLowerCase()).filter(Boolean);
  const eleccion = args[0] || "";
  const esNumero = /^\d{1,2}$/.test(eleccion);
  const monto = Math.floor(
    Number(String(args.filter((a) => /\d/.test(a)).pop() || "").replace(/[^\d]/g, ""))
  );

  if (!["rojo", "negro", "verde"].includes(eleccion) && !esNumero) {
    return m.reply(
      `❌ Elige un color o un número.\n> Ejemplos: *${prefix}rpgruleta rojo 100* • *${prefix}rpgruleta 17 100*`
    );
  }

  if (esNumero && (Number(eleccion) < 0 || Number(eleccion) > 36)) {
    return m.reply("❌ El número debe estar entre 0 y 36.");
  }

  if (!monto || monto <= 0) {
    return m.reply(`❌ Indica cuánto apostar.\n> Ejemplo: *${prefix}rpgruleta rojo 100*`);
  }

  if (monto > (Number(pj.oro) || 0)) {
    return m.reply(`❌ No tienes *${numero(monto)}* oro.\n> En tu cartera: *${numero(pj.oro)}*`);
  }

  marcarUso(pj, "ruleta");
  const resultado = Math.floor(Math.random() * 37);
  const colorResultado = resultado === 0 ? "verde" : ROJOS.includes(resultado) ? "rojo" : "negro";

  let gano = false;
  let multiplicador = 0;
  if (esNumero) {
    gano = Number(eleccion) === resultado;
    multiplicador = 10;
  } else {
    gano = eleccion === colorResultado;
    multiplicador = 2;
  }

  const premio = gano ? monto * multiplicador : 0;
  pj.oro = Math.max(0, (Number(pj.oro) || 0) - monto) + premio;
  guardarRpg();

  const html = htmlEscena({
    emoji: "🎰",
    titulo: gano ? "¡La ruleta te sonríe!" : "La ruleta ganó",
    sub: `Salió ${resultado} ${colorResultado === "rojo" ? "🔴" : colorResultado === "negro" ? "⚫" : "🟢"}`,
    arte: gano ? "monedas" : "nada",
    texto: gano
      ? `Acertaste y cobraste <b>${numero(premio)} oro</b>.`
      : `No acertaste. Perdiste <b>${numero(monto)} oro</b>.`,
    etiquetas: [
      { texto: `${gano ? "+" : "-"}${numero(gano ? premio : monto)} oro`, tipo: gano ? "ok" : "bad" },
      ...(gano ? [{ texto: `x${multiplicador}`, tipo: "ok" }] : []),
    ],
    datos: [["Resultado", String(resultado)], ["Cartera", numero(pj.oro)]],
  });

  const enviado = await enviarHtml(sock, m, html, "Ruleta RPG");
  if (!enviado) await m.reply(`🎰 Salió ${resultado} (${colorResultado}). Cartera: ${numero(pj.oro)} oro`);
}

export { pluginConfig as config, handler };
