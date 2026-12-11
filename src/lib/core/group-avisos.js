/**
 * Avisos de ajustes del grupo (cierre, apertura, información, nombre, descripción, aprobación).
 * Muestra quién hizo el cambio cuando WhatsApp lo informa.
 */
import { getDatabase } from "../data/database.js";
import { saluranCtx } from "./context.js";
import { avisoAccion } from "./aviso-grupo.js";

const cache = new Map();

export async function avisosDeAjustes(update, sock) {
  try {
    if (global.sewaLeaving) return;
    if (global.isFetchingGroups) return;

    const groupId = update?.id;
    if (!groupId || !String(groupId).endsWith("@g.us")) return;

    const tieneAjustes =
      update.announce !== undefined ||
      update.restrict !== undefined ||
      update.subject !== undefined ||
      update.desc !== undefined ||
      update.memberAddMode !== undefined;
    if (!tieneAjustes) return;

    const guardado = cache.get(groupId) || {};

    let groupName = groupId;
    try {
      const meta = await sock.groupMetadata(groupId);
      groupName = meta?.subject || groupId;
    } catch { }

    const db = getDatabase();
    const grupo = db.getGroup(groupId) || {};
    const autorJid = update.author || "";
    // Por defecto está apagado; se prende con .notifeventos on
    const avisar = grupo.notifEventos === true;

    const enviar = async (aviso) => {
      await sock.sendMessage(groupId, {
        text: aviso.texto,
        contextInfo: {
          ...saluranCtx(),
          ...(aviso.mentions.length ? { mentionedJid: aviso.mentions } : {}),
        },
      });
    };

    if (update.announce !== undefined) {
      if (guardado.announce === undefined) {
        guardado.announce = update.announce;
      } else if (guardado.announce !== update.announce) {
        if (update.announce === true && grupo.notifCloseGroup === true) {
          await enviar(
            avisoAccion({
              grupo: groupName,
              accion: "🔒 Cerraron el grupo. Solo los administradores pueden escribir.",
              icono: "🔒",
              autorJid,
            }),
          );
        }
        if (update.announce === false && grupo.notifOpenGroup === true) {
          await enviar(
            avisoAccion({
              grupo: groupName,
              accion: "🔓 Abrieron el grupo. Todos pueden escribir.",
              icono: "🔓",
              autorJid,
            }),
          );
        }
        guardado.announce = update.announce;
      }
    }

    if (update.restrict !== undefined) {
      if (guardado.restrict === undefined) {
        guardado.restrict = update.restrict;
      } else if (guardado.restrict !== update.restrict) {
        if (avisar) {
          await enviar(
            avisoAccion({
              grupo: groupName,
              accion: update.restrict
                ? "🔐 Restringieron la información del grupo. Solo los administradores pueden editarla."
                : "🔓 Abrieron la información del grupo. Todos pueden editarla.",
              icono: "🔐",
              autorJid,
            }),
          );
        }
        guardado.restrict = update.restrict;
      }
    }

    if (update.memberAddMode !== undefined) {
      if (guardado.memberAddMode === undefined) {
        guardado.memberAddMode = update.memberAddMode;
      } else if (guardado.memberAddMode !== update.memberAddMode) {
        if (avisar) {
          await enviar(
            avisoAccion({
              grupo: groupName,
              accion: update.memberAddMode
                ? "🛡️ Activaron la aprobación de nuevos miembros. Solo entran si un administrador los acepta."
                : "🚪 Desactivaron la aprobación de nuevos miembros. Ahora cualquiera puede entrar.",
              icono: "🛡️",
              autorJid,
            }),
          );
        }
        guardado.memberAddMode = update.memberAddMode;
      }
    }

    if (update.subject !== undefined) {
      if (guardado.subject === undefined) {
        guardado.subject = update.subject;
      } else if (guardado.subject !== update.subject) {
        if (avisar) {
          await enviar(
            avisoAccion({
              grupo: groupName,
              accion: `📝 Cambiaron el nombre del grupo.\n│ ▸ Antes: *${guardado.subject}*\n│ ▸ Ahora: *${update.subject}*`,
              icono: "📝",
              autorJid,
            }),
          );
        }
        guardado.subject = update.subject;
      }
    }

    if (update.desc !== undefined) {
      if (guardado.desc === undefined) {
        guardado.desc = update.desc;
      } else if (guardado.desc !== update.desc) {
        if (avisar) {
          await enviar(
            avisoAccion({
              grupo: groupName,
              accion: update.desc
                ? "📄 Cambiaron la descripción del grupo."
                : "🗑️ Borraron la descripción del grupo.",
              icono: "📄",
              autorJid,
            }),
          );
        }
        guardado.desc = update.desc;
      }
    }

    // Se guarda siempre: la comparación por campo ya evita repetir avisos.
    cache.set(groupId, guardado);
  } catch (error) {
    console.error("[GroupAvisos] Error:", error.message);
  }
}
