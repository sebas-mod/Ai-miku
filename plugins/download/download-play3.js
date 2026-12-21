/**
 * Plugin play3: busca una canción en YouTube y la envía como nota de voz (.ogg).
 * Basado en el plugin de RennZSync (https://github.com/RennZSync/plugins), adaptado a Ai Miku.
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
  description: "Busca una canción en YouTube y la envía como nota de voz",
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

const AYUDA = (prefix, command) =>
  [
    "╭─── ❖ 『 🎧 *PLAY3* 』 ❖",
    "│",
    "│ 📝 Escribí el nombre de la canción o el link de YouTube",
    "│",
    `│ ⌨️ *${prefix}${command}* nombre de la canción`,
    `│ 🎵 Ej: *${prefix}${command}* soegi bornean`,
    "│",
    "│ ✨ Te la mando como nota de voz ♡",
    "╰──────────────────❖",
  ].join("\n");

async function handler(m, { sock, text, prefix: p, command: cmd }) {
  const prefix = p || m.prefix || ".";
  const command = cmd || "play3";
  const query = (text || "").trim() || (m.quoted?.text || "").trim();

  if (!query) return m.reply(AYUDA(prefix, command));

  await m.react("🕒").catch(() => {});
  const carga = await startLoading(sock, m.chat, "nota de voz de YouTube");

  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const tmpDir = path.resolve(process.cwd(), "temp");
  const inputPath = path.join(tmpDir, `play3-${stamp}.mp3`);
  const outputPath = path.join(tmpDir, `play3-${stamp}.ogg`);

  try {
    const { video, download } = await ytmp3Ren(query);

    const res = await axios.get(download.downloadUrl, {
      responseType: "arraybuffer",
      timeout: 120000,
      maxContentLength: 80 * 1024 * 1024,
      maxBodyLength: 80 * 1024 * 1024,
    });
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

    const title = download.title || video.title || "YouTube";
    const author = video.author || "";

    await sock.sendMessage(
      m.chat,
      {
        audio: fs.readFileSync(outputPath),
        mimetype: "audio/ogg; codecs=opus",
        ptt: true,
        fileName: `${title}.ogg`,
      },
      { quoted: m }
    );

    await m
      .reply(
        [
          `✅ *${title}*`,
          author ? `> 👤 ${author}` : null,
          `> 🎧 Enviada como nota de voz ♡`,
        ]
          .filter(Boolean)
          .join("\n")
      )
      .catch(() => {});

    await m.react("✅").catch(() => {});
  } catch (e) {
    console.error("[PLAY3]", e?.message || e);
    await carga.finish().catch(() => {});
    await m.react("❌").catch(() => {});
    await m.reply(`❌ No se pudo descargar la canción: ${e?.message || "error desconocido"}`);
  } finally {
    for (const file of [inputPath, outputPath]) {
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch {}
    }
  }
}

export { pluginConfig as config, handler };
