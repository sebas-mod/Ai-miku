/**
 * Transferir oro entre personajes (escena HTML animada).
 * Uso: .rpgtransferir @usuario 200
 */
import {
  estadoRpg,
  getPersonaje,
  guardarRpg,
  numero,
} from "../../src/lib/rpg/store.js";
import { enviarHtml, htmlTransferencia } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgtransferir",
  alias: ["transferirrpg", "pagarrpg", "rpgpagar"],
  category: "rpg",
  description: "Envía oro de tu cartera a otro jugador del RPG",
  usage: ".rpgtransferir <@usuario> <cantidad>",
  example: ".rpgtransferir @5491100000000 200",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 4,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const prefix = ctx.prefix || m.prefix || ".";

  if (!estadoRpg(m.chat)) {
    return m.reply(
      `⛔ El RPG está desactivado en este chat.\n> Un administrador debe activarlo con *${prefix}rpgon*.`
    );
  }

  const emisor = getPersonaje(m.sender);
  if (!emisor) {
    return m.reply(`⚠️ Primero crea tu personaje.\n> Escribe *${prefix}rpgregistro Nombre Clase*`);
  }

  const destino = m.mentionedJid?.[0] || m.quoted?.sender || null;
  const args = (m.args || []).map((a) => String(a).trim()).filter(Boolean);
  const monto = Math.floor(
    Number(String(args.filter((a) => /\d/.test(a)).pop() || "").replace(/[^\d]/g, ""))
  );

  if (!destino) {
    return m.reply(
      `❌ Menciona a quien quieres pagar.\n> Ejemplo: *${prefix}rpgtransferir @usuario 200*`
    );
  }

  if (String(destino).split("@")[0].split(":")[0] === String(m.sender).split("@")[0].split(":")[0]) {
    return m.reply("❌ No puedes transferirte oro a ti mismo.");
  }

  const receptor = getPersonaje(destino);
  if (!receptor) {
    return m.reply("❌ Esa persona todavía no tiene personaje RPG.");
  }

  if (!monto || monto <= 0) {
    return m.reply(`❌ Indica una cantidad válida.\n> Ejemplo: *${prefix}rpgtransferir @usuario 200*`);
  }

  if (monto > (Number(emisor.oro) || 0)) {
    return m.reply(
      `❌ No tienes suficiente oro.\n> En tu cartera: *${numero(emisor.oro)}*\n> El banco no se puede transferir directamente.`
    );
  }

  emisor.oro = (Number(emisor.oro) || 0) - monto;
  receptor.oro = (Number(receptor.oro) || 0) + monto;
  guardarRpg();

  const enviado = await enviarHtml(
    sock,
    m,
    htmlTransferencia(emisor, receptor, monto),
    "Transferencia RPG"
  );

  if (!enviado) {
    await m.reply(
      `💸 Enviaste *${numero(monto)}* oro a *${receptor.nombre}*.\n` +
        `💰 Tu cartera: ${numero(emisor.oro)}`
    );
  }
}

export { pluginConfig as config, handler };
