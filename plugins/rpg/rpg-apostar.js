/**
 * Apostar oro a cara o cruz.
 * Uso: .rpgapostar <oro>
 */
import { esperaDe, guardarRpg, marcarUso, numero, textoEspera } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgapostar",
  alias: ["apostarrpg", "rpgbet"],
  category: "rpg",
  description: "Apuesta oro al 50%: puedes duplicarlo o perderlo",
  usage: ".rpgapostar <oro>",
  example: ".rpgapostar 200",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 4,
  energi: 0,
  isEnabled: true,
};

const ESPERA = 60 * 1000;

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const espera = esperaDe(pj, "apostar", ESPERA);
  if (espera) return m.reply(`🎲 Espera un poco antes de otra apuesta.\n\n> Vuelve en *${textoEspera(espera)}*.`);

  const monto = Math.floor(
    Number(String((m.args || []).find((a) => /\d/.test(String(a))) || "").replace(/[^\d]/g, ""))
  );

  if (!monto || monto <= 0) {
    return m.reply(`❌ Indica cuánto quieres apostar.\n> Ejemplo: *${prefix}rpgapostar 200*`);
  }

  if (monto > (Number(pj.oro) || 0)) {
    return m.reply(`❌ No tienes *${numero(monto)}* oro.\n> En tu cartera: *${numero(pj.oro)}*`);
  }

  marcarUso(pj, "apostar");
  const gano = Math.random() < 0.5;
  pj.oro = gano ? (Number(pj.oro) || 0) + monto : Math.max(0, (Number(pj.oro) || 0) - monto);
  guardarRpg();

  const html = htmlEscena({
    emoji: gano ? "🪙" : "🎲",
    titulo: gano ? "¡Ganaste la apuesta!" : "Perdiste la apuesta",
    sub: pj.nombre,
    arte: gano ? "monedas" : "nada",
    texto: gano
      ? `La moneda cayó a tu favor y duplicaste lo apostado.`
      : `La moneda cayó en tu contra y perdiste lo apostado.`,
    etiquetas: [{ texto: `${gano ? "+" : "-"}${numero(monto)} oro`, tipo: gano ? "ok" : "bad" }],
    datos: [["Apostaste", numero(monto)], ["Cartera", numero(pj.oro)]],
  });

  const enviado = await enviarHtml(sock, m, html, "Apuesta RPG");
  if (!enviado) {
    await m.reply(`${gano ? "🪙 Ganaste" : "🎲 Perdiste"} ${numero(monto)} oro. Cartera: ${numero(pj.oro)}`);
  }
}

export { pluginConfig as config, handler };
