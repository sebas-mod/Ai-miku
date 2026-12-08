/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ creator/dev: arthazy
————–· 「 YT: ARTHAZYY 」·–————
 */
/**
 * ✦ Ai Miku — Edición de imágenes con IA
 * ✦ Ubicación : plugins/maker/maker-editimg.js
 */
import fs from 'fs';
import axios from 'axios';
import FormData from 'form-data';

const pluginConfig = {
  name: 'editimg',
  alias: ['img2img', 'editimage', 'editarimagen'],
  category: 'maker',
  description: 'Edita una imagen con inteligencia artificial a partir de un prompt.',
  usage: '.editimg <instrucción> (responde o envía una imagen)',
  example: '.editimg convierte a estilo anime japonés',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 3,
  isEnabled: true,
};

async function getMediaBuffer(m, client) {
  // Detectar imagen directa o citada
  const q = m.quoted ? m.quoted : m;
  const mime =
    q.mimetype ||
    q.message?.imageMessage?.mimetype ||
    m.message?.imageMessage?.mimetype ||
    (q.isImage ? 'image/jpeg' : '') ||
    '';
  if (!/image/i.test(mime)) return null;

  // Intentar download nativo
  if (typeof q.download === 'function') {
    try {
      const buf = await Promise.race([
        q.download(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 60000)),
      ]);
      if (Buffer.isBuffer(buf)) return buf;
    } catch (_) {}
  }
  if (client?.downloadMediaMessage) {
    try {
      const buf = await client.downloadMediaMessage(q);
      if (Buffer.isBuffer(buf)) return buf;
    } catch (_) {}
  }
  if (client?.downloadAndSaveMediaMessage) {
    try {
      const tmpPath = await client.downloadAndSaveMediaMessage(q);
      if (tmpPath && fs.existsSync(tmpPath)) {
        const buf = fs.readFileSync(tmpPath);
        try { fs.unlinkSync(tmpPath); } catch (_) {}
        return buf;
      }
    } catch (_) {}
  }
  return null;
}

async function handler(m, { conn, sock }) {
  const client = conn || sock || global.mainSock;
  const prefijo = m.prefix || '.';

  const texto = String(m.text || '').trim();
  // Si responde a una imagen con caption, usarlo como prompt
  let prompt = texto;
  if (!prompt && m.quoted?.text && !/image/i.test(m.quoted?.mimetype || '')) prompt = String(m.quoted.text).trim();
  if (!prompt && m.msg?.caption && !/image/i.test(m.mimetype || '')) prompt = String(m.msg.caption).trim();

  if (!prompt) {
    return m.reply(
      `⚠️ *Falta la instrucción de edición.*\n\n` +
      `*Ejemplo:*\n` +
      `${prefijo}editimg convierte a estilo anime japonés\n` +
      `${prefijo}editimg hitamkan kulit wajah\n\n` +
      `_Responde a una imagen o envíala con el comando._`
    );
  }

  const imgBuffer = await getMediaBuffer(m, client);
  if (!imgBuffer) {
    return m.reply(
      `⚠️ *Envía o responde a una imagen* con el comando.\n\n` +
      `*Ejemplo:*\n${prefijo}editimg convierte a estilo anime japonés`
    );
  }

  await m.react('🕒');
  if (global.mess?.wait) m.reply(global.mess.wait);

  try {
    const form = new FormData();
    form.append('media', imgBuffer, 'image1.jpg');
    form.append('prompt', prompt);
    form.append('filename', 'image1.jpg');

    const apiKey = global.APIKeys?.['https://api.kyzzz.xyz'] || '';
    const apiUrl = typeof global.API === 'function'
      ? global.API('kyzz', '/api/ai-image/edit-image', {}, 'apikey')
      : `https://api.kyzzz.xyz/api/ai-image/edit-image?apikey=${apiKey}`;

    const res = await axios.post(apiUrl, form, {
      headers: form.getHeaders(),
      responseType: 'arraybuffer',
      timeout: 180000,
    });

    const contentType = res.headers['content-type'] || '';
    let resultBuffer = null;

    if (contentType.includes('application/json')) {
      const jsonStr = Buffer.from(res.data).toString('utf-8');
      const json = JSON.parse(jsonStr);
      if (json.status === false || json.error) {
        throw new Error(json.message || json.error || 'No se pudo editar la imagen.');
      }
      if (json.url || json.result || json.image) {
        const imgRes = await axios.get(json.url || json.result || json.image, { responseType: 'arraybuffer', timeout: 60000 });
        resultBuffer = Buffer.from(imgRes.data);
      } else {
        throw new Error('La respuesta de la API no contiene una imagen.');
      }
    } else {
      resultBuffer = Buffer.from(res.data);
    }

    const caption = `🎨 *AI EDIT IMAGE*\n\n` +
      `📝 *Prompt:* ${prompt}\n` +
      `✨ *API:* api.kyzzz.xyz`;

    if (typeof client?.sendButtons === 'function') {
      await client.sendButtons(m.chat, {
        image: resultBuffer,
        text: caption,
        footer: global.namaBot || 'Ai Miku',
        buttons: [
          { displayText: '🌐 Visitar REST API', url: 'https://api.kyzzz.xyz' },
        ],
      }, { quoted: m });
    } else {
      await client.sendMessage(m.chat, { image: resultBuffer, caption }, { quoted: m });
    }

    await m.react('✅');
  } catch (e) {
    console.error('[EDITIMG ERROR]', e.message || e);
    await m.react('❌');
    let errorMsg = e.message;
    if (e.response?.data) {
      try {
        const parsed = JSON.parse(Buffer.from(e.response.data).toString('utf-8'));
        errorMsg = parsed.message || parsed.error || errorMsg;
      } catch (_) {}
    }
    await m.reply(`❌ *No se pudo editar la imagen:*\n${errorMsg || 'Ocurrió un error en el servidor.'}`);
  }
}

export { pluginConfig as config, handler };
export default handler;
