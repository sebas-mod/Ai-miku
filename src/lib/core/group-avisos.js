/**
 * Avisos de ajustes del grupo (cierre, apertura, información, nombre).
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
      update.subject !== undefined;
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
        guardado.restrict = update.restrict;
      }
    }

    if (update.subject !== undefined) {
      if (guardado.subject === undefined) {
        guardado.subject = update.subject;
      } else if (guardado.subject !== update.subject) {
        if (grupo.notifEventos === true) {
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

    // Se guarda siempre: la comparación por campo ya evita repetir avisos.
    cache.set(groupId, guardado);
  } catch (error) {
    console.error("[GroupAvisos] Error:", error.message);
  }
}
