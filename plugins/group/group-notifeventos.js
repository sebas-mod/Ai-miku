/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../../src/lib/data/database.js";
import { avisoEstado } from "../../src/lib/core/aviso-grupo.js";

const pluginConfig = {
  name: "notifeventos",
  alias: ["avisoseventos", "notifgrupo", "avisosgrupo", "notificareventos"],
  category: "group",
  description: "Activa o desactiva los avisos cuando cambia el grupo (nombre, descripción, ajustes, admins)",
  usage: ".notifeventos <on/off>",
  example: ".notifeventos on",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: true,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m) {
  if (!m.isAdmin && !m.isOwner) {
    return m.reply("❌ Solo los administradores del grupo pueden usar esta función.");
  }

  const db = getDatabase();
  const grupo = db.getGroup(m.chat) || {};
  const sub = String(m.args?.[0] || "").toLowerCase();
  const nombreGrupo = m.groupMetadata?.subject || "Grupo";
  const activo = grupo.notifEventos === true;

  if (!["on", "off", "activar", "desactivar", "1", "0"].includes(sub)) {
    return m.reply(
      `🔔 *AVISOS DE EVENTOS DEL GRUPO*\n\n` +
        `> Estado: *${activo ? "✅ ACTIVADO" : "❌ DESACTIVADO"}*\n\n` +
        `Por defecto está desactivado. Con esto activo, el bot avisa cuando:\n` +
        `> ▸ Le dan o le quitan admin a alguien\n` +
        `> ▸ Cambian el nombre del grupo\n` +
        `> ▸ Cambian o borran la descripción\n` +
        `> ▸ Cierran o abren el grupo\n` +
        `> ▸ Cambian quién puede editar la información\n` +
        `> ▸ Activan o desactivan la aprobación de nuevos miembros\n\n` +
        `\`${m.prefix}notifeventos on\` → Activar\n` +
        `\`${m.prefix}notifeventos off\` → Desactivar`,
    );
  }

  const encender = ["on", "activar", "1"].includes(sub);
  if (encender === activo) {
    const aviso = avisoEstado(m, {
      comando: "notifeventos",
      activo,
      grupo: nombreGrupo,
      detalle: `Los avisos de eventos ya estaban ${activo ? "activados" : "desactivados"}.`,
    });
    return m.reply(aviso.texto, { mentions: aviso.mentions });
  }

  db.setGroup(m.chat, { notifEventos: encender });
  db.save?.();

  const aviso = avisoEstado(m, {
    comando: "notifeventos",
    activo: encender,
    grupo: nombreGrupo,
    detalle: encender
      ? "Ahora aviso los cambios del grupo con el nombre de quien los hace."
      : "Los cambios del grupo ya no se avisarán.",
  });
  return m.reply(aviso.texto, { mentions: aviso.mentions });
}

export { pluginConfig as config, handler };
