/**
 * Granja del RPG: sembrar y cosechar.
 * Uso: .rpggranja [sembrar cultivo|cosechar]
 */
import {
  CULTIVOS,
  cosechar,
  numero,
  sembrar,
  textoEspera,
} from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpggranja",
  alias: ["granja", "sembrar", "cosechar"],
  category: "rpg",
  description: "Siembra cultivos y recoge la cosecha para conseguir materiales",
  usage: ".rpggranja <sembrar cultivo|cosechar>",
  example: ".rpggranja sembrar planta",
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

  const args = (m.args || []).map((a) => String(a).trim().toLowerCase()).filter(Boolean);
  const accion = args[0] || "";

  if (accion === "sembrar") {
    try {
      const cultivo = sembrar(pj, args[1] || "");
      await m.react?.("🌱");
      return m.reply(
        `🌱 Sembraste *${cultivo.nombre}* ${cultivo.emoji}.\n` +
          `│ ⏳ Estará listo en ${cultivo.minutos} minutos\n` +
          `│ 📦 Cosecha: ${cultivo.cantidad} unidades\n\n` +
          `> Recoge con *${prefix}rpggranja cosechar*.`
      );
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  if (accion === "cosechar") {
    try {
      const resultado = cosechar(pj);
      if (resultado.falta) {
        return m.reply(`🌱 Todavía creciendo.\n\n> Faltan *${textoEspera(resultado.falta)}*.`);
      }
      await m.react?.("🌾");
      return m.reply(
        `🌾 ¡Cosechaste *${resultado.cultivo.nombre}*!\n` +
          `│ 📦 +${resultado.cultivo.cantidad} ${resultado.cultivo.emoji}\n` +
          `│ ✨ +25 EXP\n` +
          `│ 🧺 Cosechas totales: ${pj.cosechas}\n\n` +
          `> Siembra otra vez con *${prefix}rpggranja sembrar ${resultado.cultivo.id}*.`
      );
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  const lista = CULTIVOS.map(
    (c) =>
      `│ ${c.emoji} *${c.nombre}* — ${numero(c.costo)} oro, ${c.minutos} min\n│    ↳ *${prefix}rpggranja sembrar ${c.id}*`
  ).join("\n");

  const estado = pj.granja?.plantado
    ? `│ 🌱 Plantado: ${pj.granja.cultivo}\n│ ⏳ ${Date.now() >= pj.granja.listoEn ? "¡Listo para cosechar!" : `Listo en ${textoEspera(pj.granja.listoEn - Date.now())}`}`
    : "│ 🟫 Parcela vacía";

  let texto = `╭─── ❖ 『 🌾 *GRANJA* 』 ❖\n│ ${pj.nombre}\n├─── ❖ 『 🪴 *TU PARCELA* 』 ❖\n${estado}\n`;
  texto +=
    `├─── ❖ 『 🌱 *CULTIVOS* 』 ❖\n` +
    `${lista}\n` +
    `├─── ❖ 『 🎁 *COMANDOS* 』 ❖\n` +
    `│ ◦ *${prefix}rpggranja cosechar*\n` +
    `╰──────────────────────────❖`;

  return m.reply(texto);
}

export { pluginConfig as config, handler };
