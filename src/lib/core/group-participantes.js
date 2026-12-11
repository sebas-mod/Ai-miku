/**
 * Avisos de ascensos y descensos de administradores en el grupo.
 * Muestra a quién le dieron o le quitaron admin y quién lo hizo.
 */
import config from "../../../config.js";
import { getDatabase } from "../data/database.js";
import { saluranCtx } from "./context.js";
import { numeroDe, avisoAccion } from "./aviso-grupo.js";

function jidDe(participante) {
  if (!participante) return "";
  if (typeof participante === "string") return participante;
  return participante.phoneNumber || participante.id || "";
}

function etiqueta(jid) {
  return `@${numeroDe(jid)}`;
}

export async function avisosDeParticipantes(update, sock) {
  try {
    if (global.sewaLeaving) return;
    if (global.isFetchingGroups) return;

    const groupId = update?.id;
    if (!groupId || !String(groupId).endsWith("@g.us")) return;

    const action = update?.action;
    if (action !== "promote" && action !== "demote") return;

    const db = getDatabase();
    const grupo = db.getGroup(groupId) || {};
    if (grupo.notifEventos === false) return;

    const lista = Array.isArray(update.participants)
      ? update.participants
      : update.participants
        ? [update.participants]
        : [];
    const objetivos = lista.map(jidDe).filter(Boolean);
    if (objetivos.length === 0) return;

    let groupName = groupId;
    try {
      const meta = await sock.groupMetadata(groupId);
      groupName = meta?.subject || groupId;
    } catch { }

    const autorJid = update.author || "";
    const esPromote = action === "promote";
    const quien = esPromote ? "Le dieron administrador a" : "Le quitaron administrador a";
    const varios = objetivos.length > 1;
    const accion = varios
      ? `${esPromote ? "👑 Les dieron administrador a" : "⬇️ Les quitaron administrador a"}\n│ ▸ ${objetivos.map(etiqueta).join("\n│ ▸ ")}`
      : `${esPromote ? "👑" : "⬇️"} ${quien} ${etiqueta(objetivos[0])}`;

    const aviso = avisoAccion({
      grupo: groupName,
      accion,
      icono: esPromote ? "👑" : "⬇️",
      autorJid,
    });

    const mentions = [...new Set([...objetivos, ...[autorJid].filter(Boolean)])];

    await sock.sendMessage(groupId, {
      text: aviso.texto,
      contextInfo: {
        ...saluranCtx(),
        mentionedJid: mentions,
      },
    });
  } catch (error) {
    console.error("[GroupParticipantes] Error:", error.message);
  }
}
