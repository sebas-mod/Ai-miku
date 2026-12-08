/**
 * Casa del RPG: comprar, mejorar y cobrar renta.
 * Uso: .rpgcasa [comprar|cobrar]
 */
import {
  CASA_NIVELES,
  cobrarCasa,
  comprarCasa,
  numero,
  textoEspera,
} from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgcasa",
  alias: ["casa", "rpgmansion", "rpgpropiedad"],
  category: "rpg",
  description: "Compra una casa, mejórala y cobra renta cada 8 horas",
  usage: ".rpgcasa [comprar|cobrar]",
  example: ".rpgcasa comprar",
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

  if (accion === "comprar" || accion === "mejorar") {
    try {
      const modelo = comprarCasa(pj);
      await m.react?.("🏠");
      return m.reply(
        `🏠 ¡Compraste tu *${modelo.nombre}* ${modelo.emoji}!\n\n` +
          `│ 💰 Renta: ${numero(modelo.renta)} oro cada ${modelo.horas} horas\n` +
          `│ 📉 Te queda: ${numero(pj.oro)} oro\n\n` +
          `> Cobra con *${prefix}rpgcasa cobrar*.`
      );
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  if (accion === "cobrar") {
    try {
      const resultado = cobrarCasa(pj);
      if (resultado.falta) {
        return m.reply(`🏠 Tu inquilino todavía no pagó.\n\n> Vuelve en *${textoEspera(resultado.falta)}*.`);
      }
      await m.react?.("💰");
      return m.reply(
        `💰 Cobraste *${numero(resultado.renta)}* oro de tu ${resultado.modelo.nombre}.\n> Cartera: ${numero(pj.oro)} oro.`
      );
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  const nivel = Number(pj.casa?.nivel) || 0;
  const actual = CASA_NIVELES.find((c) => c.nivel === nivel);
  const siguiente = CASA_NIVELES.find((c) => c.nivel === nivel + 1);
  const espera = pj.casa
    ? Math.max(0, (Number(pj.casa.ultimaCobranza) || 0) + (actual?.horas || 8) * 3600000 - Date.now())
    : 0;

  return m.reply(
    `╭─── ❖ 『 🏠 *TU CASA* 』 ❖\n` +
      `│ ${actual ? `${actual.emoji} ${actual.nombre} — ${numero(actual.renta)} oro cada ${actual.horas} h` : "🏕️ Aún no tienes casa"}\n` +
      `│ ${pj.casa ? `Renta disponible ${espera ? `en ${textoEspera(espera)}` : "ahora ✅"}` : ""}\n` +
      `│ 💰 Tu oro: ${numero(pj.oro)}\n` +
      `├─── ❖ 『 🎮 *COMANDOS* 』 ❖\n` +
      `│ ◦ *${prefix}rpgcasa comprar*${siguiente ? ` — ${siguiente.nombre} por ${numero(siguiente.costo)} oro` : " — ya tienes la mejor"}\n` +
      `│ ◦ *${prefix}rpgcasa cobrar*\n` +
      `╰──────────────────────────❖\n` +
      `_La renta se acumula aunque no estés conectado_`
  );
}

export { pluginConfig as config, handler };
