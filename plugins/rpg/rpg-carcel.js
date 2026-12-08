/**
 * Cárcel del RPG: ver el tiempo preso y pagar fianza.
 * Uso: .rpgcarcel [fianza]
 */
import { carcelRestante, numero, pagarFianza, textoEspera } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgcarcel",
  alias: ["carcel", "fianza", "rpgjail"],
  category: "rpg",
  description: "Muestra si estás preso y permite pagar la fianza",
  usage: ".rpgcarcel [fianza]",
  example: ".rpgcarcel fianza",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const accion = (m.args?.[0] || "").toLowerCase();
  const preso = carcelRestante(pj);

  if (accion === "fianza" || accion === "pagar") {
    try {
      const costo = pagarFianza(pj);
      await m.react?.("🔓");
      return m.reply(`🔓 Pagaste *${numero(costo)}* oro de fianza. ¡Eres libre!`);
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  if (!preso) {
    return m.reply(
      `🕊️ No estás en la cárcel.\n\n> Cuida tu reputación: si te atrapan robando, vas preso 5 minutos.`
    );
  }

  const costo = Math.max(100, Math.ceil(preso / 60000) * 40);
  return m.reply(
    `╭─── ❖ 『 ⛓️ *CÁRCEL* 』 ❖\n` +
      `│ 🕒 Te quedan: *${textoEspera(preso)}*\n` +
      `│ 💰 Fianza: *${numero(costo)} oro* (tienes ${numero(pj.oro)})\n` +
      `├─── ❖ 『 🔓 *SALIR* 』 ❖\n` +
      `│ ◦ *${prefix}rpgcarcel fianza*\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
