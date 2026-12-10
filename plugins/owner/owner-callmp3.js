/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import * as baileys from "@rexxhayanasi/elaina-baileys";
import yts from "yt-search";
import { youtube } from "btch-downloader";
import axios from "axios";
import fs from "fs";
import os from "os";
import path from "path";
import { execFile } from "child_process";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import { MikuRuntime } from "../../src/lib/system/bridge.js";

const makeVoipClient = baileys.makeVoipClient || baileys.default?.makeVoipClient;
const TEMP_DIR = path.join(process.cwd(), "storage", "temp");

let voipClient = null;

// El motor ocupa mucha memoria y se queda cargado si no se apaga. Al terminar
// la llamada se cierra para que el servidor no se quede sin RAM.
function liberarMotor() {
  try { voipClient?.disconnect?.(); } catch { }
  voipClient = null;
  try { if (global.gc) global.gc(); } catch { }
  console.log("[CALLMP3] Motor de llamadas liberado.");
}
let voipSock = null;
let llamadaEnCurso = false;

const ESPERA_MOTOR_MS = 60000;
const MEMORIA_MINIMA = 250 * 1024 * 1024;

function conTiempoLimite(promesa, ms, etiqueta) {
  return Promise.race([
    promesa,
    new Promise((_, rechazar) =>
      setTimeout(() => rechazar(new Error(`${etiqueta} tardó más de ${Math.round(ms / 1000)} s`)), ms),
    ),
  ]);
}

const pluginConfig = {
  name: "callmp3",
  alias: ["llamarmusica", "callmusic"],
  category: "owner",
  description: "Llama a un número de WhatsApp mientras reproduce una canción de YouTube",
  usage: ".callmp3 <número> | <título de la canción>",
  example: ".callmp3 628123456789 | on my way",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

function getAudioDurationSec(filePath, fallbackSec = 180) {
  return new Promise((resolve) => {
    const ffmpegBin = ffmpegInstaller?.path || "ffmpeg";
    execFile(ffmpegBin, ["-i", filePath], { timeout: 10000 }, (_err, _stdout, stderr) => {
      const match = String(stderr || "").match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
      if (match) {
        const sec = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
        if (Number.isFinite(sec) && sec > 0) return resolve(Math.ceil(sec));
      }
      resolve(Math.ceil(Number(fallbackSec) || 180));
    });
  });
}

async function getYoutubeAudioUrl(videoUrl) {
  try {
    const dl = await youtube(videoUrl);
    const url = dl?.mp3 || dl?.link || dl?.result?.mp3 || dl?.result?.link;
    if (url) return url;
  } catch { }

  try {
    const fallback = await MikuRuntime.ytdl(videoUrl, "mp3");
    if (fallback?.status && fallback?.dl) return fallback.dl;
  } catch { }

  return null;
}

async function hasWrtc() {
  try {
    await import("@roamhq/wrtc");
    return true;
  } catch {
    return false;
  }
}

async function handler(m, { sock, text, command, prefix } = {}) {
  if (!m.isOwner) return m.reply("❌ Solo para el dueño del bot.");

  if (llamadaEnCurso) return m.reply("⏳ Ya hay una llamada en curso. Espera a que termine.");

  if (!makeVoipClient) {
    return m.reply("❌ Tu versión de `@rexxhayanasi/elaina-baileys` no tiene `makeVoipClient`.");
  }

  const cmdPrefix = prefix || m.prefix || ".";
  const cmdName = command || m.command || "callmp3";
  const rawText = String(text || m.text || "").trim();

  if (!rawText) {
    return m.reply(
      `Formato: ${cmdPrefix}${cmdName} 628xxx | título de la canción\n` +
      `Ejemplo: ${cmdPrefix}${cmdName} 628123456789 | on my way`
    );
  }

  const [targetRaw, ...tituloArr] = rawText.split("|");
  const target = targetRaw?.replace(/\D/g, "");
  const titulo = tituloArr.join("|").trim();

  if (!target || target.length < 10) return m.reply("❌ El número no es válido.");
  if (!titulo) return m.reply("❌ El título de la canción está vacío.");

  if (!(await hasWrtc())) {
    return m.reply(
      "❌ El paquete `@roamhq/wrtc` no está instalado en el servidor.\n\n" +
      "Solución:\n" +
      "1. Sube el `package.json` nuevo (ya incluye `@roamhq/wrtc`) o agrégalo en *Startup → Additional Node packages* del panel.\n" +
      "2. Pulsa *Stop* y luego *Start* para que corra `npm install`."
    );
  }

  let filePath = null;
  try {
    await m.react?.("⏳").catch?.(() => { });
    await m.reply(`🔍 Buscando la canción: *${titulo}*...`);

    const search = await yts(titulo);
    const video = search?.videos?.[0];
    if (!video) return m.reply("❌ No se encontró la canción.");

    await m.reply(`⬇️ Descargando el audio: *${video.title}*...`);
    const audioUrl = await getYoutubeAudioUrl(video.url);
    if (!audioUrl) return m.reply("❌ No se pudo obtener el enlace del audio.");

    if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });
    filePath = path.join(TEMP_DIR, `call_${Date.now()}.mp3`);

    const res = await axios.get(audioUrl, { responseType: "stream", timeout: 60000 });
    const writer = fs.createWriteStream(filePath);
    res.data.pipe(writer);
    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
      res.data.on("error", reject);
    });

    const peso = fs.statSync(filePath).size;
    if (!peso || peso < 10000) {
      return m.reply("❌ El audio bajó vacío o incompleto. Prueba con otra canción.");
    }

    const duracion = (await getAudioDurationSec(filePath, video.seconds || 180)) + 3;

    if (os.freemem() < MEMORIA_MINIMA) {
      return m.reply(
        "❌ El servidor tiene poca memoria libre. El motor de llamadas usa mucho y puede apagar el bot.\n" +
        "> Libera memoria o usa un plan con más RAM.",
      );
    }

    llamadaEnCurso = true;
    if (!voipClient || voipSock !== sock) {
      // ffmpegPath es obligatorio si ffmpeg no está en el PATH del servidor.
      voipClient = await conTiempoLimite(
        makeVoipClient(sock, {
          ffmpegPath: ffmpegInstaller?.path,
          logger: (...args) => console.log("[VOIP]", ...args),
        }),
        ESPERA_MOTOR_MS,
        "El motor de llamadas",
      );
      voipSock = sock;
    }

    await m.reply(`📞 Llamando a *${target}* mientras suena *${video.title}* (${duracion} segundos)...`);

    const call = await voipClient.call(target, {
      durationMs: duracion * 1000,
      audioSource: filePath,
    });

    let limpiado = false;
    const cleanup = () => {
      if (limpiado) return;
      limpiado = true;
      llamadaEnCurso = false;
      if (global.activeCall === call) global.activeCall = null;
      if (global.activeCallCleanup === cleanup) global.activeCallCleanup = null;

      try {
        if (filePath && fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log(`[CALLMP3] Archivo borrado: ${filePath}`);
        }
      } catch { }

      try {
        if (call && typeof call.end === "function") {
          call.end();
          console.log("[CALLMP3] Audio cortado a la fuerza.");
        }
      } catch { }

      liberarMotor();
    };

    global.activeCall = call;
    global.activeCallCleanup = cleanup;

    call.on?.("ended", () => {
      console.log("[CALLMP3] La llamada terminó.");
      cleanup();
    });

    call.on?.("error", (err) => {
      console.error("[CALLMP3] Error:", err?.message || err);
      cleanup();
    });

    await m.react?.("✅").catch?.(() => { });
  } catch (e) {
    llamadaEnCurso = false;
    liberarMotor();
    console.error("[CALLMP3]", e);
    try {
      if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch { }
    await m.react?.("❌").catch?.(() => { });
    return m.reply(`❌ Error: ${e?.message || e}`);
  }
}

export { pluginConfig as config, handler };
export default { config: pluginConfig, handler };
