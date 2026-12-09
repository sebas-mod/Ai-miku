/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../../src/lib/data/database.js";
import moment from "moment-timezone";

const TZ = "America/Argentina/Buenos_Aires";

const pluginConfig = {
  name: "listactivaciones",
  alias: ["listacompras", "buyers", "listaactivaciones", "compradores"],
  category: "alquiler",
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

function fmtDate(ts) {
  if (!ts) return "Permanente ♾️";
  return moment.tz(ts, TZ).format("DD/MM/YYYY HH:mm");
}

async function handler(m) {
  const db = getDatabase();
  const activations = db.setting("activations") || [];
  const codes = db.setting("activationCodes") || {};

  if (activations.length === 0 && Object.keys(codes).length === 0) {
    return m.reply(`ℹ️ No hay compradores ni códigos registrados.`);
  }

  let text = `📋 *LISTA DE COMPRADORES*\n\n`;

  const mentions = [];

  if (activations.length > 0) {
    text += `*Activaciones (${activations.length}):*\n`;
    for (const a of activations) {
      const status = a.expired
        ? "❌ Expirado"
        : a.isLifetime
          ? "♾️ Permanente"
          : "✅ Activo";
      const num = String(a.buyerNumber || a.activatedBy?.split("@")[0] || "").replace(/[^0-9]/g, "");
      const jid = num ? `${num}@s.whatsapp.net` : null;
      if (jid) mentions.push(jid);
      if (a.activatedBy) mentions.push(a.activatedBy);
      const tag = num ? `@${num}` : "(sin número)";
      text += `• *${a.buyerName || num || "Comprador"}* — ${tag}\n`;
      text += `   Grupo: ${a.groupName || a.groupId}\n`;
      text += `   Inicio: ${fmtDate(a.startAt)} | Vence: ${fmtDate(a.expiresAt)}\n`;
      if (a.activatedBy) {
        const an = String(a.activatedBy).split("@")[0];
        const aname = a.activatedByName ? ` (${a.activatedByName})` : "";
        text += `   Activado por: @${an}${aname}\n`;
      }
      text += `   Estado: ${status}\n\n`;
    }
  }

  const pending = Object.values(codes).filter((c) => !c.used);
  if (pending.length > 0) {
    text += `*Códigos pendientes (${pending.length}):*\n`;
    for (const c of pending) {
      const num = String(c.buyerNumber || "").replace(/[^0-9]/g, "");
      const jid = num ? `${num}@s.whatsapp.net` : null;
      if (jid) mentions.push(jid);
      const tag = num ? `@${num}` : "(se asigna al canjear)";
      text += `• *${c.buyerName || "Pendiente"}* — ${tag}\n`;
      text += `   Código: ${c.code} | Inicio: ${fmtDate(c.startAt)} | Vence: ${fmtDate(c.expiresAt)}\n`;
    }
  }

  return m.reply(text, { mentions: [...new Set(mentions)] });
}

export { pluginConfig as config, handler };
