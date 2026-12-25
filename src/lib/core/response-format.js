import fs from "node:fs";
import path from "node:path";

const DEFAULT_DOCUMENT = {
  fileName: "Ai-Miku.txt",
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

export function loadResponseStyle(fallback = {}) {
  const fallbackPreview = fallback.preview || {};
  const fallbackNewsletter = fallback.newsletter || {};
  const defaults = {
    enabled: true,
    document: { ...DEFAULT_DOCUMENT },
    preview: {
      title: String(fallbackPreview.title || "Ai Miku"),
      body: String(fallbackPreview.body || "Respuesta de Ai Miku"),
      sourceUrl: isHttpUrl(fallbackPreview.sourceUrl) ? fallbackPreview.sourceUrl : "",
      thumbnailUrls: Array.isArray(fallbackPreview.thumbnailUrls)
        ? fallbackPreview.thumbnailUrls.filter(isHttpUrl)
        : [],
      mediaType: 1,
      renderLargerThumbnail: true,
    },
    newsletter: {
      id: /^120\d+@newsletter$/.test(fallbackNewsletter.id || "")
        ? fallbackNewsletter.id
        : "",
      name: String(fallbackNewsletter.name || fallbackPreview.title || "Ai Miku"),
    },
  };

  let editable = {};
  const filePath = path.resolve(process.cwd(), "src/settings/response-style.json");
  try {
    editable = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.warn(`[response-style] No se pudo leer ${filePath}; se usarán los valores predeterminados: ${error.message}`);
    }
  }

  if (!editable || typeof editable !== "object" || Array.isArray(editable)) editable = {};
  const document = editable.document && typeof editable.document === "object"
    ? editable.document
    : {};
  const preview = editable.preview && typeof editable.preview === "object"
    ? editable.preview
    : {};
  const thumbnails = Array.isArray(preview.thumbnailUrls)
    ? preview.thumbnailUrls.filter(isHttpUrl)
    : defaults.preview.thumbnailUrls;
  const captionMaxLength = Number(document.captionMaxLength);

  return {
    enabled: editable.enabled !== false,
    document: {
      fileName: cleanFileName(document.fileName || defaults.document.fileName),
      mimetype: String(document.mimetype || defaults.document.mimetype),
      captionMaxLength: Number.isFinite(captionMaxLength) && captionMaxLength >= 100
        ? Math.min(Math.floor(captionMaxLength), 1024)
        : defaults.document.captionMaxLength,
    },
    preview: {
      title: String(preview.title || defaults.preview.title),
      body: String(preview.body || defaults.preview.body),
      sourceUrl: isHttpUrl(preview.sourceUrl)
        ? preview.sourceUrl.trim()
        : defaults.preview.sourceUrl,
      thumbnailUrls: thumbnails,
      mediaType: Number(preview.mediaType) || 1,
      renderLargerThumbnail: preview.renderLargerThumbnail !== false,
    },
    newsletter: defaults.newsletter,
  };
}

function truncateCaption(text, maxLength) {
  const chars = Array.from(text);
  if (chars.length <= maxLength) return text;
  const marker = "… (respuesta completa en el documento)";
  return `${chars.slice(0, Math.max(1, maxLength - Array.from(marker).length)).join("")}${marker}`;
}

/** Devuelve un payload de documento si el contenido es una respuesta de texto simple. */
export function formatTextResponse(jid, content, style) {
  if (!style?.enabled || !jid || !content || typeof content !== "object") return null;
  if (!String(jid).endsWith("@s.whatsapp.net") && !String(jid).endsWith("@g.us") && !String(jid).endsWith("@lid")) return null;
  if (typeof content.text !== "string" || !content.text.trim()) return null;

  // Solo transformar mensajes de texto: medios, botones, ediciones, borrados,
  // reacciones y demás payloads especiales permanecen intactos.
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
