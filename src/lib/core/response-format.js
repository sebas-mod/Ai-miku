import fs from "node:fs";
import path from "node:path";

const DEFAULT_DOCUMENT = {
  fileName: "AI MIKU.txt",
  mimetype: "text/plain",
  captionMaxLength: 1000,
};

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
  const name = String(value || DEFAULT_DOCUMENT.fileName)
    .replace(/[\\/\u0000-\u001f]/g, "-")
    .trim();
  return name || DEFAULT_DOCUMENT.fileName;
}

function jidUserNumber(value) {
  if (typeof value !== "string") return "";
  return value.trim().split("@")[0].split(":")[0].replace(/\D/g, "");
}

/** Furina envía al JID del chat; solo el chat propio del bot se redirige al owner configurado. */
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

export function loadResponseStyle(fallback = {}) {
  const fallbackDocument = fallback.document || {};
  const fallbackPreview = fallback.preview || {};
  const fallbackNewsletter = fallback.newsletter || {};

  let editable = {};
  const filePath = path.resolve(process.cwd(), "src/settings/response-style.json");
  try {
    editable = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.warn(`[response-style] No se pudo leer ${filePath}; se usarán los valores configurados: ${error.message}`);
    }
  }
  if (!editable || typeof editable !== "object" || Array.isArray(editable)) editable = {};

  const editableDocument = editable.document && typeof editable.document === "object"
    ? editable.document
    : {};
  const editablePreview = editable.preview && typeof editable.preview === "object"
    ? editable.preview
    : {};
  const editableNewsletter = editable.newsletter && typeof editable.newsletter === "object"
    ? editable.newsletter
    : {};

  const document = { ...editableDocument, ...fallbackDocument };
  const preview = { ...editablePreview, ...fallbackPreview };
  const newsletter = { ...editableNewsletter, ...fallbackNewsletter };
  const captionMaxLength = Number(document.captionMaxLength);
  const thumbnails = Array.isArray(preview.thumbnailUrls)
    ? preview.thumbnailUrls.filter(isHttpUrl)
    : [];
  const channelId = /^120\d+@newsletter$/.test(newsletter.id || "")
    ? newsletter.id
    : "";

  return {
    enabled: fallback.enabled !== undefined
      ? fallback.enabled !== false
      : editable.enabled !== false,
    forceDocumentReplies: fallback.forceDocumentReplies === true,
    document: {
      fileName: cleanFileName(document.fileName || DEFAULT_DOCUMENT.fileName),
      mimetype: String(document.mimetype || DEFAULT_DOCUMENT.mimetype),
      captionMaxLength: Number.isFinite(captionMaxLength) && captionMaxLength >= 100
        ? Math.min(Math.floor(captionMaxLength), 1024)
        : DEFAULT_DOCUMENT.captionMaxLength,
    },
    preview: {
      enabled: preview.enabled !== false,
      title: String(preview.title || "Ai Miku"),
      body: String(preview.body || "Respuesta de Ai Miku"),
      sourceUrl: isHttpUrl(preview.sourceUrl) ? preview.sourceUrl.trim() : "",
      thumbnailUrls: thumbnails,
      mediaType: Number(preview.mediaType) || 1,
      renderLargerThumbnail: preview.renderLargerThumbnail !== false,
    },
    newsletter: {
      enabled: newsletter.enabled !== false,
      id: channelId,
      name: String(newsletter.name || preview.title || "Ai Miku"),
    },
  };
}

function truncateCaption(text, maxLength) {
  const chars = Array.from(text);
  if (chars.length <= maxLength) return text;
  const marker = "… (respuesta completa en el documento)";
  return `${chars.slice(0, Math.max(1, maxLength - Array.from(marker).length)).join("")}${marker}`;
}

/** Convierte respuestas de texto simples en documentos con preview y atribución del canal. */
export function formatTextResponse(jid, content, style) {
  if (!style?.enabled || !jid || !content || typeof content !== "object") return null;
  if (!String(jid).endsWith("@s.whatsapp.net") && !String(jid).endsWith("@g.us") && !String(jid).endsWith("@lid")) return null;
  if (typeof content.text !== "string" || !content.text.trim()) return null;

  const allowedKeys = new Set(["text", "mentions", "contextInfo"]);
  if (Object.keys(content).some((key) => !allowedKeys.has(key))) return null;

  const text = content.text;
  const preview = style.preview || {};
  const thumbnails = Array.isArray(preview.thumbnailUrls)
    ? preview.thumbnailUrls.filter(isHttpUrl)
    : [];
  const thumbnailUrl = thumbnails.length
    ? thumbnails[Math.floor(Math.random() * thumbnails.length)]
    : undefined;
  const contextInfo = { ...(content.contextInfo || {}) };

  const channelId = style.newsletter?.id;
  if (
    style.newsletter?.enabled !== false &&
    typeof channelId === "string" &&
    /^120\d+@newsletter$/.test(channelId) &&
    !contextInfo.forwardedNewsletterMessageInfo
  ) {
    contextInfo.forwardingScore ??= 999;
    contextInfo.isForwarded ??= true;
    contextInfo.forwardedNewsletterMessageInfo = {
      newsletterJid: channelId,
      newsletterName: style.newsletter.name || "Ai Miku",
      serverMessageId: 127,
    };
  }

  const existingPreview = contextInfo.externalAdReply || {};
  if (preview.enabled !== false || Object.keys(existingPreview).length) {
    const externalAdReply = {
      ...existingPreview,
      title: preview.title || existingPreview.title || "Ai Miku",
      body: preview.body || existingPreview.body || "Respuesta de Ai Miku",
      mediaType: preview.mediaType || existingPreview.mediaType || 1,
      renderLargerThumbnail: preview.renderLargerThumbnail !== false,
      showAdAttribution: false,
    };
    if (isHttpUrl(preview.sourceUrl)) externalAdReply.sourceUrl = preview.sourceUrl;
    if (thumbnailUrl) externalAdReply.thumbnailUrl = thumbnailUrl;
    contextInfo.externalAdReply = externalAdReply;
  }

  const mentions = Array.isArray(content.mentions) ? content.mentions : contextInfo.mentionedJid;
  if (Array.isArray(mentions) && mentions.length) contextInfo.mentionedJid = mentions;

  return {
    document: Buffer.from(text, "utf8"),
    fileName: style.document?.fileName || DEFAULT_DOCUMENT.fileName,
    mimetype: style.document?.mimetype || DEFAULT_DOCUMENT.mimetype,
    caption: truncateCaption(text, style.document?.captionMaxLength || DEFAULT_DOCUMENT.captionMaxLength),
    contextInfo,
  };
}

export default { loadResponseStyle, formatTextResponse };
