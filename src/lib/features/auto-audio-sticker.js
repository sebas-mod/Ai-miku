/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../data/database.js";

// Último sticker / foto / video visto en cada grupo (se combina solo cuando llega un audio)
const visuales = new Map();
const TTL_MS = 10 * 60 * 1000;
const CLAVES_ENVOLTORIO = new Set([
  "ephemeralMessage",
  "viewOnceMessage",
  "viewOnceMessageV2",
  "viewOnceMessageV2Extension",
  "documentWithCaptionMessage",
  "editedMessage",
]);

function tipoDelMensaje(m) {
  const msg = m?.message;
  if (!msg) return null;

  let clave = Object.keys(msg)[0];
  if (!clave) return null;

  let contenido = msg[clave];

  for (let i = 0; i < 5 && CLAVES_ENVOLTORIO.has(clave); i++) {
    const siguiente = contenido?.message;
    const siguienteClave = siguiente ? Object.keys(siguiente)[0] : null;
    if (!siguienteClave) break;

    clave = siguienteClave;
    contenido = siguiente[clave];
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

    const modulo = await import("../../../plugins/convert/convert-audiosticker.js").catch(
      () => null,
    );
    // El plugin puede exportar el handler como default o como named; soportamos ambos.
    const pluginHandler =
      typeof modulo?.default === "function"
        ? modulo.default
        : typeof modulo?.handler === "function"
          ? modulo.handler
          : null;
    if (typeof pluginHandler !== "function") return false;

    const visual = guardado.nodo;

    try {
      // 1) Prepara el sticker/foto en una sesión silenciosa (misma clave que el audio)
      visual.sender = m.sender;
      visual.quoted = null;

      await pluginHandler(visual, {
        sock,
        conn: sock,
        text: "",
        reply: async () => {},
        usedPrefix: ".",
        command: "audiosticker",
        silencioso: true,
      });

      const clave = `${m.chat}:${m.sender}`;
      if (!globalThis.__audioStickerSessions?.has(clave)) {
        await sock
          ?.sendMessage?.(
            m.chat,
            {
              text: "❌ No pude preparar el sticker o la foto para combinar con el audio (revisá que el video no pase de 25 segundos).",
            },
            { quoted: m },
          )
          .catch(() => {});
        return false;
      }

      // 2) Entrega el audio a esa sesión: el plugin arma y manda el sticker con sonido
      const beforeHook =
        typeof pluginHandler.before === "function"
          ? pluginHandler.before.bind(pluginHandler)
          : typeof modulo?.handleAudioStickerBefore === "function"
            ? modulo.handleAudioStickerBefore
            : null;

      if (beforeHook) {
        const hecho = await beforeHook(m, { sock, conn: sock, reply: async () => {} });
        return Boolean(hecho);
      }

      return false;
    } catch (error) {
      const detalle = error?.message || String(error);
      console.error("[AUTO AUDIO STICKER]", detalle);
      await sock
        ?.sendMessage?.(
          m.chat,
          { text: `❌ No pude hacer el sticker con sonido: ${detalle}` },
          { quoted: m },
        )
        .catch(() => {});
      return false;
    }
  } catch {
    return false;
  }
}

export { autoAudioStickerHandler };
