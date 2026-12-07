/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import axios from "axios";
import crypto from "crypto";
import {
  generateWAMessage,
  generateWAMessageFromContent,
  jidNormalizedUser,
} from "@rexxhayanasi/elaina-baileys";
import { getDatabase } from "../data/database.js";
import { logger } from "../core/logger.js";
import { aiodl, detectPlatform } from "../../scraper/aio.js";
import {
  downloadYouTube,
  extractVideoId,
  fetchAudioBuffer,
} from "./yt-download.js";

const SUPPORTED_PATTERNS = [
  "youtube.com",
  "youtu.be",
  "music.youtube.com",
  "tiktok.com",
  "vt.tiktok.com",
  "vm.tiktok.com",
  "mediafire.com",
  "facebook.com",
  "fb.watch",
  "fb.com",
  "instagram.com",
  "capcut.com",
  "twitter.com",
  "x.com",
  "threads.net",
  "reddit.com",
];

const TIKWM_HOST = "https://www.tikwm.com";
const MF_API = "https://api-yosoyyo-api-ofc.onrender.com/api/mediafire";
const MF_KEY = "sebasapi2024";
const MAX_BYTES = 64 * 1024 * 1024;

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function containsSupportedLink(text) {
  if (!text) return false;
  const lower = text.toLowerCase();
  return SUPPORTED_PATTERNS.some((p) => lower.includes(p));
}

function extractUrl(text) {
  const match = text.match(/https?:\/\/[^\s]+/i);
  return match ? match[0] : null;
}

function absoluteTikwm(u) {
  if (!u) return null;
  return /^https?:/.test(u) ? u : `${TIKWM_HOST}${u}`;
}

async function fetchBuffer(url, maxBytes = MAX_BYTES) {
  const res = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 120000,
    maxContentLength: maxBytes,
    headers: { "User-Agent": UA },
  });
  const type = String(res.headers["content-type"] || "").toLowerCase();
  if (type.includes("text/html")) return null;
  const buf = Buffer.from(res.data);
  return buf.length > 1000 ? buf : null;
}

/** YouTube: audio con el mismo motor que .play / .ytmp3 */
async function downloadFromYouTube(url) {
  const id = extractVideoId(url);
  if (!id) throw new Error("No pude leer el ID del video de YouTube.");

  const dl = await downloadYouTube(id, "mp3");
  const buffer = await fetchAudioBuffer(dl.url);
  if (!buffer) throw new Error("YouTube no me dejó bajar el audio.");

  return {
    kind: "audio",
    buffer,
    title: dl.title || "Audio de YouTube",
    info: `🎧 *${dl.title || "Audio de YouTube"}*\n\n> Descargado automáticamente desde YouTube`,
  };
}

/** TikTok: video sin marca de agua con tikwm (el mismo servicio que .tiktokdl) */
async function downloadFromTikTok(url) {
  const { data } = await axios.post(
    `${TIKWM_HOST}/api/`,
    {},
    {
      params: { url, hd: 1 },
      timeout: 60000,
      headers: {
        Accept: "application/json, text/javascript, */*; q=0.01",
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        Origin: TIKWM_HOST,
        Referer: `${TIKWM_HOST}/`,
        "User-Agent": UA,
        "X-Requested-With": "XMLHttpRequest",
      },
    },
  );

  const r = data?.data;
  if (!r) throw new Error(data?.msg || "TikTok no devolvió datos.");

  const title = r.title || "Video de TikTok";

  if (!r.duration && Array.isArray(r.images) && r.images.length) {
    const photos = r.images.map(absoluteTikwm).filter(Boolean).slice(0, 10);
    return { kind: "photos", photos, title, info: `🖼️ *${title}*` };
  }

  const link = absoluteTikwm(r.hdplay || r.play || r.wmplay);
  if (!link) throw new Error("TikTok no devolvió enlace de video.");

  const buffer = await fetchBuffer(link);
  if (!buffer) throw new Error("No pude bajar el video de TikTok.");

  return {
    kind: "video",
    buffer,
    url: link,
    title,
    info: `🎬 *${title}*\n\n> Descargado automáticamente desde TikTok`,
  };
}

/** MediaFire: manda el archivo como documento */
async function downloadFromMediaFire(url) {
  const { data } = await axios.get(MF_API, {
    params: { url, apiKey: MF_KEY },
    timeout: 60000,
    headers: { "User-Agent": UA },
    validateStatus: () => true,
  });

  const r = data?.result || {};
  const link = r.downloadLink || r.download || r.url;
  if (!link) throw new Error(data?.message || "MediaFire no devolvió descarga.");

  const nombre = r.fileName || "mediafire";
  const peso = Number(r.sizeBytes) || 0;
  if (peso && peso > MAX_BYTES) {
    return {
      kind: "text",
      text: `📁 *${nombre}*\n\n> Pesa ${r.sizeText || peso} y es muy grande para mandarlo por acá.\n> Link: ${link}`,
    };
  }

  const buffer = await fetchBuffer(link);
  if (!buffer) throw new Error("No pude bajar el archivo de MediaFire.");

  return {
    kind: "document",
    buffer,
    fileName: nombre,
    mimetype: r.mimeType || "application/octet-stream",
    info: `📁 *${nombre}*\n\n> Descargado automáticamente desde MediaFire`,
  };
}

async function sendMediaItems(result, sock, m) {
  const media = result.media || [];
  if (!media.length) throw new Error("No media found");

  const images = media.filter((i) => i.type === "image");
  const videos = media.filter((i) => i.type === "video");
  const audios = media.filter((i) => i.type === "audio");

  if (images.length > 1) {
    const opener = generateWAMessageFromContent(
      m.chat,
      {
        messageContextInfo: { messageSecret: crypto.randomBytes(32) },
        albumMessage: {
          expectedImageCount: images.length,
          expectedVideoCount: 0,
        },
      },
      {
        userJid: jidNormalizedUser(sock.user.id),
        quoted: m,
        upload: sock.waUploadToServer,
      },
    );
    await sock.relayMessage(opener.key.remoteJid, opener.message, {
      messageId: opener.key.id,
    });
    for (const item of images) {
      const msg = await generateWAMessage(
        opener.key.remoteJid,
        { image: { url: item.url } },
        {
          upload: sock.waUploadToServer,
        },
      );
      msg.message.messageContextInfo = {
        messageSecret: crypto.randomBytes(32),
        messageAssociation: {
          associationType: 1,
          parentMessageKey: opener.key,
        },
      };
      await sock.relayMessage(msg.key.remoteJid, msg.message, {
        messageId: msg.key.id,
      });
    }
  } else if (images.length === 1) {
    await sock.sendMedia(m.chat, images[0].url, result.title || null, m, {
      type: "image",
      contextInfo: { forwardingScore: 99, isForwarded: true },
    });
  }

  if (videos.length > 0) {
    const best =
      videos.find((v) => v.quality === "HD" || v.quality === "mp4") ||
      videos[0];
    await sock.sendMedia(m.chat, best.url, result.title || null, m, {
      type: "video",
      contextInfo: { forwardingScore: 99, isForwarded: true },
    });
  }

  if (audios.length > 0) {
    await sock.sendMessage(
      m.chat,
      { audio: { url: audios[0].url }, mimetype: "audio/mpeg" },
      { quoted: m },
    );
  }
}

async function sendResult(result, sock, m) {
  if (result.info) {
    await sock.sendMessage(m.chat, { text: result.info }, { quoted: m });
  }

  if (result.kind === "audio") {
    return sock.sendMessage(
      m.chat,
      {
        audio: result.buffer,
        mimetype: "audio/mpeg",
        fileName: `${result.title}.mp3`,
      },
      { quoted: m },
    );
  }

  if (result.kind === "video") {
    if (result.buffer) {
      return sock.sendMessage(
        m.chat,
        { video: result.buffer, caption: result.title || "" },
        { quoted: m },
      );
    }
    return sock.sendMedia(m.chat, result.url, result.title || null, m, {
      type: "video",
      contextInfo: { forwardingScore: 99, isForwarded: true },
    });
  }

  if (result.kind === "document") {
    return sock.sendMessage(
      m.chat,
      {
        document: result.buffer,
        fileName: result.fileName,
        mimetype: result.mimetype,
        caption: result.fileName,
      },
      { quoted: m },
    );
  }

  if (result.kind === "photos" && result.photos?.length) {
    for (const photo of result.photos) {
      await sock.sendMessage(m.chat, { image: { url: photo } }, { quoted: m });
    }
    return;
  }

  if (result.kind === "text") {
    return sock.sendMessage(m.chat, { text: result.text }, { quoted: m });
  }
}

function pickDownloader(url) {
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return downloadFromYouTube;
  }
  if (lower.includes("tiktok.com")) return downloadFromTikTok;
  if (lower.includes("mediafire.com")) return downloadFromMediaFire;
  return null;
}

/** Descarga automática antigua (Facebook, Twitter/X, Threads, Reddit) como respaldo. */
async function fallbackDownload(url, sock, m) {
  const result = await aiodl(url);
  await sendMediaItems(result, sock, m);
  return true;
}

async function handleAutoDownload(m, sock, text) {
  if (!m.isGroup) return;

  const db = getDatabase();
  const groupData = db.getGroup(m.chat);
  if (!groupData?.autodl) return;

  if (!containsSupportedLink(text)) return;

  const extractedUrl = extractUrl(text);
  if (!extractedUrl) return;

  m.react("🕕");

  try {
    const downloader = pickDownloader(extractedUrl);
    if (downloader) {
      const result = await downloader(extractedUrl);
      await sendResult(result, sock, m);
    } else {
      await fallbackDownload(extractedUrl, sock, m);
    }
    m.react("✅");
  } catch (err) {
    m.react("😳");
    const platform = detectPlatform(extractedUrl) || "unknown";
    logger.error("AutoDL", `[${platform}] ${err.message}`);
  }
}

const SUPPORTED_PLATFORMS = SUPPORTED_PATTERNS;

export { handleAutoDownload, containsSupportedLink, SUPPORTED_PLATFORMS };
