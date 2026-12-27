const imageCache = new Map();
const DEFAULT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
let imageUrlCursor = 0;

function isHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function cleanFileName(value) {
  return String(value || "MIKU AI")
    .replace(/[\\/\u0000-\u001f]/g, "-")
    .trim() || "MIKU AI";
}

function getImageUrlCandidates(style) {
  const configured = Array.isArray(style.imageUrls) ? style.imageUrls : [style.imageUrl];
  const urls = configured.filter(isHttpUrl);
  if (!urls.length) throw new Error("No hay URLs de imagen HTTP(S) válidas configuradas");
  const start = imageUrlCursor++ % urls.length;
  return [...urls.slice(start), ...urls.slice(0, start)];
}

function jidUserNumber(value) {
  if (typeof value !== "string") return "";
  return value.trim().split("@")[0].split(":")[0].replace(/\D/g, "");
}

/** Mantiene el chat de destino; redirige solo el chat propio del bot al owner configurado. */
export function resolveResponseTarget({
  chat,
  isGroup = false,
  fromMe = false,
  botJid = "",
  ownerNumbers = [],
  routeOwnPrivateChatToOwner = true,
} = {}) {
  if (!chat || isGroup || !fromMe || !routeOwnPrivateChatToOwner) return chat;
  const chatNumber = jidUserNumber(chat);
  const botNumber = jidUserNumber(botJid);
  if (!chatNumber || !botNumber || chatNumber !== botNumber) return chat;

  const owners = Array.isArray(ownerNumbers) ? ownerNumbers : [ownerNumbers];
  const ownerNumber = owners.map(jidUserNumber).find(Boolean);
  return ownerNumber ? `${ownerNumber}@s.whatsapp.net` : chat;
}

export function buildImageDocumentPayload({
  imageBuffer,
  mimetype = "image/jpeg",
  content = {},
  style = {},
} = {}) {
  if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length === 0) {
    throw new TypeError("La miniatura debe ser un Buffer de imagen no vacío");
  }

  const caption = typeof content.text === "string" && content.text.length
    ? content.text
    : String(style.captionFallback || "Searching for WhatsApp account in given range...");
  const contextInfo = { ...(content.contextInfo || {}) };
  const mentions = Array.isArray(content.mentions)
    ? content.mentions
    : contextInfo.mentionedJid;
  if (Array.isArray(mentions) && mentions.length) contextInfo.mentionedJid = mentions;

  const newsletterJid = style.newsletterJid;
  if (typeof newsletterJid === "string" && /^120\d+@newsletter$/.test(newsletterJid)) {
    contextInfo.forwardingScore = style.forwardingScore ?? 999;
    contextInfo.isForwarded = true;
    contextInfo.forwardedNewsletterMessageInfo = {
      newsletterJid,
      newsletterName: String(style.newsletterName || "MIKU AI"),
      serverMessageId: Number.isInteger(style.serverMessageId)
        ? style.serverMessageId
        : -1,
    };
  }

  return {
    document: imageBuffer,
    fileName: cleanFileName(style.fileName),
    mimetype: ALLOWED_IMAGE_TYPES.has(mimetype) ? mimetype : "image/jpeg",
    // The sample advertises an artificial 1.1-TB size; use the real payload length
    // so WhatsApp receives consistent media metadata.
    fileLength: String(imageBuffer.length),
    jpegThumbnail: imageBuffer,
    caption,
    contextInfo,
  };
}

async function fetchImage(url, maxBytes) {
  if (!isHttpUrl(url)) throw new Error("La URL de miniatura no es HTTP(S) válida");
  const cached = imageCache.get(url);
  if (cached) return cached;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status} al obtener la miniatura`);

    const declaredLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new Error(`La miniatura excede el máximo de ${maxBytes} bytes`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.length || buffer.length > maxBytes) {
      throw new Error(`Tamaño de miniatura no válido (${buffer.length} bytes)`);
    }
    const responseType = String(response.headers.get("content-type") || "")
      .split(";")[0].trim().toLowerCase();
    const mimetype = ALLOWED_IMAGE_TYPES.has(responseType) ? responseType : "image/jpeg";
    const result = { buffer, mimetype };
    imageCache.set(url, result);
    return result;
  } finally {
    clearTimeout(timeout);
  }
}

/** Convierte solo respuestas simples de texto en el documento-imagen del ejemplo. */
export async function formatImageDocumentResponse(jid, content, style) {
  if (style?.enabled !== true || !jid || !content || typeof content !== "object") return null;
  if (!String(jid).endsWith("@s.whatsapp.net") && !String(jid).endsWith("@g.us") && !String(jid).endsWith("@lid")) return null;
  if (typeof content.text !== "string" || !content.text.trim()) return null;

  const allowedKeys = new Set(["text", "mentions", "contextInfo"]);
  if (Object.keys(content).some((key) => !allowedKeys.has(key))) return null;

  try {
    const maxBytes = Number.isFinite(Number(style.maxImageBytes)) && Number(style.maxImageBytes) > 0
      ? Math.floor(Number(style.maxImageBytes))
      : DEFAULT_MAX_IMAGE_BYTES;
    let image;
    let lastError;
    for (const imageUrl of getImageUrlCandidates(style)) {
      try {
        image = await fetchImage(imageUrl, maxBytes);
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (!image) throw lastError || new Error("No se pudo obtener ninguna imagen configurada");
    return buildImageDocumentPayload({ imageBuffer: image.buffer, mimetype: image.mimetype, content, style });
  } catch (error) {
    console.warn(`[reply-image-document] No se pudo cargar la miniatura: ${error.message}`);
    return null;
  }
}

export default { buildImageDocumentPayload, formatImageDocumentResponse };
