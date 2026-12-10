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
import path from "path";
import { execFile } from "child_process";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import { MikuRuntime } from "../../src/lib/system/bridge.js";

const makeVoipClient = baileys.makeVoipClient || baileys.default?.makeVoipClient;
const TEMP_DIR = path.join(process.cwd(), "storage", "temp");

let voipClient = null;
let voipSock = null;

const pluginConfig = {
  name: "callmp3group",
  alias: ["callmp3gc", "llamargrupo"],
  category: "owner",
  description: "Llama a un grupo de WhatsApp mientras reproduce una canción de YouTube",
  usage: ".callmp3group <título>  (dentro del grupo) · .callmp3group <link> | <título>",
  example: ".callmp3group on my way",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 30,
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

const LINK_RE = /(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]+)/gi;

function extraerLinkGrupo(texto) {
  const match = String(texto || "").match(LINK_RE);
  if (!match?.[0]) return null;
  const code = String(match[0]).split("/").pop();
  return code || null;
}

function quitarLink(texto) {
  return String(texto || "").replace(LINK_RE, " ").replace(/\s+/g, " ").trim();
}

async function resolverGrupo(sock, m, texto) {
  const link = extraerLinkGrupo(texto);
  if (link) {
    const info = await sock.groupGetInviteInfo(link);
    return { jid: info?.id || null, nombre: info?.subject || "" };
  }

  const jidSuelto = String(texto || "").match(/\d{15,20}@g\.us/);
  if (jidSuelto?.[0]) return { jid: jidSuelto[0], nombre: "" };

  if (String(m.chat || "").endsWith("@g.us")) return { jid: m.chat, nombre: "" };

  return { jid: null, nombre: "" };
}

async function handler(m, { sock, text, command, prefix } = {}) {
  if (!m.isOwner) return m.reply("❌ Solo para el dueño del bot.");

  if (!makeVoipClient) {
    return m.reply("❌ Tu versión de `@rexxhayanasi/elaina-baileys` no tiene `makeVoipClient`.");
  }

  const cmdPrefix = prefix || m.prefix || ".";
  const cmdName = command || m.command || "callmp3group";
  const rawText = String(text || m.text || "").trim();

  const grupo = await resolverGrupo(sock, m, rawText).catch(() => ({ jid: null }));
  if (!grupo?.jid) {
    return m.reply(
      `❌ No sé a qué grupo llamar.\n\n` +
      `Formato: ${cmdPrefix}${cmdName} <link del grupo> | título de la canción\n` +
      `O usa el comando dentro del grupo: ${cmdPrefix}${cmdName} título de la canción`
    );
  }

  const titulo = quitarLink(rawText)
    .replace(/\d{15,20}@g\.us/g, " ")
    .replace(/^[|,\-]+\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!titulo) {
    return m.reply(`❌ Falta el título de la canción.\nEjemplo: ${cmdPrefix}${cmdName} on my way`);
  }

  if (!(await hasWrtc())) {
    return m.reply(
      "❌ El paquete `@roamhq/wrtc` no está instalado en el servidor.\n\n" +
      "Solución:\n" +
      "1. Sube el `package.json` nuevo (ya incluye `@roamhq/wrtc`).\n" +
      "2. Pulsa *Stop* y luego *Start* para que corra `npm install`."
    );
  }

  let filePath = null;
  try {
    const meta = await sock.groupMetadata(grupo.jid).catch(() => null);
    if (!meta) {
      return m.reply("❌ El bot no está en ese grupo. Agrégale al grupo y vuelve a intentarlo.");
    }
    const nombreGrupo = meta.subject || grupo.nombre || "el grupo";

    await m.react?.("⏳").catch?.(() => { });
    await m.reply(`🔍 Buscando la canción: *${titulo}*...`);

    const search = await yts(titulo);
    const video = search?.videos?.[0];
    if (!video) return m.reply("❌ No se encontró la canción.");

    await m.reply(`⬇️ Descargando el audio: *${video.title}*...`);
    const audioUrl = await getYoutubeAudioUrl(video.url);
    if (!audioUrl) return m.reply("❌ No se pudo obtener el enlace del audio.");

    if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });
    filePath = path.join(TEMP_DIR, `callgc_${Date.now()}.mp3`);

    const res = await axios.get(audioUrl, { responseType: "stream", timeout: 60000 });
    const writer = fs.createWriteStream(filePath);
    res.data.pipe(writer);
    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
      res.data.on("error", reject);
    });

    const duracion = (await getAudioDurationSec(filePath, video.seconds || 180)) + 3;

    if (!voipClient || voipSock !== sock) {
      voipClient = await makeVoipClient(sock);
      voipSock = sock;
    }

    await m.reply(
      `📞 Llamando al grupo *${nombreGrupo}* mientras suena *${video.title}* (${duracion} segundos)...\n` +
      `> Se llama a todos los miembros. Si nadie contesta, la llamada se corta.`
    );

    const call = await voipClient.callGroup(grupo.jid, {
      durationMs: duracion * 1000,
      audioSource: filePath,
    });

    let limpiado = false;
    const cleanup = () => {
      if (limpiado) return;
      limpiado = true;
      if (global.activeGroupCall === call) global.activeGroupCall = null;
      if (global.activeGroupCallCleanup === cleanup) global.activeGroupCallCleanup = null;

      try {
        if (filePath && fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log(`[CALLMP3GROUP] Archivo borrado: ${filePath}`);
        }
      } catch { }

      try {
        if (call && typeof call.terminate === "function") {
          call.terminate();
          console.log("[CALLMP3GROUP] Audio cortado a la fuerza.");
        }
      } catch { }
    };

    global.activeGroupCall = call;
    global.activeGroupCallCleanup = cleanup;

    call.on?.("ended", () => {
      console.log("[CALLMP3GROUP] La llamada terminó.");
      cleanup();
    });

    call.on?.("error", (err) => {
      console.error("[CALLMP3GROUP] Error:", err?.message || err);
      cleanup();
    });

    await m.react?.("✅").catch?.(() => { });
  } catch (e) {
    console.error("[CALLMP3GROUP]", e);
    try {
      if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch { }
    await m.react?.("❌").catch?.(() => { });
    return m.reply(`❌ Error: ${e?.message || e}`);
  }
}

export { pluginConfig as config, handler };
export default { config: pluginConfig, handler };
