import test from "node:test";
import assert from "node:assert/strict";
import { formatTextResponse, resolveResponseTarget } from "../src/lib/core/response-format.js";

const style = {
  enabled: true,
  document: { fileName: "Ai-Miku.txt", mimetype: "text/plain", captionMaxLength: 1000 },
  preview: {
    title: "Ai Miku",
    body: "Respuesta de Ai Miku",
    sourceUrl: "https://example.com/channel",
    thumbnailUrls: ["https://example.com/miku.jpg"],
    mediaType: 1,
    renderLargerThumbnail: true,
  },
};

test("transforma una respuesta de texto en documento con vista previa y mantiene menciones", () => {
  const mentions = ["5491112345678@s.whatsapp.net"];
  const payload = formatTextResponse(
    "5491112345678@s.whatsapp.net",
    { text: "Hola @5491112345678", mentions },
    style,
  );

  assert.ok(payload);
  assert.equal(payload.document.toString("utf8"), "Hola @5491112345678");
  assert.equal(payload.fileName, "Ai-Miku.txt");
  assert.equal(payload.caption, "Hola @5491112345678");
  assert.deepEqual(payload.contextInfo.mentionedJid, mentions);
  assert.equal(payload.contextInfo.externalAdReply.title, "Ai Miku");
  assert.equal(payload.contextInfo.externalAdReply.sourceUrl, "https://example.com/channel");
  assert.equal(payload.contextInfo.externalAdReply.thumbnailUrl, "https://example.com/miku.jpg");
});

test("conserva el texto completo en el documento y limita captions largos", () => {
  const text = "respuesta ".repeat(200);
  const payload = formatTextResponse("120@g.us", { text }, style);

  assert.equal(payload.document.toString("utf8"), text);
  assert.ok(Array.from(payload.caption).length <= 1000);
  assert.match(payload.caption, /respuesta completa en el documento/);
});

test("no transforma medios, payloads especiales, canales ni respuestas desactivadas", () => {
  assert.equal(formatTextResponse("120@g.us", { text: "hola", image: Buffer.from("x") }, style), null);
  assert.equal(formatTextResponse("120@g.us", { text: "hola", edit: { id: "1" } }, style), null);
  assert.equal(formatTextResponse("120363@example@newsletter", { text: "hola" }, style), null);
  assert.equal(formatTextResponse("120@g.us", { text: "hola" }, { ...style, enabled: false }), null);
});

test("responde en el JID del chat privado y conserva el JID del grupo", () => {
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
});

test("redirige un comando recibido en el chat propio del bot al owner configurado", () => {
  assert.equal(resolveResponseTarget({
    chat: "5491199999999@s.whatsapp.net",
    isGroup: false,
    fromMe: true,
    botJid: "5491199999999:12@s.whatsapp.net",
    ownerNumbers: ["5491112345678"],
  }), "5491112345678@s.whatsapp.net");
  assert.equal(resolveResponseTarget({
    chat: "5491199999999@s.whatsapp.net",
    isGroup: false,
    fromMe: true,
    botJid: "5491199999999@s.whatsapp.net",
    ownerNumbers: [],
  }), "5491199999999@s.whatsapp.net");
});
