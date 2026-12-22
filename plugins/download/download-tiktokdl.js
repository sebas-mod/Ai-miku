import { MikuRuntime } from '../../src/lib/system/bridge.js'
import axios from 'axios'

const sendAlbum = MikuRuntime.sendAlbum
const API_URL = 'https://www.tikwm.com/api/'
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'

function absoluteMediaUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const url = new URL(value, 'https://www.tikwm.com')
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString('es-ES')
}

function formatDate(value) {
  const timestamp = Number(value || 0)
  if (!timestamp) return '-'
  const date = new Date(timestamp < 1_000_000_000_000 ? timestamp * 1000 : timestamp)
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('es-ES')
}

async function tiktokDl(url) {
  const response = await axios.get(API_URL, {
    params: { url, count: 12, cursor: 0, web: 1, hd: 1 },
    headers: {
      Accept: 'application/json, text/plain, */*',
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      Origin: 'https://www.tikwm.com',
      Referer: 'https://www.tikwm.com/',
      'User-Agent': UA,
    },
    timeout: 30_000,
  })
  const result = response.data?.data
  if (!result) throw new Error(response.data?.msg || 'TikWM no devolvió contenido.')

  const data = []
  const images = Array.isArray(result.images) ? result.images.map(absoluteMediaUrl).filter(Boolean) : []
  if (images.length) {
    for (const image of images) data.push({ type: 'photo', url: image })
  } else {
    for (const [type, value] of [
      ['watermark', result.wmplay],
      ['nowatermark', result.play],
      ['nowatermark_hd', result.hdplay],
    ]) {
      const mediaUrl = absoluteMediaUrl(value)
      if (mediaUrl) data.push({ type, url: mediaUrl })
    }
  }
  if (!data.length) throw new Error('TikWM no devolvió enlaces de vídeo o imágenes.')

  const music = result.music_info || {}
  const author = result.author || {}
  return {
    status: true,
    title: result.title || '',
    taken_at: formatDate(result.create_time),
    region: result.region || '-',
    id: result.id || '',
    durations: Number(result.duration || 0),
    duration: `${Number(result.duration || 0)} Seconds`,
    cover: absoluteMediaUrl(result.cover),
    data,
    music_info: {
      id: music.id || '',
      title: music.title || 'Original Sound',
      author: music.author || author.nickname || '',
      album: music.album || null,
      url: absoluteMediaUrl(music.play || result.music),
    },
    stats: {
      views: formatNumber(result.play_count),
      likes: formatNumber(result.digg_count),
      comment: formatNumber(result.comment_count),
      share: formatNumber(result.share_count),
      download: formatNumber(result.download_count),
    },
    author: {
      id: author.id || '',
      fullname: author.unique_id || '',
      nickname: author.nickname || author.unique_id || 'TikTok',
      avatar: absoluteMediaUrl(author.avatar),
    },
  }
}

const pluginConfig = {
  name: 'tiktokdl',
  alias: [],
  category: 'download',
  description: 'Descarga videos y carruseles de TikTok sin marca de agua.',
  usage: '.tiktokdl <url>',
  example: '.tiktokdl https://vt.tiktok.com/xxx',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
}

async function handler(m, { sock }) {
  const text = String(m.text || '').trim()
  const prefix = m.prefix || '.'
  const command = m.command || 'tiktokdl'
  if (!text) {
    await m.react?.('❌')
    return m.reply(`📌 Ejemplo: *${prefix}${command} https://vt.tiktok.com/...*`)
  }
  if (!/https?:\/\/(?:www\.)?(?:vt|vm)\.tiktok\.com|https?:\/\/(?:www\.)?tiktok\.com\//i.test(text)) {
    await m.react?.('❌')
    return m.reply('❌ Envíame un enlace válido de TikTok.')
  }

  await m.react?.('🕕')
  try {
    const result = await tiktokDl(text)
    const caption =
      `🎵 *DESCARGADOR DE TIKTOK*\n\n` +
      `- Autor: *${result.author.nickname}* (@${result.author.fullname || '-'})\n` +
      `- Texto: ${result.title || '-'}\n` +
      `- Audio: ${result.music_info.title} - ${result.music_info.author || '-'}\n` +
      `- Duración: ${result.duration}\n` +
      `- Publicado: ${result.taken_at}\n` +
      `- Vistas: ${result.stats.views} · Me gusta: ${result.stats.likes}`

    if (result.durations > 0) {
      const video = result.data.find((item) => item.type === 'nowatermark_hd') || result.data.find((item) => item.type === 'nowatermark')
      if (!video) throw new Error('No hay vídeo descargable en la respuesta.')
      await sock.sendMessage(m.chat, {
        video: { url: video.url },
        mimetype: 'video/mp4',
        caption,
      }, { quoted: m })
    } else {
      const slides = result.data.filter((item) => item.type === 'photo' && item.url)
      if (!slides.length) throw new Error('No se encontraron imágenes del carrusel.')
      await sendAlbum(sock, m.chat, slides.map((slide, index) => ({
        type: 'image',
        url: slide.url,
        caption: index === 0 ? caption : '',
      })), { quoted: m })
    }
    await m.react?.('✅')
  } catch (error) {
    console.error('[TikTokDL]', error?.message || error)
    await m.react?.('❌')
    await m.reply(`No pude descargar el TikTok: ${error?.message || 'inténtalo de nuevo más tarde.'}`)
  }
}

export { pluginConfig as config, handler }
