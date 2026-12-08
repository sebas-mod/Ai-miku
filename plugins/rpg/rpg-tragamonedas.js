/**
 * Tragamonedas: gira los rodillos y apuesta oro.
 * Uso: .rpgtraga <oro>
 */
import { esperaDe, guardarRpg, marcarUso, numero, textoEspera } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgtraga",
  alias: ["tragamonedas", "slots", "rpgslot"],
  category: "rpg",
  description: "Juega a la tragamonedas apostando oro",
  usage: ".rpgtraga <oro>",
  example: ".rpgtraga 200",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const SIMBOLOS = ["🍒", "🍋", "🔔", "⭐", "💎", "7️⃣"];
const ESPERA = 90 * 1000;

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const espera = esperaDe(pj, "traga", ESPERA);
  if (espera) return m.reply(`🎰 La máquina se está reiniciando.\n\n> Vuelve en *${textoEspera(espera)}*.`);

  const monto = Math.floor(
    Number(String((m.args || []).find((a) => /\d/.test(String(a))) || "").replace(/[^\d]/g, ""))
  );

  if (!monto || monto <= 0) {
    return m.reply(`❌ Indica cuánto apostar.\n> Ejemplo: *${prefix}rpgtraga 200*`);
  }
  if (monto > (Number(pj.oro) || 0)) {
    return m.reply(`❌ No tienes *${numero(monto)}* oro.\n> En tu cartera: *${numero(pj.oro)}*`);
  }

  marcarUso(pj, "traga");
  const tirada = [0, 1, 2].map(() => SIMBOLOS[Math.floor(Math.random() * SIMBOLOS.length)]);
  const iguales = tirada[0] === tirada[1] && tirada[1] === tirada[2];
  const pareja = tirada[0] === tirada[1] || tirada[1] === tirada[2] || tirada[0] === tirada[2];

  const multiplicador = iguales ? (tirada[0] === "7️⃣" ? 20 : 8) : pareja ? 2 : 0;
  const premio = monto * multiplicador;
  pj.oro = Math.max(0, (Number(pj.oro) || 0) - monto) + premio;
  guardarRpg();

  const html = htmlEscena({
    emoji: "🎰",
    titulo: multiplicador ? "¡Ganaste!" : "Sin suerte",
    sub: tirada.join(" "),
    arte: multiplicador ? "monedas" : "nada",
    texto: multiplicador
      ? `Los rodillos se alinearon y cobraste <b>${numero(premio)} oro</b>.`
      : `No coincidieron los símbolos. Perdiste <b>${numero(monto)} oro</b>.`,
    etiquetas: [
      { texto: multiplicador ? `x${multiplicador}` : "x0", tipo: multiplicador ? "ok" : "bad" },
      { texto: `${multiplicador ? "+" : "-"}${numero(multiplicador ? premio : monto)} oro`, tipo: multiplicador ? "ok" : "bad" },
    ],
    datos: [["Cartera", numero(pj.oro)], ["Apuesta", numero(monto)]],
  });

  const enviado = await enviarHtml(sock, m, html, "Tragamonedas");
  if (!enviado) {
    await m.reply(`🎰 ${tirada.join(" ")} — ${multiplicador ? `ganaste ${numero(premio)}` : `perdiste ${numero(monto)}`} oro.`);
  }
}

export { pluginConfig as config, handler };
