/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import * as baileys from "@rexxhayanasi/elaina-baileys";
import { randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import config from "../../config.js";

const {
  prepareWAMessageMedia,
  proto,
  downloadMediaMessage,
  downloadContentFromMessage,
} = baileys;

const pluginConfig = {
  name: "sticker2",
  alias: ["s2", "stiker2"],
  category: "sticker",
  description:
    "Crea stickers con sonido (imágenes, videos y audios de hasta 25 segundos)",
  usage: ".s2 [pack|autor]",
  example: ".s2\n.sticker2\n.s2 Miku|Arthazy",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

const execFileAsync = promisify(execFile);

// Usa el ffmpeg que viene con el bot y, si no está, el del sistema.
let FFMPEG = "ffmpeg";
try {
  FFMPEG =
    createRequire(import.meta.url)("@ffmpeg-installer/ffmpeg").path || "ffmpeg";
} catch {}

const MAX_DURATION = 25;
const SESSION_SECONDS = 60;

// La sesión se guarda en el mismo mapa global que usa el bot para capturar el
// audio que llega mientras la sesión está abierta.
if (!globalThis.__audioStickerSessions) {
  globalThis.__audioStickerSessions = new Map();
}
const sessions = globalThis.__audioStickerSessions;

function patchProtoInstance(p) {
  const M = p?.Message;
  if (!M || M.__audioStickerPatchedV3) return;

  if (M.StickerMessage) {
    const prevStickerEncode = M.StickerMessage.encode;
    M.StickerMessage.encode = function (message, writer) {
      const audio = message?.audioMessage;
      if (
        audio &&
        Object.prototype.hasOwnProperty.call(message, "audioMessage")
      ) {
        delete message.audioMessage;
      }
      const w = prevStickerEncode.call(this, message, writer);
      if (audio && M.AudioMessage) {
        message.audioMessage = audio;
        M.AudioMessage.encode(audio, w.uint32(210).fork()).ldelim();
      }
      return w;
    };

    if (typeof M.StickerMessage.fromObject === "function") {
      const prevStickerFromObj = M.StickerMessage.fromObject;
      M.StickerMessage.fromObject = function (object) {
        const msg = prevStickerFromObj.call(this, object);
        if (object?.audioMessage) {
          msg.audioMessage = M.AudioMessage?.fromObject
            ? M.AudioMessage.fromObject(object.audioMessage)
            : object.audioMessage;
        }
        return msg;
      };
    }
  }

  const prevMsgEncode = M.encode;
  M.encode = function (message, writer) {
    const asm = message?.audioStickerMessage;
    if (asm) {
      if (Object.prototype.hasOwnProperty.call(message, "stickerMessage")) {
        delete message.stickerMessage;
      }
      if (
        Object.prototype.hasOwnProperty.call(message, "audioStickerMessage")
      ) {
        delete message.audioStickerMessage;
      }
    }
    const w = prevMsgEncode.call(this, message, writer);
    if (asm && M.FutureProofMessage) {
      message.audioStickerMessage = asm;
      M.FutureProofMessage.encode(asm, w.uint32(1074).fork()).ldelim();
    }
    return w;
  };

  if (typeof M.fromObject === "function") {
    const prevMsgFromObj = M.fromObject;
    M.fromObject = function (object) {
      const msg = prevMsgFromObj.call(this, object);
      if (object?.audioStickerMessage) {
        const inner =
          object.audioStickerMessage.message || object.audioStickerMessage;
        if (
          inner?.stickerMessage &&
          object.audioStickerMessage.message?.stickerMessage?.audioMessage
        ) {
          inner.stickerMessage.audioMessage =
            object.audioStickerMessage.message.stickerMessage.audioMessage;
        }
        msg.audioStickerMessage = { message: inner };
        delete msg.stickerMessage;
        if (inner) {
          Object.setPrototypeOf(msg, inner);
        }
      }
      return msg;
    };
  }

  M.__audioStickerPatchedV3 = true;
}

function ensurePatched() {
  patchProtoInstance(proto);
  if (baileys?.default?.proto) patchProtoInstance(baileys.default.proto);
}

function sessionKey(m) {
  return `${m.chat}:${m.sender}`;
}

function clearSession(key) {
  const existing = sessions.get(key);
  if (existing?.timer) clearTimeout(existing.timer);
  sessions.delete(key);
}

function unwrapMessageContainer(raw) {
  let cur = raw;
  for (let i = 0; i < 6 && cur; i++) {
    const next =
      cur.ephemeralMessage?.message ||
      cur.viewOnceMessageV2?.message ||
      cur.viewOnceMessageV2Extension?.message ||
      cur.viewOnceMessage?.message ||
      cur.documentWithCaptionMessage?.message ||
      cur.editedMessage?.message;
    if (!next) break;
    cur = next;
  }
  return cur || {};
}

function detectMedia(node) {
  if (!node) {
    return { kind: null, mime: "", seconds: 0, mediaObj: null, dlType: null };
  }

  const container = unwrapMessageContainer(
    node.message || node.fakeObj?.message || node.raw?.message || {}
  );

  const mtype =
    node.mtype ||
    node.type ||
    Object.keys(container).find((k) =>
      /imageMessage|videoMessage|stickerMessage|audioMessage|documentMessage/i.test(
        k
      )
    ) ||
    "";

  const directMsg =
    node.msg &&
    typeof node.msg === "object" &&
    (node.msg.mediaKey || node.msg.url || node.msg.directPath || node.msg.mimetype)
      ? node.msg
      : null;

  const mediaObj =
    directMsg ||
    container[mtype] ||
    container.videoMessage ||
    container.imageMessage ||
    container.stickerMessage ||
    container.audioMessage ||
    container.documentMessage ||
    (node.mediaKey || node.url || node.directPath ? node : null);

  const mime = String(node.mimetype || mediaObj?.mimetype || "").toLowerCase();
  const seconds = Number(
    mediaObj?.seconds || node.seconds || node.msg?.seconds || 0
  );

  if (/video/i.test(mime) || /videoMessage/i.test(mtype)) {
    return {
      kind: "video",
      mime: mime || "video/mp4",
      seconds,
      mediaObj,
      dlType: /documentMessage/i.test(mtype) ? "document" : "video",
    };
  }

  if (/webp/i.test(mime) || /stickerMessage/i.test(mtype)) {
    return {
      kind: "webp",
      mime: "image/webp",
      seconds,
      isAnimated: Boolean(mediaObj?.isAnimated),
      mediaObj,
      dlType: "sticker",
    };
  }

  if (/image/i.test(mime) || /imageMessage/i.test(mtype)) {
    return {
      kind: "image",
      mime: mime || "image/jpeg",
      seconds: 0,
      mediaObj,
      dlType: /documentMessage/i.test(mtype) ? "document" : "image",
    };
  }

  if (
    /audio|ogg|opus|mpeg|mp3|wav|m4a|aac/i.test(mime) ||
    /audioMessage/i.test(mtype)
  ) {
    return {
      kind: "audio",
      mime: mime || "audio/mpeg",
      seconds,
      mediaObj,
      dlType: /documentMessage/i.test(mtype) ? "document" : "audio",
    };
  }

  return { kind: null, mime: "", seconds: 0, mediaObj: null, dlType: null };
}

async function downloadBuffer(node, info, client) {
  if (!node) return null;

  if (
    info?.mediaObj &&
    info?.dlType &&
    (info.mediaObj.mediaKey || info.mediaObj.directPath || info.mediaObj.url)
  ) {
    try {
      const stream = await downloadContentFromMessage(info.mediaObj, info.dlType);
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      const buf = Buffer.concat(chunks);
      if (buf.length) return buf;
    } catch {}
  }

  if (node.fakeObj?.message || node.raw?.message || node.message) {
    try {
      const msgObj = node.fakeObj?.message
        ? node.fakeObj
        : node.raw?.message
          ? node.raw
          : node;
      const buf = await downloadMediaMessage(
        msgObj,
        "buffer",
        {},
        {
          logger: { info: () => {}, error: () => {}, warn: () => {} },
          reuploadRequest: client?.updateMediaMessage,
        }
      );
      if (buf?.length) return buf;
    } catch {}
  }

  if (info?.mediaObj && info?.dlType) {
    try {
      const synthetic = {
        key: node.key || { remoteJid: node.chat || "status@broadcast", id: "0" },
        message: { [`${info.dlType}Message`]: info.mediaObj },
      };
      const buf = await downloadMediaMessage(
        synthetic,
        "buffer",
        {},
        {
          logger: { info: () => {}, error: () => {}, warn: () => {} },
          reuploadRequest: client?.updateMediaMessage,
        }
      );
      if (buf?.length) return buf;
    } catch {}
  }

  if (typeof node.download === "function") {
    try {
      const buf = await node.download();
      if (buf?.length) return buf;
    } catch {}
  }

  return null;
}

function buildExifPayload(packname, author) {
  const json = {
    "sticker-pack-id": "com.aimiku.assistant.sticker2",
    "sticker-pack-name": String(packname ?? ""),
    "sticker-pack-publisher": String(author ?? ""),
    emojis: ["🔊"],
  };
  const exifAttr = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
    0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
  ]);
  const jsonBuff = Buffer.from(JSON.stringify(json), "utf-8");
  const exif = Buffer.concat([exifAttr, jsonBuff]);
  exif.writeUIntLE(jsonBuff.length, 14, 4);
  return exif;
}

function injectExifRiffFallback(webpBuffer, exifData) {
  if (
    !Buffer.isBuffer(webpBuffer) ||
    webpBuffer.length < 16 ||
    webpBuffer.toString("ascii", 0, 4) !== "RIFF" ||
    webpBuffer.toString("ascii", 8, 12) !== "WEBP"
  ) {
    return webpBuffer;
  }

  const chunks = [];
  let offset = 12;
  let hasVp8x = false;
  let isAnim = false;

  while (offset + 8 <= webpBuffer.length) {
    const id = webpBuffer.toString("ascii", offset, offset + 4);
    const size = webpBuffer.readUInt32LE(offset + 4);
    const padded = size + (size % 2);
    const end = Math.min(webpBuffer.length, offset + 8 + padded);
    const rawChunk = Buffer.from(webpBuffer.subarray(offset, end));

    if (id === "VP8X") hasVp8x = true;
    if (id === "ANIM" || id === "ANMF") isAnim = true;
    if (id !== "EXIF") chunks.push({ id, rawChunk });

    offset = end;
  }

  if (!hasVp8x) {
    const vp8x = Buffer.alloc(18);
    vp8x.write("VP8X", 0, 4, "ascii");
    vp8x.writeUInt32LE(10, 4);
    vp8x[8] = 0x18;
    vp8x.writeUIntLE(511, 12, 3);
    vp8x.writeUIntLE(511, 15, 3);
    chunks.unshift({ id: "VP8X", rawChunk: vp8x });
  } else {
    const vp8xEntry = chunks.find((c) => c.id === "VP8X");
    if (vp8xEntry && vp8xEntry.rawChunk.length >= 18) {
      vp8xEntry.rawChunk[8] |= 0x08;
      if (isAnim) vp8xEntry.rawChunk[8] |= 0x02;
    }
  }

  const padByte =
    exifData.length % 2 === 1 ? Buffer.from([0x00]) : Buffer.alloc(0);
  const exifHeader = Buffer.alloc(8);
  exifHeader.write("EXIF", 0, 4, "ascii");
  exifHeader.writeUInt32LE(exifData.length, 4);
  chunks.push({
    id: "EXIF",
    rawChunk: Buffer.concat([exifHeader, exifData, padByte]),
  });

  const body = Buffer.concat(chunks.map((c) => c.rawChunk));
  const header = Buffer.alloc(12);
  header.write("RIFF", 0, 4, "ascii");
  header.writeUInt32LE(body.length + 4, 4);
  header.write("WEBP", 8, 4, "ascii");

  return Buffer.concat([header, body]);
}

async function addStickerExif(webpBuffer, packname, author) {
  const exifData = buildExifPayload(packname, author);
  try {
    const webpMod = await import("node-webpmux");
    const WebpImage = webpMod.default?.Image || webpMod.Image || webpMod.default;
    if (WebpImage) {
      const img = new WebpImage();
      await img.load(webpBuffer);
      img.exif = exifData;
      return await img.save(null);
    }
  } catch {}
  return injectExifRiffFallback(webpBuffer, exifData);
}

function isAnimatedWebp(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) return false;
  if (
    buffer.toString("ascii", 12, 16) === "VP8X" &&
    (buffer[20] & 0x02) !== 0
  ) {
    return true;
  }
  return buffer.includes(Buffer.from("ANIM"));
}

async function convertVideoToWebp(buffer) {
  const id = randomBytes(6).toString("hex");
  const inPath = path.join(os.tmpdir(), `s2_vid_${id}.mp4`);
  const outPath = path.join(os.tmpdir(), `s2_out_${id}.webp`);

  const encodeAttempt = async (fps, qv) => {
    await execFileAsync(FFMPEG, [
      "-y",
      "-i", inPath,
      "-t", String(MAX_DURATION),
      "-filter_complex",
      `[0:v]fps=${fps},split=2[bgv][fgv];` +
        `[bgv]scale=512:512:force_original_aspect_ratio=increase,crop=512:512,gblur=sigma=18,eq=brightness=-0.08[bg];` +
        `[fgv]scale=512:512:force_original_aspect_ratio=decrease[fg];` +
        `[bg][fg]overlay=(W-w)/2:(H-h)/2:format=auto,format=rgba,setsar=1[outv]`,
      "-map", "[outv]",
      "-c:v", "libwebp",
      "-lossless", "0",
      "-compression_level", "6",
      "-q:v", String(qv),
      "-loop", "0",
      "-preset", "picture",
      "-an",
      "-vsync", "0",
      outPath,
    ]);
    return await fs.readFile(outPath);
  };

  try {
    await fs.writeFile(inPath, buffer);

    const profiles = [
      [10, 50],
      [8, 36],
      [6, 24],
      [5, 16],
    ];

    let webp = null;
    for (const [fps, qv] of profiles) {
      webp = await encodeAttempt(fps, qv);
      if (webp.length <= 880 * 1024) break;
    }
    return webp;
  } finally {
    await fs.unlink(inPath).catch(() => {});
    await fs.unlink(outPath).catch(() => {});
  }
}

async function convertImageToWebp(buffer) {
  try {
    const sharp = (await import("sharp")).default;
    return await sharp(buffer, { animated: true })
      .rotate()
      .resize(512, 512, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    const id = randomBytes(6).toString("hex");
    const inPath = path.join(os.tmpdir(), `s2_img_${id}.jpg`);
    const outPath = path.join(os.tmpdir(), `s2_img_out_${id}.webp`);

    try {
      await fs.writeFile(inPath, buffer);
      await execFileAsync(FFMPEG, [
        "-y",
        "-i", inPath,
        "-vf",
        "scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1",
        "-c:v", "libwebp",
        "-lossless", "0",
        "-q:v", "80",
        "-an",
        outPath,
      ]);
      return await fs.readFile(outPath);
    } finally {
      await fs.unlink(inPath).catch(() => {});
      await fs.unlink(outPath).catch(() => {});
    }
  }
}

async function buildSticker(buffer, kind, packname, author) {
  let webp = buffer;

  if (kind === "video") {
    webp = await convertVideoToWebp(buffer);
  } else if (kind === "image") {
    webp = await convertImageToWebp(buffer);
  }

  return await addStickerExif(webp, packname, author);
}

function parseFfmpegDuration(text) {
  const matches = [
    ...String(text || "").matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g),
  ];
  if (!matches.length) return 0;
  const last = matches[matches.length - 1];
  const sec = Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]);
  return Number.isFinite(sec) ? sec : 0;
}

function generateWaveform(seed, length = 64) {
  const wf = Buffer.alloc(length);
  for (let i = 0; i < length; i++) {
    const b = seed && seed.length ? seed[(i * 19 + 7) % seed.length] : i * 11;
    wf[i] = 18 + (b % 76);
  }
  return wf;
}

async function convertToOggOpus(buffer, extension = "mp3") {
  const id = randomBytes(6).toString("hex");
  const inPath = path.join(os.tmpdir(), `s2_aud_in_${id}.${extension}`);
  const outPath = path.join(os.tmpdir(), `s2_aud_out_${id}.ogg`);

  try {
    await fs.writeFile(inPath, buffer);

    const { stderr } = await execFileAsync(FFMPEG, [
      "-y",
      "-i", inPath,
      "-vn",
      "-map", "0:a:0",
      "-t", String(MAX_DURATION),
      "-af", "aresample=48000:async=1:first_pts=0",
      "-c:a", "libopus",
      "-b:a", "48k",
      "-vbr", "on",
      "-compression_level", "10",
      "-ac", "1",
      "-ar", "48000",
      "-application", "audio",
      "-avoid_negative_ts", "make_zero",
      "-f", "ogg",
      outPath,
    ]);

    const oggBuffer = await fs.readFile(outPath);
    if (!oggBuffer || oggBuffer.length < 200) {
      throw new Error("El audio está vacío o es demasiado corto.");
    }

    return { oggBuffer, realSeconds: parseFfmpegDuration(stderr) };
  } finally {
    await fs.unlink(inPath).catch(() => {});
    await fs.unlink(outPath).catch(() => {});
  }
}

async function buildAudioMessage(client, buffer, extension, fallbackSeconds = 0) {
  const { oggBuffer, realSeconds } = await convertToOggOpus(buffer, extension);

  const { audioMessage } = await prepareWAMessageMedia(
    { audio: oggBuffer, mimetype: "audio/ogg; codecs=opus", ptt: true },
    { upload: client.waUploadToServer }
  );

  const chosen =
    realSeconds > 0 ? realSeconds : fallbackSeconds > 0 ? fallbackSeconds : 5;

  audioMessage.seconds = Math.max(
    1,
    Math.min(MAX_DURATION, Math.round(chosen))
  );
  audioMessage.ptt = true;
  audioMessage.mimetype = "audio/ogg; codecs=opus";

  if (!audioMessage.waveform || !audioMessage.waveform.length) {
    audioMessage.waveform = generateWaveform(oggBuffer);
  }

  return audioMessage;
}

async function sendStickerWithAudio(
  client,
  chat,
  stickerBuffer,
  animated,
  audioMessage
) {
  ensurePatched();

  const prepared = await prepareWAMessageMedia(
    { sticker: stickerBuffer, isAnimated: animated },
    { upload: client.waUploadToServer }
  );

  prepared.stickerMessage.isAnimated = Boolean(animated);
  prepared.stickerMessage.audioMessage = audioMessage;

  const payload = {
    __proto__: prepared,
    audioStickerMessage: { message: prepared },
    messageContextInfo: { messageSecret: randomBytes(32) },
  };

  await client.relayMessage(chat, payload, {});
}

function parsePackAuthor(text, botConfig) {
  const defaultPack =
    botConfig?.sticker?.packname ||
    config?.sticker?.packname ||
    botConfig?.bot?.name ||
    "Ai Miku";
  const defaultAuthor =
    botConfig?.sticker?.author ||
    config?.sticker?.author ||
    botConfig?.owner?.name ||
    "Arthazy";

  const raw = String(text || "").trim();
  if (!raw) return { packname: defaultPack, author: defaultAuthor };

  if (raw.includes("|")) {
    const [p, a] = raw.split("|");
    return {
      packname: (p || "").trim() || defaultPack,
      author: (a || "").trim() || defaultAuthor,
    };
  }

  return { packname: raw, author: defaultAuthor };
}

function startSession({ m, client, send, stickerBuffer, isAnimated, packname, author, prefix, command }) {
  const key = sessionKey(m);
  clearSession(key);

  const timer = setTimeout(() => {
    if (sessions.has(key)) {
      sessions.delete(key);
      if (client?.sendMessage) {
        client
          .sendMessage(
            m.chat,
            {
              text:
                `⏰ *SESIÓN DE AUDIO STICKER TERMINADA*\n` +
                `> _Pasaron los ${SESSION_SECONDS} segundos de espera. Si querés, mandá la foto de nuevo._`,
            },
            { quoted: m }
          )
          .catch(() => {});
      }
    }
  }, SESSION_SECONDS * 1000);
  timer.unref?.();

  sessions.set(key, {
    stickerBuffer,
    isAnimated,
    packname,
    author,
    expiresAt: Date.now() + SESSION_SECONDS * 1000,
    processing: false,
    timer,
  });

  return send(
    `✦ *SESIÓN DE AUDIO STICKER ACTIVADA* ✦\n` +
      `> _El sticker quedó guardado en una sesión temporal._\n\n` +
      `╭─「 *DATOS DE LA SESIÓN* 」\n` +
      `│ ◦ *Paquete* : *${packname}*\n` +
      `│ ◦ *Autor* : *${author}*\n` +
      `│ ◦ *Tipo* : \`${isAnimated ? "GIF animado" : "Imagen fija"}\`\n` +
      `│ ◦ *Duración máxima del audio* : \`${MAX_DURATION} segundos\`\n` +
      `│ ◦ *Tiempo de espera* : \`${SESSION_SECONDS} segundos\`\n` +
      `╰───────────────\n\n` +
      `╭─「 *QUÉ HACER AHORA* 」\n` +
      `│ 1. Mandá un *audio MP3 / nota de voz* a este chat.\n` +
      `│ 2. También podés responder a un audio con \`${prefix}${command}\`.\n` +
      `│ 3. Escribí \`${prefix}${command} cancelar\` para cancelar.\n` +
      `╰───────────────`
  );
}

async function consumeSessionWithAudio(
  m,
  client,
  send,
  react,
  session,
  audioNode,
  audioInfo
) {
  const key = sessionKey(m);
  session.processing = true;
  await react("⏳");

  try {
    const audioBuffer = await downloadBuffer(audioNode, audioInfo, client);
    if (!audioBuffer || !audioBuffer.length) {
      throw new Error("No se pudo descargar el audio o el video.");
    }

    const extension =
      audioInfo.kind === "video"
        ? "mp4"
        : /ogg|opus/i.test(audioInfo.mime)
          ? "ogg"
          : /mp4|m4a|aac/i.test(audioInfo.mime)
            ? "m4a"
            : "mp3";

    const audioMessage = await buildAudioMessage(
      client,
      audioBuffer,
      extension,
      audioInfo.seconds
    );

    await sendStickerWithAudio(
      client,
      m.chat,
      session.stickerBuffer,
      session.isAnimated,
      audioMessage
    );

    clearSession(key);
    await react("✅");
  } catch (error) {
    session.processing = false;
    console.error("[sticker2] No se pudo combinar el audio:", error);
    await react("❌");
    await send(
      `❌ No se pudo combinar el audio con el sticker: ${error?.message || String(error)}`
    );
  }
}

async function handler(m, { sock, config: botConfig }) {
  const client = sock;
  const send = (text) => m.reply(text);
  const react = async (emoji) => {
    try {
      await m.react(emoji);
    } catch {}
  };

  const prefix = m.prefix || ".";
  const command = m.command || "sticker2";
  const key = sessionKey(m);
  const activeSession = sessions.get(key);
  const typedText = String(m.args?.join(" ") || "").trim();

  if (/^(cancelar|cancel|stop)$/i.test(typedText)) {
    if (!activeSession) {
      return send("⚠️ No hay ninguna sesión de audio sticker activa.");
    }
    clearSession(key);
    await react("✅");
    return send("✅ La sesión de audio sticker se canceló.");
  }

  const ownInfo = detectMedia(m);
  const quoted = m.quoted;
  const quotedInfo = detectMedia(quoted);

  const ownVisual =
    ownInfo.kind === "video" ||
    ownInfo.kind === "image" ||
    ownInfo.kind === "webp";
  const quotedVisual =
    quotedInfo.kind === "video" ||
    quotedInfo.kind === "image" ||
    quotedInfo.kind === "webp";

  const ownAudio = ownInfo.kind === "audio";
  const quotedAudio = quotedInfo.kind === "audio";

  // La sesión está abierta y llega el audio: se combina con el sticker guardado.
  if (activeSession && !activeSession.processing && (ownAudio || quotedAudio) && !ownVisual) {
    const node = ownAudio ? m : quoted;
    const info = ownAudio ? ownInfo : quotedInfo;
    return await consumeSessionWithAudio(m, client, send, react, activeSession, node, info);
  }

  if (!ownVisual && !quotedVisual && !ownAudio && !quotedAudio) {
    if (activeSession) {
      const left = Math.max(
        1,
        Math.ceil((activeSession.expiresAt - Date.now()) / 1000)
      );
      return send(
        `⏳ *SESIÓN ACTIVA (${left} SEGUNDOS)*\n\n` +
          `Mandá un *audio MP3 / nota de voz* o respondé a un audio con \`${prefix}${command}\`.\n` +
          `Escribí \`${prefix}${command} cancelar\` para cancelar.`
      );
    }

    return send(
      `✦ *GENERADOR DE STICKERS CON SONIDO* ✦\n` +
        `> _Crea stickers de fotos o GIF animados que suenan al tocarlos._\n\n` +
        `╭─「 *CON FOTOS* 」\n` +
        `│ 1. Mandá o respondé a una *foto* con \`${prefix}${command}\`.\n` +
        `│ 2. El bot abre una sesión de *${SESSION_SECONDS} segundos*.\n` +
        `│ 3. Mandá un *audio MP3 / nota de voz* (máximo ${MAX_DURATION} segundos).\n` +
        `│ 4. O respondé al audio con \`${prefix}${command}\` para pegarlo.\n` +
        `╰───────────────\n\n` +
        `╭─「 *CON VIDEOS* 」\n` +
        `│ ◦ Mandá o respondé a un *video* (máximo ${MAX_DURATION} segundos) con \`${prefix}${command}\`.\n` +
        `│ ◦ Sale como GIF animado con el sonido del propio video.\n` +
        `│ ◦ Nombre del paquete: \`${prefix}${command} NombrePack|Autor\`.\n` +
        `╰───────────────`
    );
  }

  if (!ownVisual && !quotedVisual && (ownAudio || quotedAudio)) {
    return send(
      `⚠️ *FALTA LA FOTO O EL STICKER*\n\n` +
        `Primero mandá o respondé a una *foto / sticker* con \`${prefix}${command}\`. Después tenés *${SESSION_SECONDS} segundos* para mandar el audio.`
    );
  }

  await react("⏳");

  try {
    ensurePatched();

    const { packname, author } = parsePackAuthor(typedText, botConfig);

    const visualNode = ownVisual ? m : quoted;
    const visualInfo = ownVisual ? ownInfo : quotedInfo;

    const isVideo = visualInfo.kind === "video";
    const videoSeconds = visualInfo.seconds || 0;

    if (isVideo && videoSeconds > MAX_DURATION) {
      await react("❌");
      return send(
        `⚠️ La duración máxima del video para un sticker con sonido es de *${MAX_DURATION} segundos*.`
      );
    }

    const visualBuffer = await downloadBuffer(visualNode, visualInfo, client);
    if (!visualBuffer || !visualBuffer.length) {
      throw new Error("No se pudo descargar la imagen o el video.");
    }

    const stickerBuffer = await buildSticker(
      visualBuffer,
      visualInfo.kind,
      packname,
      author
    );

    const animated = isVideo || isAnimatedWebp(stickerBuffer);

    // Foto propia + audio citado: se arma en una sola pasada.
    if (ownVisual && quotedAudio) {
      const audioBuffer = await downloadBuffer(quoted, quotedInfo, client);
      if (!audioBuffer || !audioBuffer.length) {
        throw new Error("No se pudo descargar el audio citado.");
      }

      const extension =
        /ogg|opus/i.test(quotedInfo.mime)
          ? "ogg"
          : /mp4|m4a|aac/i.test(quotedInfo.mime)
            ? "m4a"
            : "mp3";

      const audioMessage = await buildAudioMessage(
        client,
        audioBuffer,
        extension,
        quotedInfo.seconds
      );

      await sendStickerWithAudio(
        client,
        m.chat,
        stickerBuffer,
        animated,
        audioMessage
      );

      clearSession(key);
      await react("✅");
      return;
    }

    // Video: se usa su propio sonido.
    if (isVideo) {
      try {
        const audioMessage = await buildAudioMessage(
          client,
          visualBuffer,
          "mp4",
          videoSeconds
        );

        await sendStickerWithAudio(
          client,
          m.chat,
          stickerBuffer,
          true,
          audioMessage
        );

        clearSession(key);
        await react("✅");
        return;
      } catch {
        await react("⏳");
        return await startSession({
          m,
          client,
          send,
          stickerBuffer,
          isAnimated: true,
          packname,
          author,
          prefix,
          command,
        });
      }
    }

    return await startSession({
      m,
      client,
      send,
      stickerBuffer,
      isAnimated: animated,
      packname,
      author,
      prefix,
      command,
    });
  } catch (error) {
    console.error("[sticker2]", error);
    await react("❌");
    await send(
      `❌ No se pudo procesar el archivo: ${error?.message || String(error)}`
    );
  }
}

export { pluginConfig as config, handler };
