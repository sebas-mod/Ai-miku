import test from "node:test";
import assert from "node:assert/strict";
import {
  buildImageDocumentPayload,
  formatImageDocumentResponse,
  resolveResponseTarget,
} from "../src/lib/core/reply-image-document.js";

test("construye el documento-imagen con el texto de respuesta como caption y el metadata configurado", () => {
  const image = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
  const payload = buildImageDocumentPayload({
    imageBuffer: image,
    mimetype: "image/jpeg",
    content: { text: "Respuesta de prueba", mentions: ["5491112345678@s.whatsapp.net"] },
    style: {
      fileName: "MIKU AI",
      captionFallback: "Searching for WhatsApp account in given range...",
      newsletterJid: "120363348355703366@newsletter",
      newsletterName: "⟬㋠⟭ 𝚱 𝐖𝚯𝐑𝐋𝐃 - 𝐃𝚵 𝐋𝐔 𝐗𝚵 ↦ 𝚻𝚵公𝕸『🔆』",
      forwardingScore: 999,
      serverMessageId: -1,
    },
  });

  assert.equal(payload.document, image);
  assert.equal(payload.fileName, "MIKU AI");
  assert.equal(payload.mimetype, "image/jpeg");
  assert.equal(payload.fileLength, String(image.length));
  assert.equal(payload.jpegThumbnail, image);
  assert.equal(payload.caption, "Respuesta de prueba");
  assert.deepEqual(payload.contextInfo.mentionedJid, ["5491112345678@s.whatsapp.net"]);
  assert.deepEqual(payload.contextInfo.forwardedNewsletterMessageInfo, {
    newsletterJid: "120363348355703366@newsletter",
    newsletterName: "⟬㋠⟭ 𝚱 𝐖𝚯𝐑𝐋𝐃 - 𝐃𝚵 𝐋𝐔 𝐗𝚵 ↦ 𝚻𝚵公𝕸『🔆』",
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

test("rota en orden por las tres URLs configuradas y conserva el nombre MIKU AI", async () => {
  const urls = [
    "https://cdn.zass.in/zFLFsfwwpp.jpg",
    "https://cdn.zass.in/u8bTvKoEIU.jpg",
    "https://cdn.zass.in/qbtVu6xcFn.jpg",
  ];
  const requested = [];
  const originalFetch = global.fetch;
  global.fetch = async (url) => {
    requested.push(String(url));
    return new Response(Buffer.from([0xff, 0xd8, 0xff, 0xd9]), {
      status: 200,
      headers: { "content-type": "image/jpeg" },
    });
  };
  try {
    const style = {
      enabled: true,
      imageUrls: urls,
      fileName: "MIKU AI",
      newsletterName: "MIKU AI",
      maxImageBytes: 1024,
    };
    const payloads = await Promise.all(urls.map(() =>
      formatImageDocumentResponse("5491112345678@s.whatsapp.net", { text: "respuesta" }, style),
    ));
    assert.deepEqual(requested, urls);
    assert.ok(payloads.every((payload) => payload.fileName === "MIKU AI"));
  } finally {
    global.fetch = originalFetch;
  }
});

test("mantiene privados y grupos en su chat y redirige el chat propio del bot al owner", () => {
  assert.equal(resolveResponseTarget({
    chat: "5491112345678@s.whatsapp.net",
    isGroup: false,
    fromMe: false,
    botJid: "5491199999999:4@s.whatsapp.net",
    ownerNumbers: ["5491112345678"],
  }), "5491112345678@s.whatsapp.net");
  assert.equal(resolveResponseTarget({
    chat: "120363000000000000@g.us",
    isGroup: true,
    fromMe: true,
    botJid: "5491199999999@s.whatsapp.net",
    ownerNumbers: ["5491112345678"],
  }), "120363000000000000@g.us");
  assert.equal(resolveResponseTarget({
    chat: "5491199999999@s.whatsapp.net",
    isGroup: false,
    fromMe: true,
    botJid: "5491199999999:12@s.whatsapp.net",
    ownerNumbers: ["5491112345678"],
  }), "5491112345678@s.whatsapp.net");
});
