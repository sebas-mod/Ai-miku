/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import config from "../../config.js";
import { getDatabase } from "../../src/lib/data/database.js";
import { sendMikuNativeMenu } from "../../src/lib/core/native-menu.js";
import { avisoEstado } from "../../src/lib/core/aviso-grupo.js";

const pluginConfig = {
  name: "ajustesgroup",
  alias: ["activar", "desactivar", "ajustesgrupo", "configgrupo"],
  category: "group",
  description: "Activa o desactiva funciones del grupo",
  usage: ".activar <opcion> / .desactivar <opcion>",
  example: ".activar welcome",
  isGroup: true,
  isAdmin: true,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const FEATURES = [
  { key: "welcome", label: "Bienvenida", desc: "Mensaje de bienvenida para nuevos miembros", field: "welcome" },
  { key: "goodbye", label: "Despedida", desc: "Mensaje de despedida al salir", field: "goodbye" },
  { key: "audios", label: "Audios automáticos", desc: "Responde con audios según palabras clave", field: "audios" },
  { key: "menu18", label: "Menu +18", desc: "Activar/desactivar comandos +18 (solo owner)", field: "menu18", ownerOnly: true },
  { key: "antilink", label: "Antilink WA", desc: "Eliminar enlaces de WhatsApp", field: "antilinkgc" },
  { key: "antilinkall", label: "Antilink All", desc: "Eliminar cualquier enlace", field: "antilinkall" },
  { key: "antibot", label: "Antibot", desc: "Detectar y expulsar bots", field: "antibot" },
  { key: "antispam", label: "Antispam", desc: "Protección contra spam", field: "antispam" },
  { key: "antitoxic", label: "Antitóxico", desc: "Filtrar palabras tóxicas", field: "antitoxic" },
  { key: "antimedia", label: "Antimedia", desc: "Eliminar media", field: "antimedia" },
  { key: "antisticker", label: "Antisticker", desc: "Eliminar stickers", field: "antisticker" },
  { key: "antidocument", label: "Antidocumento", desc: "Eliminar documentos", field: "antidocument" },
  { key: "antiremove", label: "Antieliminar", desc: "Reenviar mensajes eliminados", field: "antiremove" },
  { key: "antijudol", label: "Antijudol", desc: "Bloquear enlaces de apuestas", field: "antijudol" },
  { key: "antiphising", label: "Antiphishing", desc: "Bloquear enlaces de phishing", field: "antiphising" },
  { key: "anticustom", label: "Anticustom", desc: "Filtro de palabras personalizado", field: "anticustom" },
  { key: "antiswgc", label: "Anti estado GC", desc: "Eliminar menciones de estado", field: "antiswgc" },
  { key: "antitagsw", label: "Anti tag estado", desc: "Eliminar etiquetas de estado", field: "antitagsw" },
  { key: "autosticker", label: "Autosticker", desc: "Convertir media en sticker", field: "autosticker" },
  { key: "autodl", label: "Autodownload", desc: "Descarga automática de enlaces", field: "autodl" },
  { key: "autotourl", label: "AutoTourl", desc: "Subir imágenes y videos a URL automáticamente", field: "autotourl" },
  { key: "autoreply", label: "Autoreply", desc: "Respuestas automáticas", field: "autoreply" },
  { key: "autorespond", label: "Autoresponder", desc: "Responder mensajes automáticamente", field: "autorespond" },
  { key: "automedia", label: "Automedia", desc: "Auto envío de media", field: "automedia" },
  { key: "autoforward", label: "Autoforward", desc: "Reenvío automático", field: "autoforward" },
  { key: "game", label: "Juegos", desc: "Habilitar juegos del grupo", field: "game" },
  { key: "slowmode", label: "Modo lento", desc: "Limitar frecuencia de mensajes", field: "slowmode" },
  { key: "mutegc", label: "Silenciar bot", desc: "Solo admins/owner usan comandos", field: "mutegc" },
  { key: "notifclosegroup", label: "Aviso cierre", desc: "Aviso al cerrar grupo", field: "notifCloseGroup" },
  { key: "notifopengroup", label: "Aviso apertura", desc: "Aviso al abrir grupo", field: "notifOpenGroup" },
  { key: "notifpromote", label: "Aviso ascenso", desc: "Aviso al ascender miembro", field: "notifPromote" },
  { key: "notifdemote", label: "Aviso degradación", desc: "Aviso al degradar miembro", field: "notifDemote" },
  { key: "notifgantitag", label: "Aviso etiqueta", desc: "Aviso al cambiar etiqueta", field: "notifLabelChange" },
  { key: "notifeventos", label: "Aviso eventos", desc: "Aviso al cambiar nombre u otros ajustes", field: "notifEventos" },
  { key: "spamclose", label: "Cerrar por spam", desc: "Cerrar grupo ante spam", field: "spamclose" },
];

const ALIASES = {
  antilinkwa: "antilink",
  antilinkgc: "antilink",
  antienlace: "antilink",
  antienlacegrupo: "antilink",
  alall: "antilinkall",
  antialllink: "antilinkall",
  antienlacetodo: "antilinkall",
  antidelete: "antiremove",
  audio: "audios",
  audios: "audios",
  audiosmenu: "audios",
  menuaudios: "audios",
  antieliminar: "antiremove",
  mute: "mutegc",
  mutebot: "mutegc",
  silenciar: "mutegc",
  juegos: "game",
};

function statusOf(chat, field) {
  let v = chat?.[field];
  if (v && typeof v === "object" && "enabled" in v) v = v.enabled;
  return v === true || v === "on" || v === "activar" || v === "true";
}

async function handler(m, { sock, command }) {
  const db = getDatabase();
  const chat = db.getGroup(m.chat) || {};
  const prefix = m.prefix || config.command?.prefix || ".";
  const cmd = (command || "").toLowerCase();
  const arg = (m.args?.[0] || "").toLowerCase().trim();
  const isEnable = ["enable", "on", "activar"].includes(cmd);
  const isDisable = ["disable", "off", "desactivar"].includes(cmd);
  const normalized = ALIASES[arg] || arg;
  const feature = FEATURES.find((f) => f.key === normalized);

  if ((isEnable || isDisable) && feature) {
    if (feature.ownerOnly && !m.isOwner) {
      return m.reply(`❌ Solo el *owner* puede ${isEnable ? "activar" : "desactivar"} *${feature.label}*.`);
    }
    const value = isEnable;
    const next = { ...chat };
    const stringOnOff = new Set(["antilinkgc","antilinkall","antiremove","antijudol","antiphising","anticustom","antiswgc","antitagsw"]);
    if (feature.key === "antispam") {
      next.antispam = value;
    } else if (stringOnOff.has(feature.field)) {
      next[feature.field] = value ? "on" : "off";
    } else {
      next[feature.field] = value;
    }
    if (feature.key === "menu18") {
      next.nsfw = value;
      next.modohorny = value;
      next.menu18 = value;
    }
    db.setGroup(m.chat, next);
    if (feature.key === "menu18") {
      if (value) {
        return m.reply(
          `☕ La opción *menu18* se activó para este chat.\n\n` +
          `🚩 *MENÚ +18 ACTIVADO*\n` +
          `> Los usuarios ya pueden abrirlo con *.menu18*`
        );
      }
      return m.reply(`☕ La opción *menu18* se desactivó para este chat.`);
    }
    const aviso = avisoEstado(m, {
      comando: `${cmd} ${feature.key}`,
      activo: value,
      grupo: m.groupMetadata?.subject || "Grupo",
      detalle: `Función: *${feature.label}*.`,
    });
    return m.reply(aviso.texto, { mentions: aviso.mentions });
  }

  if ((isEnable || isDisable) && arg && !feature) {
    const opts = FEATURES.map((f) => `• ${f.key}`).join("\n");
    return m.reply(`⚠️ Opción no encontrada: *${arg}*\n\nOpciones disponibles:\n${opts}`);
  }

  const rows = FEATURES.filter((f) => !f.ownerOnly || m.isOwner).map((f) => {
    const on = statusOf(chat, f.field);
    return {
      header: `${on ? "✅" : "❌"} ${f.label}`,
      title: on ? "Toca para desactivar" : "Toca para activar",
      id: `${prefix}${on ? "desactivar" : "activar"} ${f.key}`,
      description: f.desc,
    };
  });

  const sections = [];
  for (let i = 0; i < rows.length; i += 10) {
    sections.push({ title: i === 0 ? "⚙️ AJUSTES DEL GRUPO" : `⚙️ AJUSTES ${Math.floor(i / 10) + 1}`, rows: rows.slice(i, i + 10) });
  }
  sections.push({ title: "NAVEGACIÓN", rows: [{ title: "◆ VOLVER", description: "Volver al menú principal", id: `${prefix}menu` }] });

  const body =
    `*\`⧼⧼⧼ CONFIGURACIÓN DEL GRUPO ⧽⧽⧽\`*\n\n` +
    `> Selecciona una opción de la lista para activarla o desactivarla.\n\n` +
    `● *Avisos:*\n` +
    `✅ ⇢ Función activada\n` +
    `❌ ⇢ Función desactivada\n\n` +
    FEATURES.filter((f) => !f.ownerOnly || m.isOwner).map((f) => `${statusOf(chat, f.field) ? "✅" : "❌"} *${f.label}* — ${f.desc}\n• \`${prefix}activar ${f.key}\` / \`${prefix}desactivar ${f.key}\``).join("\n\n");

  try {
    return await sendMikuNativeMenu(sock, m, {
      buttonId: "pilihan_enablegroup",
      pickerTitle: "☰ CONFIGURACIÓN",
      sections,
      contentText: body,
      footerText: `${config.bot?.name || "Ai Miku"} • Ajustes de grupo`,
      address: "AJUSTES DE GRUPO",
      thumbKey: "groupsettings",
    });
  } catch {
    return m.reply(body);
  }
}

export { pluginConfig as config, handler };
