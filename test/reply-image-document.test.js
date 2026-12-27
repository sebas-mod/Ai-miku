import test from "node:test";
import assert from "node:assert/strict";
import { buildImageDocumentPayload } from "../src/lib/core/reply-image-document.js";

test("construye el documento-imagen con el texto de respuesta como caption y el metadata del ejemplo", () => {
  const image = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
  const payload = buildImageDocumentPayload({
    imageBuffer: image,
    mimetype: "image/jpeg",
    content: { text: "Respuesta de prueba", mentions: ["5491112345678@s.whatsapp.net"] },
    style: {
      fileName: "GAWR GURA OFC 🦈",
      captionFallback: "Searching for WhatsApp account in given range...",
      newsletterJid: "120363399729727124@newsletter",
      newsletterName: "GAWR GURA OFC 🦈",
      forwardingScore: 999,
      serverMessageId: -1,
    },
  });

  assert.equal(payload.document, image);
  assert.equal(payload.fileName, "GAWR GURA OFC 🦈");
  assert.equal(payload.mimetype, "image/jpeg");
  assert.equal(payload.fileLength, String(image.length));
  assert.equal(payload.jpegThumbnail, image);
  assert.equal(payload.caption, "Respuesta de prueba");
  assert.deepEqual(payload.contextInfo.mentionedJid, ["5491112345678@s.whatsapp.net"]);
  assert.deepEqual(payload.contextInfo.forwardedNewsletterMessageInfo, {
    newsletterJid: "120363399729727124@newsletter",
    newsletterName: "GAWR GURA OFC 🦈",
    serverMessageId: -1,
  });
});

test("usa el caption de respaldo si la respuesta viene vacía y rechaza buffers vacíos", () => {
  const payload = buildImageDocumentPayload({
    imageBuffer: Buffer.from([1]),
    content: { text: "" },
    style: { captionFallback: "Searching for WhatsApp account in given range..." },
  });
  assert.equal(payload.caption, "Searching for WhatsApp account in given range...");
  assert.throws(() => buildImageDocumentPayload({ imageBuffer: Buffer.alloc(0) }), /Buffer de imagen/);
});
