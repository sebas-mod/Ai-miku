/**
 * Mejora una imagen con los proveedores HD ya integrados en Miku y fallback local.
 * El modo IA procesa el archivo en un proveedor externo; si no está disponible se usa Sharp localmente.
 */
import sharp from 'sharp'
import { MikuRuntime } from '../../src/lib/system/bridge.js'

const pluginConfig = {
  name: 'hd',
  alias: ['hd2', 'hdr', 'hdhd'],
  category: 'convert',
  description: 'Mejora la resolución de una imagen; usa IA externa cuando está disponible y fallback local.',
  usage: '.hd (respondiendo a una imagen)',
  example: '.hd',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
}

const MAX_INPUT_BYTES = 15 * 1024 * 1024
const MAX_OUTPUT_BYTES = 40 * 1024 * 1024
const MAX_SIDE = 4096
const MAX_PIXELS = 40_000_000

async function downloadFromMsg(m, client) {
  const q = m.quoted || m
  const mime = q.mimetype || q.msg?.mimetype || q.message?.[q.type]?.mimetype || ''
  let buffer = null
  if (typeof q.download === 'function') buffer = await q.download().catch(() => null)
  if ((!buffer || !buffer.length) && q === m && typeof m.download === 'function') {
    buffer = await m.download().catch(() => null)
  }
  if ((!buffer || !buffer.length) && client?.downloadMediaMessage) {
    buffer = await client.downloadMediaMessage(q).catch(() => null)
  }
  return buffer?.length ? { buffer, mime } : null
}

async function validateImage(buffer, maxBytes = MAX_OUTPUT_BYTES) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 512 || buffer.length > maxBytes) {
    throw new Error('El archivo está vacío o supera el límite permitido.')
  }
  const meta = await sharp(buffer, { limitInputPixels: MAX_PIXELS, failOn: 'error' }).metadata()
  if (!['jpeg', 'png', 'webp'].includes(meta.format) || !meta.width || !meta.height || meta.width * meta.height > MAX_PIXELS) {
    throw new Error('El archivo no es una imagen compatible o sus dimensiones son excesivas.')
  }
  return meta
}

async function upscaleLocal(buffer, scale) {
  const meta = await validateImage(buffer, MAX_INPUT_BYTES)
  const targetW = Math.min(MAX_SIDE, Math.round(meta.width * scale))
  const targetH = Math.min(MAX_SIDE, Math.round(meta.height * scale))
  return sharp(buffer, { limitInputPixels: MAX_PIXELS, failOn: 'error' })
    .rotate()
    .resize({ width: targetW, height: targetH, fit: 'inside', withoutEnlargement: false, kernel: 'lanczos3' })
    .modulate({ brightness: 1.02, saturation: 1.05 })
    .sharpen({ sigma: 1.2, m1: 1.0, m2: 2.0 })
    .jpeg({ quality: 95, mozjpeg: true })
    .toBuffer()
}

async function handler(m, { conn, sock, usedPrefix = '.', command = 'hd' }) {
  const client = conn || sock
  const media = await downloadFromMsg(m, client)
  if (!media || !/^image\/(jpe?g|png|webp)$/i.test(media.mime)) {
    return m.reply(`✨ Envía una imagen o responde a ella con *${usedPrefix + command}*.`)
  }
  if (media.buffer.length > MAX_INPUT_BYTES) {
    return m.reply(`❌ La imagen supera el máximo de ${(MAX_INPUT_BYTES / 1024 / 1024).toFixed(0)} MB.`)
  }

  try {
    const sourceMeta = await validateImage(media.buffer, MAX_INPUT_BYTES)
    await m.react?.('⏳')
    let result = null
    let modeLabel = 'IA (proveedor externo)'
    try {
      if (typeof MikuRuntime.upscaleImage !== 'function') throw new Error('El helper HD compartido no está disponible')
      result = await MikuRuntime.upscaleImage(media.buffer, command === 'hdr' ? 4 : 2)
      await validateImage(result)
    } catch (error) {
      console.warn('[HD] Falló el proveedor IA; se usará Sharp local:', error.message)
      result = await upscaleLocal(media.buffer, command === 'hdr' ? 3 : 2)
      modeLabel = 'Procesamiento local (Lanczos + enfoque)'
    }

    let outputMeta = await validateImage(result)
    if (outputMeta.width > MAX_SIDE || outputMeta.height > MAX_SIDE) {
      result = await sharp(result, { limitInputPixels: MAX_PIXELS }).resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', kernel: 'lanczos3' }).jpeg({ quality: 94 }).toBuffer()
      outputMeta = await validateImage(result)
    }
    if (result.length > MAX_OUTPUT_BYTES) throw new Error('La imagen resultante supera el límite de tamaño.')

    await client.sendMessage(m.chat, {
      image: result,
      caption: `✨ *MEJORA DE CALIDAD DE IMAGEN*\n• Modo: ${modeLabel}\n• Resolución: ${sourceMeta.width}×${sourceMeta.height} → ${outputMeta.width}×${outputMeta.height}\n_AI MIKU_`,
    }, { quoted: m })
    await m.react?.('✅')
  } catch (error) {
    await m.react?.('❌')
    return m.reply(`❌ *No se pudo procesar HD:* ${error.message}`)
  }
}

export { pluginConfig as config, handler }
