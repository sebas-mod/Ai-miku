/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../../src/lib/data/database.js";
import * as timeHelper from "../../src/lib/core/time.js";

const pluginConfig = {
  name: "listactivaciones",
  alias: ["listacompras", "buyers", "listaactivaciones", "compradores"],
  category: "owner",
  description: "Lista los compradores del bot con su número y estado",
  usage: ".listactivaciones",
  example: ".listactivaciones",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m) {
  const db = getDatabase();
  const activations = db.setting("activations") || [];
  const codes = db.setting("activationCodes") || {};

  if (activations.length === 0 && Object.keys(codes).length === 0) {
    return m.reply(`ℹ️ No hay compradores ni códigos registrados.`);
  }

  let text = `📋 *LISTA DE COMPRADORES*\n\n`;

  if (activations.length > 0) {
    text += `*Activaciones (${activations.length}):*\n`;
    for (const a of activations) {
      const status = a.expired
        ? "❌ Expirado"
        : a.isLifetime
          ? "♾️ Permanente"
          : "✅ Activo";
      const expiry = a.isLifetime
        ? "Permanente"
        : timeHelper.fromTimestamp(a.expiresAt, "DD-MM-YYYY");
      text += `• *${a.buyerName}* — ${a.buyerNumber}\n`;
      text += `   Grupo: ${a.groupName}\n`;
      text += `   Estado: ${status} | Vence: ${expiry}\n\n`;
    }
  }

  const pending = Object.values(codes).filter((c) => !c.used);
  if (pending.length > 0) {
    text += `*Códigos pendientes (${pending.length}):*\n`;
    for (const c of pending) {
      text += `• *${c.buyerName}* — ${c.buyerNumber} | Código: ${c.code}\n`;
    }
  }

  return m.reply(text);
}

export { pluginConfig as config, handler };
