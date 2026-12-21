/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 * Plugin cfotolive: convierte un video en Live Photo (foto + video emparejados).
 * Basado en el plugin de RennZSync, adaptado a Ai Miku.
 */
import fs from "fs";
import os from "os";
import path from "path";
import { spawn } from "child_process";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import {
  downloadContentFromMessage,
  prepareWAMessageMedia,
  generateWAMessageFromContent,
} from "@rexxhayanasi/elaina-baileys";

const pluginConfig = {
  name: "cfotolive",
  alias: ["clivephoto", "fotolive3"],
  category: "convert",
  description: "Convierte un video en Live Photo (responde al video)",
  usage: ".cfotolive (responde a un video)",
  example: ".cfotolive (responde a un video)",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 15,
  energi: 2,
  isEnabled: true,
};

const MAX_VIDEO_MB = 30;
const FFMPEG = ffmpegInstaller?.path || "ffmpeg";
const FFPROBE = path.join(path.dirname(FFMPEG), "ffprobe");

const run = (cmd, args, timeout = 180000) =>
  new Promise((resolve, reject) => {
    const p = spawn(cmd, args);
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      try {
        p.kill("SIGKILL");
      } catch {}
      reject(new Error("Tiempo de espera agotado al procesar el video"));
    }, timeout);
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    p.on("close", (code) => {
      clearTimeout(timer);
      code === 0 ? resolve(out) : reject(new Error(err.slice(-300) || `Error de ${cmd}`));
    });
  });

const getDuration = async (file, fallback = 0) => {
  for (const bin of [FFPROBE, "ffprobe"]) {
    try {
      const out = await run(
        bin,
        ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file],
        15000
      );
      const d = parseFloat(out);
      if (!isNaN(d) && d > 0) return d;
    } catch {}
  }
  return fallback;
};

// Escala a maximo 480 px en el lado corto, sin deformar y en formato par (requisito de x264).
const VF =
  "scale='if(gt(iw,ih),-2,min(480,iw))':'if(gt(iw,ih),min(480,ih),-2)':flags=lanczos," +
  "scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1";

function pickVideo(m) {
  const ok = (t) => t === "videoMessage" || t === "video";
  const mType = m.type || m.mtype || "";
  if (ok(mType) && typeof m.download === "function") return { msg: m, download: () => m.download() };
  const q = m.quoted;
  const qType = q?.type || q?.mtype || "";
  if (q && ok(qType)) {
    if (typeof q.download === "function") return { msg: q, download: () => q.download() };
    if (q.mediaObj) {
      return {
        msg: q,
        download: async () => {
          const stream = await downloadContentFromMessage(q.mediaObj, "video");
          const chunks = [];
          for await (const c of stream) chunks.push(c);
          return Buffer.concat(chunks);
        },
      };
    }
  }
  return null;
}

async function handler(m, { conn, sock, usedPrefix = ".", command = "cfotolive" }) {
  const client = conn || sock;
  const p = usedPrefix + command;
  const target = pickVideo(m);

  if (!target) {
    return m.reply(
      [
        "📸 *CFOTOLIVE · LIVE PHOTO*",
        "",
        "Convierto un video en una *Live Photo* de WhatsApp.",
        "El video se recorta a 480p y maximo 30 MB.",
        "",
        `📌 Responde a un *video* con: *${p}*`,
      ].join("\n")
    );
  }

  await m.react("⏳").catch(() => {});

  const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const tmp = os.tmpdir();
  const inFile = path.join(tmp, `${id}_in.mp4`);
  const outVideo = path.join(tmp, `${id}_out.mp4`);
  const outImage = path.join(tmp, `${id}_thumb.jpg`);

  try {
    const videoInput = await target.download();
    if (!videoInput?.length) throw new Error("No se pudo descargar el video");
    fs.writeFileSync(inFile, videoInput);

    await run(FFMPEG, [
      "-y",
      "-i",
      inFile,
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      "-vf",
      VF,
      "-c:v",
      "libx264",
      "-profile:v",
      "high",
      "-pix_fmt",
      "yuv420p",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      "-r",
      "30",
      "-c:a",
      "aac",
      "-b:a",
      "64k",
      "-movflags",
      "+faststart",
      outVideo,
    ]);

    const videoBuffer = fs.readFileSync(outVideo);
    if (videoBuffer.length > MAX_VIDEO_MB * 1024 * 1024) {
      throw new Error(
        `El video pesa ${(videoBuffer.length / 1048576).toFixed(1)} MB y el maximo es ${MAX_VIDEO_MB} MB. Usa un video mas corto.`
      );
    }

    let imageBuffer;
    try {
      await run(FFMPEG, ["-y", "-i", outVideo, "-frames:v", "1", "-q:v", "3", outImage], 30000);
      imageBuffer = fs.readFileSync(outImage);
    } catch {
      const jpeg = target.msg?.msg?.jpegThumbnail || target.msg?.jpegThumbnail;
      if (jpeg) imageBuffer = Buffer.from(jpeg);
      else throw new Error("No se pudo extraer un fotograma del video");
    }

    const fallbackSeconds = Number(target.msg?.msg?.seconds || target.msg?.seconds || 0) || 0;
    const seconds = Math.ceil(await getDuration(outVideo, fallbackSeconds)) || undefined;

    const [imageMedia, videoMedia] = await Promise.all([
      prepareWAMessageMedia({ image: imageBuffer }, { upload: client.waUploadToServer }),
      prepareWAMessageMedia({ video: videoBuffer }, { upload: client.waUploadToServer }),
    ]);

    const imgMsg = generateWAMessageFromContent(
      m.chat,
      {
        imageMessage: {
          ...imageMedia.imageMessage,
          contextInfo: {
            pairedMediaType: 5,
            statusSourceType: 0,
          },
        },
      },
      { userJid: client.user.id, quoted: m }
    );

    await client.relayMessage(m.chat, imgMsg.message, { messageId: imgMsg.key.id });

    await client.relayMessage(
      m.chat,
      {
        videoMessage: {
          ...videoMedia.videoMessage,
          ...(seconds ? { seconds } : {}),
          contextInfo: {
            pairedMediaType: 6,
            statusSourceType: 0,
          },
        },
        messageContextInfo: {
          messageAssociation: {
            associationType: 12,
            parentMessageKey: imgMsg.key,
          },
        },
      },
      {}
    );

    await m.react("✅").catch(() => {});
  } catch (e) {
    console.error("[CFOTOLIVE]", e?.message || e);
    await m.react("❌").catch(() => {});
    await m.reply(`❌ No se pudo crear la Live Photo: ${e?.message || e}`);
  } finally {
    for (const f of [inFile, outVideo, outImage]) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch {}
    }
  }
}

export { pluginConfig as config, handler };
