/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 * Plugin .play3 inspirado en https://github.com/RennZSync/plugins (play.js)
 * Adaptado a Ai Miku: busca en YouTube y manda la canción como nota de voz con portada.
 */
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import axios from "axios";
import { ytmp3Ren } from "../../src/scraper/ytmp3-ren.js";
import { startLoading } from "../../src/lib/core/menu-loading.js";

const run = promisify(execFile);
const FFMPEG = ffmpegInstaller?.path || "ffmpeg";

const pluginConfig = {
  name: "play3",
  alias: ["playv2", "playren", "playnota"],
  category: "download",
  description: "Busca una canción en YouTube y la envía como nota de voz con portada",
  usage: ".play3 <título o link>",
  example: ".play3 soegi bornean",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 20,
  energi: 2,
  isEnabled: true,
};

const ejemplo = (usedPrefix, command) => [
  "— PLAY3 · CANCIÓN —",
  "",
  `❀ Escribí el nombre de la canción o el link de YouTube`,
  `❀ Ejemplo : ${usedPrefix + command} soegi bornean`,
  `❀ Ejemplo : ${usedPrefix + command} https://youtu.be/xxxx`,
].join("\n");

async function handler(m, { conn, sock, text, usedPrefix, prefix, command }) {
  const sockConn = sock || conn;
  usedPrefix = prefix || usedPrefix || m.prefix || ".";
  const input = (text || "").trim() || (m.quoted?.text || "").trim();

  if (!input) return m.reply(ejemplo(usedPrefix, command));

  await m.react("🕒").catch(() => {});
  const carga = await startLoading(sockConn, m.chat, "nota de voz de YouTube");

  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const tmpDir = path.resolve(process.cwd(), "temp");
  const inputPath = path.join(tmpDir, `play3-${stamp}.mp3`);
  const outputPath = path.join(tmpDir, `play3-${stamp}.ogg`);

  try {
    const { video, download } = await ytmp3Ren(input);

    const thumbUrl =
      download.thumbnail ||
      video.thumbnail ||
      (video.id ? `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg` : "");

    const [res, art] = await Promise.all([
      axios.get(download.downloadUrl, {
        responseType: "arraybuffer",
        timeout: 120000,
        maxContentLength: 80 * 1024 * 1024,
        maxBodyLength: 80 * 1024 * 1024,
      }),
      thumbUrl
        ? axios
            .get(thumbUrl, { responseType: "arraybuffer", timeout: 30000 })
            .then((r) => Buffer.from(r.data))
            .catch(() => null)
        : Promise.resolve(null),
    ]);
    const artwork = art && art.length ? art : undefined;
    const mp3 = Buffer.from(res.data);
    if (!mp3.length) throw new Error("El audio descargado está vacío");

    fs.mkdirSync(tmpDir, { recursive: true });
    fs.writeFileSync(inputPath, mp3);

    await run(
      FFMPEG,
      ["-y", "-i", inputPath, "-vn", "-c:a", "libopus", "-b:a", "64k", "-ar", "48000", "-ac", "1", outputPath],
      { timeout: 120000, maxBuffer: 16 * 1024 * 1024 }
    );
    if (!fs.existsSync(outputPath) || !fs.statSync(outputPath).size) {
      throw new Error("No se pudo convertir el audio a nota de voz");
    }

    await carga.finish();

    const title = (download.title || video.title || "YouTube").replace(/\s+/g, " ").trim();
    const author = (video.author || "-").trim();

    const audioBuffer = fs.readFileSync(outputPath);
    const payload = {
      audio: audioBuffer,
      artwork,
      title,
      author,
      mimetype: "audio/ogg; codecs=opus",
      ptt: true,
    };

    try {
      await sockConn.sendMessage(m.chat, { song: payload }, { quoted: m });
    } catch (e) {
      console.warn("[PLAY3] song falló, envío simple:", e?.message || e);
      await sockConn.sendMessage(
        m.chat,
        {
          audio: audioBuffer,
          mimetype: "audio/ogg; codecs=opus",
          ptt: true,
          fileName: `${title}.ogg`,
        },
        { quoted: m }
      );
    }

    await m.react("✅").catch(() => {});
  } catch (e) {
    console.error("[PLAY3]", e?.message || e);
    await carga.finish().catch(() => {});
    await m.react("❌").catch(() => {});
    await m.reply(`❌ No se pudo descargar la canción: ${e?.message || e}\n\n${ejemplo(usedPrefix, command)}`);
  } finally {
    for (const file of [inputPath, outputPath]) {
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch {}
    }
  }
}

export { pluginConfig as config, handler };
