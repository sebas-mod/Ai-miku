/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../../src/lib/data/database.js";
import { saluranCtx } from "../../src/lib/core/context.js";

const pluginConfig = {
  name: "unmutegc",
  alias: ["dessilenciargrupo", "dessilenciarbot", "desbloquearbot", "dessilenciargc"],
  category: "group",
  description: "Desbloquea los comandos del bot para los miembros del grupo",
  usage: ".unmutegc",
  example: ".unmutegc",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: true,
  isBotAdmin: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock }) {
  const db = getDatabase();
  const groupData = db.getGroup(m.chat) || {};

  if (!groupData.mutegc) {
    return m.reply(
      `🔊 *Mute del grupo inactivo*\n\n` +
        `> Los miembros ya pueden usar los comandos del bot en este grupo`
    );
  }

  db.setGroup(m.chat, { mutegc: false });
  const ctx = saluranCtx();
  const groupName = m.groupMetadata?.subject || "este grupo";

  return m.reply(
    `🔊 *Mute del grupo desactivado*\n\n` +
      `> Grupo: *${groupName}*\n` +
      `> Los miembros ya pueden volver a usar los comandos del bot\n\n` +
      `_Escribe *${m.prefix}mutegc* para volver a bloquear_`,
    { contextInfo: ctx }
  );
}

export { pluginConfig as config, handler };
