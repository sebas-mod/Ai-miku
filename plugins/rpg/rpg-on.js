/**
 * Activar el RPG en el chat. Solo administradores del grupo o el dueño del bot.
 * Uso: .rpgon
 */
import { estadoRpg, setEstadoRpg } from "../../src/lib/rpg/store.js";

const pluginConfig = {
  name: "rpgon",
  alias: ["activarrpg", "rpgactivar"],
  category: "rpg",
  description: "Activa el sistema RPG en este chat (solo administradores)",
  usage: ".rpgon",
  example: ".rpgon",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: true,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const prefix = ctx.prefix || m.prefix || ".";
  const esAdmin = Boolean(ctx.isAdmin || m.isAdmin || ctx.isOwner || m.isOwner);

  if (!esAdmin) {
    return m.reply(
      `👮 Solo un administrador${m.isGroup ? " del grupo" : ""} o el dueño del bot puede activar el RPG.`
    );
  }

  if (estadoRpg(m.chat)) {
    return m.reply(`✅ El RPG ya está activado en este chat.\n> Abre el menú con *${prefix}rpg*.`);
  }

  setEstadoRpg(m.chat, true);
  await m.react?.("✅");

  return m.reply(
    `╭─── ❖ 『 ✅ *RPG ACTIVADO* 』 ❖\n` +
      `│ ✦ El sistema RPG vuelve a estar disponible.\n` +
      `│ ✦ Los jugadores ya pueden trabajar, usar el banco y más.\n` +
      `╰──────────────────────────❖\n` +
      `_✦ Abre el menú con *${prefix}rpg*_`
  );
}

export { pluginConfig as config, handler };
