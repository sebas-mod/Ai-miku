/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import config from "../../../config.js";
import { getDatabase } from "../data/database.js";
import { logger } from "../core/logger.js";
import { sendInteractive } from "../core/buttons.js";
import {
  downloadFromMsg,
  subirUno,
  extensionDe,
} from "../../../plugins/convert/convert-tourl.js";

// Cola por grupo: junta los enlaces de todas las imágenes y los manda
// juntos cuando terminan de subirse (sin límite de imágenes).
const colas = new Map();
const ESPERA_MS = 2500;
const MAX_TEXTO = 60000;

function colaDe(chat) {
  let cola = colas.get(chat);
  if (!cola) {
    cola = { grupos: [], pendientes: 0, fallidas: 0, timer: null };
    colas.set(chat, cola);
  }
  return cola;
}

async function procesar(m, sock, chat, cola) {
  try {
    const media = await downloadFromMsg(m, sock);
    if (!media || !media.buffer?.length) throw new Error("No se pudo leer el archivo.");
    const esVideo = String(media.mime || "").startsWith("video");
    const ext = extensionDe(media.mime);
    const enlace = await subirUno(
      media.buffer,
      `miku_${Date.now()}.${ext}`,
      media.mime || (esVideo ? "video/mp4" : "image/jpeg"),
    );
    enlace.tipo = esVideo ? "video" : "imagen";
    cola.grupos.push([enlace]);
    try { await m.react("✅"); } catch { }
  } catch (e) {
    cola.fallidas += 1;
    logger.error("AutoTourl", e?.message || String(e));
    try { await m.react("❌"); } catch { }
  } finally {
    cola.pendientes -= 1;
    if (cola.pendientes <= 0) programarEnvio(sock, chat, cola);
  }
}

function programarEnvio(sock, chat, cola) {
  if (cola.timer) clearTimeout(cola.timer);
  cola.timer = setTimeout(() => {
    cola.timer = null;
    if (cola.pendientes > 0) return;
    enviarLista(sock, chat, cola).catch((e) => {
      logger.error("AutoTourl", e?.message || String(e));
    });
  }, ESPERA_MS);
  if (typeof cola.timer.unref === "function") cola.timer.unref();
}

function armarTexto(cola) {
  const grupos = cola.grupos;
  const total = grupos.reduce((n, g) => n + g.length, 0);
  let txt = `🔗 *MEDIA SUBIDA A URL*\n\n`;
  txt += `• *Archivos:* ${grupos.length}\n`;
  txt += `• *Enlaces:* ${total}\n`;
  if (cola.fallidas > 0) txt += `• *Fallidas:* ${cola.fallidas}\n`;
  txt += `\n`;
  grupos.forEach((enlaces, i) => {
    const esVideo = enlaces[0]?.tipo === "video";
    const emoji = esVideo ? "🎬" : "🖼️";
    const tipo = esVideo ? "Video" : "Imagen";
    txt += `${emoji} *${tipo} ${i + 1}*\n`;
    txt += enlaces.map((e) => `• *${e.servidor}*: ${e.url}`).join("\n");
    txt += `\n\n`;
  });
  txt += `> 🌸 _${config.bot?.name || "Ai Miku"} subió el media automáticamente._`;
  return txt;
}

function partirTexto(txt) {
  if (txt.length <= MAX_TEXTO) return [txt];
  const partes = [];
  let actual = "";
  for (const linea of txt.split("\n")) {
    if ((actual + linea + "\n").length > MAX_TEXTO) {
      if (actual) partes.push(actual.trimEnd());
      actual = "";
    }
    actual += linea + "\n";
  }
  if (actual.trim()) partes.push(actual.trimEnd());
  return partes;
}

async function enviarLista(sock, chat, cola) {
  const grupos = cola.grupos;
  const fallidas = cola.fallidas;
  cola.grupos = [];
  cola.fallidas = 0;

  const texto = armarTexto({ grupos, fallidas });
  const partes = partirTexto(texto);
  const todosLosUrls = grupos
    .flatMap((enlaces) => enlaces.map((e) => e.url))
    .join("\n");
  const botonCopiar = {
    type: "copy",
    text: "📋 Copiar toda la lista",
    code: todosLosUrls,
  };

  if (partes.length === 1) {
    try {
      return await sendInteractive(sock, chat, {
        title: "🔗 Media subida a URL",
        text: texto,
        footer: "Toca el botón para copiar todos los enlaces",
        buttons: [botonCopiar],
      });
    } catch {
      return await sock.sendMessage(chat, { text: texto });
    }
  }

  // Lista muy larga: se manda en varias partes y al final el botón para copiar todo.
  for (const parte of partes) {
    await sock.sendMessage(chat, { text: parte });
  }
  try {
    return await sendInteractive(sock, chat, {
      title: "📋 Copiar toda la lista",
      text: `🔗 *TOTAL DE ENLACES:* ${grupos.reduce((n, g) => n + g.length, 0)}\n\n_Toca el botón para copiar todos los enlaces juntos._`,
      footer: "Lista completa de enlaces",
      buttons: [botonCopiar],
    });
  } catch {
    return await sock.sendMessage(chat, { text: todosLosUrls });
  }
}

async function handleAutoTourl(m, sock) {
  try {
    if (!m || !m.isGroup) return false;
    if (m.isCommand) return false;
    if (m.fromMe === true) return false;

    const db = getDatabase();
    const grupo = db.getGroup(m.chat) || {};
    if (grupo.autotourl !== true) return false;
    if (!m.isImage && !m.isVideo) return false;

    const cola = colaDe(m.chat);
    cola.pendientes += 1;
    if (cola.timer) {
      clearTimeout(cola.timer);
      cola.timer = null;
    }

    try { m.react("⏳").catch(() => { }); } catch { }
    procesar(m, sock, m.chat, cola).catch(() => { });
    return true;
  } catch {
    return false;
  }
}

export { handleAutoTourl };
