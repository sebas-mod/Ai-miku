/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../data/database.js";

// Último sticker / foto / video visto en cada grupo (se descarga solo cuando llega un audio)
const visuales = new Map();
const TTL_MS = 10 * 60 * 1000;

function tipoDelMensaje(m) {
  const msg = m?.message;
  if (!msg) return null;

  const clave = Object.keys(msg)[0];
  if (!clave) return null;

  const contenido = msg[clave];

  if (
    clave === "viewOnceMessage" ||
    clave === "viewOnceMessageV2" ||
    clave === "viewOnceMessageV2Extension"
  ) {
    return Object.keys(contenido?.message || {})[0] || null;
  }

  if (
    clave === "documentMessage" &&
    /audio|ogg|opus|mp3|m4a|aac/i.test(contenido?.mimetype || "")
  ) {
    return "audioMessage";
  }

  return clave;
}

/**
 * Se ejecuta en cada mensaje de grupo (desde el hook de autosticker).
 * Trabaja con el mismo interruptor que la auto-descarga: .autodl on
 * - Guarda el último sticker/foto/video del grupo.
 * - Cuando llega un audio, arma el sticker con sonido usando el plugin .audiosticker.
 */
async function autoAudioStickerHandler(m, sock) {
  try {
    if (!m?.isGroup) return false;
    if (m.fromMe) return false;
    if (m.isCommand) return false;

    const db = getDatabase();
    const groupData = db.getGroup(m.chat) || {};
    if (!groupData.autodl) return false;

    const tipo = tipoDelMensaje(m);
    if (!tipo) return false;

    if (
      tipo === "stickerMessage" ||
      tipo === "imageMessage" ||
      tipo === "videoMessage"
    ) {
      visuales.set(m.chat, { nodo: m, at: Date.now() });
      return false;
    }

    if (tipo !== "audioMessage") return false;

    const guardado = visuales.get(m.chat);
    if (!guardado) return false;
    if (Date.now() - guardado.at > TTL_MS) {
      visuales.delete(m.chat);
      return false;
    }

    // Se borra antes de procesar para no repetir con un segundo audio
    visuales.delete(m.chat);

    const modulo = await import("../../../plugins/convert/audiosticker.js").catch(
      () => null,
    );
    if (!modulo?.handler) return false;

    const visual = guardado.nodo;
    const citadoOriginal = visual.quoted;
    visual.quoted = m;

    try {
      m.react?.("⏳");
      await modulo.handler(visual, {
        sock,
        conn: sock,
        text: "",
        usedPrefix: ".",
        command: "audiosticker",
      });
    } finally {
      visual.quoted = citadoOriginal;
    }

    return true;
  } catch {
    return false;
  }
}

export { autoAudioStickerHandler };
