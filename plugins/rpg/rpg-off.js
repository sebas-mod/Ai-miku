/**
 * Desactivar el RPG en el chat. Solo administradores del grupo o el dueño del bot.
 * Uso: .rpgoff
 */
import { estadoRpg, setEstadoRpg } from "../../src/lib/rpg/store.js";

const pluginConfig = {
  name: "rpgoff",
  alias: ["desactivarrpg", "rpgdesactivar"],
  category: "rpg",
  description: "Desactiva el sistema RPG en este chat (solo administradores)",
  usage: ".rpgoff",
  example: ".rpgoff",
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
      `👮 Solo un administrador${m.isGroup ? " del grupo" : ""} o el dueño del bot puede desactivar el RPG.`
    );
  }

  if (!estadoRpg(m.chat)) {
    return m.reply(`⛔ El RPG ya está desactivado en este chat.`);
  }

  setEstadoRpg(m.chat, false);
  await m.react?.("⛔");

  return m.reply(
    `╭─── ❖ 『 ⛔ *RPG DESACTIVADO* 』 ❖\n` +
      `│ ✦ Nadie puede usar los comandos RPG aquí.\n` +
      `│ ✦ Los personajes y el oro se conservan.\n` +
      `│ ✦ Vuelve a activarlo con *${prefix}rpgon*.\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
