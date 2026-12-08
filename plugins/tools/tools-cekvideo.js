/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'
import { exec } from 'node:child_process'

const pluginConfig = {
    name: "cekvideo",
    alias: ["video"],
    category: "tools",
    description: "cekvideo",
    usage: ".cekvideo",
    example: ".cekvideo",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

const { promisify } = (await import('node:util'))
  const fs = (__m => __m.default ?? __m)((await import('node:fs')))
  const path = (__m => __m.default ?? __m)((await import('node:path')))
  const os = (__m => __m.default ?? __m)((await import('node:os')))
  const crypto = (__m => __m.default ?? __m)((await import('node:crypto')))

  const execPromise = promisify(exec);

  const formatBytes = (bytes, decimals = 2) => {
      if (!bytes || bytes === 0) return '0 Bytes';
      const k = 1024;
      const dm = decimals < 0 ? 0 : decimals;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const formatDuration = (seconds) => {
      const sec = Math.floor(seconds || 0);
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      if (h > 0) return `${h} h ${m} min ${s} s`;
      if (m > 0) return `${m} mnt ${s} dtk`;
      return `${s} segundos`;
  };

  async function handler(m, { usedPrefix, command, reply }) {
      const q = m.quoted ? m.quoted : m;
      const mime = (q.msg || q).mimetype || q.mtype || '';

      if (!/video|gif/.test(mime)) {
          return reply(`Envía o responde a un vídeo/GIF con el texto *${usedPrefix + command}*`);
      }

      reply(global.mess?.loading || '⏳ _Analizando metadatos de vídeo..._');

      let tmpFile = null;
      try {
          const media = await q.download();
          if (!media || !Buffer.isBuffer(media)) {
              return reply('❌ FALLÓ al descargar videos.');
          }

          const tmpName = `vid_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.mp4`;
          tmpFile = path.join(os.tmpdir(), tmpName);
          await fs.promises.writeFile(tmpFile, media);

          const cmd = `ffprobe -v quiet -print_format json -show_format -show_streams "${tmpFile}"`;
          const { stdout } = await execPromise(cmd);
          const data = JSON.parse(stdout || '{}');

          const vStream = (data.streams || []).find(s => s.codec_type === 'video') || {};
          const aStream = (data.streams || []).find(s => s.codec_type === 'audio') || {};
          const fmt = data.format || {};

          const width = vStream.width || 0;
          const height = vStream.height || 0;
          const duration = parseFloat(fmt.duration || vStream.duration || 0);
          const fpsRaw = vStream.r_frame_rate || vStream.avg_frame_rate || '0/1';
          const [fNom, fDenom] = fpsRaw.split('/').map(Number);
          const fps = fDenom && fNom ? Math.round(fNom / fDenom) : '-';
          const vCodec = (vStream.codec_name || '-').toUpperCase();
          const aCodec = (aStream.codec_name || 'pecado de audio').toUpperCase();
          const bitRate = fmt.bit_rate ? `${Math.round(fmt.bit_rate / 1000)} kbps` : '-';
          const size = media.length ? formatBytes(media.length) : formatBytes(fmt.size || 0);
          const formatName = (fmt.format_long_name || fmt.format_name || 'MP4').split(',')[0];

          const totalPixels = width && height ? (width * height).toLocaleString('id-ID') : '-';
          const aspect = width && height ? `${(width / height).toFixed(2)} (${width}:${height})` : '-';

          const teks = `🎬 *IDENTIFICADOR DE METADATOS Y ESPECIFICACIONES DE VIDEO*\n\n` +
              `• 📐 *Resolusi (Px):* ${width} x ${height} px\n` +
              `• 🔍 *Total de píxeles:* ${totalPixels} píxeles\n` +
              `• 🖼️ *Aspect Ratio:* ${aspect}\n` +
              `• ⏱️ *⏱️ *ᴅᴜʀᴀsɪ:** ${formatDuration(duration)} (${duration.toFixed(1)}s)\n` +
              `• 🎞️ *Frame Rate (FPS):* ${fps} FPS\n` +
              `• 📦 *Formato de contenedor:* ${formatName}\n` +
              `• 🎥 *Códec de vídeo:* ${vCodec}\n` +
              `• 🔊 *Códec de audio:* ${aCodec}\n` +
              `• ⚡ *Bitrate:* ${bitRate}\n` +
              `• 💾 *Tamaño del archivo:* ${size}\n\n` +
              `_¡Vídeo identificado!_`;

          reply(teks);
      } catch (err) {
          console.error('[cekvideo error]:', err);
          reply(`❌ FAIL lectura de metadatos de vídeo: ${err.message || err}`);
      } finally {
          if (tmpFile && fs.existsSync(tmpFile)) {
              await fs.promises.unlink(tmpFile).catch(() => null);
          }
      }
  };

  handler.category = 'tools';

export { pluginConfig as config, handler }
