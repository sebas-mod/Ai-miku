/**
 * Préstamos del banco RPG.
 * Uso: .rpgprestamo <monto|pagar>
 */
import {
  INTERES_PRESTAMO,
  PRESTAMO_MAX,
  numero,
  pagarPrestamo,
  pedirPrestamo,
} from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgprestamo",
  alias: ["prestamo", "prestamorpg", "rpgloan"],
  category: "rpg",
  description: "Pide un préstamo al banco o paga tu deuda",
  usage: ".rpgprestamo <monto|pagar>",
  example: ".rpgprestamo 1000",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const { pj, falta } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const accion = (m.args?.[0] || "").toLowerCase();

  if (accion === "pagar") {
    try {
      const pagado = pagarPrestamo(pj);
      return m.reply(`✅ Pagaste tu deuda de *${numero(pagado)}* oro.\n> Cartera: ${numero(pj.oro)} oro.`);
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  const monto = Math.floor(Number(String(accion).replace(/[^\d]/g, "")));
  if (monto) {
    try {
      const deuda = pedirPrestamo(pj, monto);
      return m.reply(
        `╭─── ❖ 『 🏦 *PRÉSTAMO APROBADO* 』 ❖\n` +
          `│ 💰 Recibes: *${numero(monto)} oro*\n` +
          `│ 📉 Debes devolver: *${numero(deuda.monto)} oro*\n` +
          `│ 🕒 Interés: ${Math.round((INTERES_PRESTAMO - 1) * 100)}%\n` +
          `├─── ❖ 『 💡 *CÓMO PAGAR* 』 ❖\n` +
          `│ ◦ *${prefix}rpgprestamo pagar*\n` +
          `╰──────────────────────────❖`
      );
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  const debe = pj.deuda?.monto || 0;
  return m.reply(
    `╭─── ❖ 『 🏦 *PRÉSTAMOS* 』 ❖\n` +
      `│ 💰 Tu oro: ${numero(pj.oro)}\n` +
      `│ 📉 Deuda actual: ${debe ? `${numero(debe)} oro` : "ninguna"}\n` +
      `├─── ❖ 『 📋 *INFORMACIÓN* 』 ❖\n` +
      `│ ◦ Préstamo máximo: ${numero(PRESTAMO_MAX)} oro\n` +
      `│ ◦ Interés: ${Math.round((INTERES_PRESTAMO - 1) * 100)}%\n` +
      `│ ◦ Pedir: *${m.prefix || "."}rpgprestamo 1000*\n` +
      `│ ◦ Pagar: *${m.prefix || "."}rpgprestamo pagar*\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
