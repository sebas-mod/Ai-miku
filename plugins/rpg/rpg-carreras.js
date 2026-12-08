/**
 * Carreras de mascotas.
 * Uso: .rpgcarreras <1-4> <oro>
 */
import { guardarRpg, numero } from "../../src/lib/rpg/store.js";
import { aleatorio, personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgcarreras",
  alias: ["carreras", "rpgcarrera", "rpgrace"],
  category: "rpg",
  description: "Aposta por una mascota en la carrera y gana oro",
  usage: ".rpgcarreras <1-4> <oro>",
  example: ".rpgcarreras 2 200",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const CORREDORES = [
  { nombre: "Kuro", emoji: "🐈‍⬛" },
  { nombre: "Yuki", emoji: "🐇" },
  { nombre: "Rex", emoji: "🐕" },
  { nombre: "Hana", emoji: "🦊" },
];

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  if (!pj.mascota) {
    return m.reply(`🐾 Necesitas una mascota para entrar a las carreras.\n> Adopta una con *${prefix}rpgmascota*.`);
  }

  const args = (m.args || []).map((a) => String(a).trim()).filter(Boolean);
  const elegido = Number(String(args[0] || "").replace(/[^\d]/g, ""));
  const monto = Math.floor(Number(String(args[1] || "").replace(/[^\d]/g, "")));

  if (elegido < 1 || elegido > 4) {
    return m.reply(
      `🏁 Elige un corredor del 1 al 4.\n\n` +
        CORREDORES.map((c, i) => `│ ${i + 1}. ${c.emoji} ${c.nombre}`).join("\n") +
        `\n\n> Ejemplo: *${prefix}rpgcarreras 2 200*`
    );
  }

  if (!monto || monto <= 0) {
    return m.reply(`❌ Indica cuánto apostar.\n> Ejemplo: *${prefix}rpgcarreras ${elegido} 200*`);
  }

  if (monto > (Number(pj.oro) || 0)) {
    return m.reply(`❌ No tienes *${numero(monto)}* oro.\n> En tu cartera: *${numero(pj.oro)}*`);
  }

  const velocidades = CORREDORES.map(() => aleatorio(40, 100));
  let ganador = 0;
  velocidades.forEach((v, i) => {
    if (v > velocidades[ganador]) ganador = i;
  });

  const acerto = ganador + 1 === elegido;
  const premio = acerto ? monto * 3 : 0;
  pj.oro = Math.max(0, (Number(pj.oro) || 0) - monto) + premio;
  if (acerto) {
    pj.mascota.exp = (Number(pj.mascota.exp) || 0) + 10;
    if (pj.mascota.exp >= 100) {
      pj.mascota.exp -= 100;
      pj.mascota.nivel = (Number(pj.mascota.nivel) || 1) + 1;
    }
  }
  guardarRpg();

  const html = htmlEscena({
    emoji: "🏁",
    titulo: acerto ? "¡Ganaste la carrera!" : "Perdiste la carrera",
    sub: "Mascotas de Ai Miku",
    arte: acerto ? "monedas" : "nada",
    texto:
      `Ganó <b>${CORREDORES[ganador].emoji} ${CORREDORES[ganador].nombre}</b>. ` +
      (acerto ? "Tu apuesta acertó." : "Tu corredor no llegó primero."),
    etiquetas: [{ texto: `${acerto ? "+" : "-"}${numero(acerto ? premio : monto)} oro`, tipo: acerto ? "ok" : "bad" }],
    datos: [["Tu elección", CORREDORES[elegido - 1].nombre], ["Cartera", numero(pj.oro)]],
  });

  const enviado = await enviarHtml(sock, m, html, "Carreras RPG");
  if (!enviado) {
    await m.reply(`🏁 Ganó ${CORREDORES[ganador].nombre}. ${acerto ? `Cobraste ${numero(premio)}` : `Perdiste ${numero(monto)}`} oro.`);
  }
}

export { pluginConfig as config, handler };
