import yts from 'yt-search'
import {
  extractVideoId,
  downloadYouTube,
  fetchAudioBuffer,
  DownloadError,
} from '../../src/lib/features/yt-download.js'
import { startLoading } from '../../src/lib/core/menu-loading.js'

const config = {
  name: 'play3',
  alias: ['play4'],
  category: 'download',
  description: 'Busca varios resultados de YouTube y permite elegir cuál descargar.',
  usage: '.play3 <búsqueda> | .play3 <número> [audio|video] | .play3 audio|video <ID o enlace>',
  example: '.play3 Soda Stereo',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 12,
  energi: 2,
  isEnabled: true,
}

const FORMATS = new Map([
  ['audio', 'mp3'], ['mp3', 'mp3'], ['cancion', 'mp3'], ['canción', 'mp3'],
  ['musica', 'mp3'], ['música', 'mp3'], ['video', 'mp4'], ['mp4', 'mp4'], ['vid', 'mp4'],
])
const RESULT_TTL = 5 * 60 * 1000
const searchCache = new Map()

function cacheKey(m) {
  return `${m.chat || ''}\u0000${m.sender || ''}`
}

function cleanText(value, limit = 120) {
  return String(value || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, limit)
}

function safeFilename(value) {
  return cleanText(value, 100).replace(/[\\/:*?"<>|]/g, '_') || 'youtube'
}

function durationOf(video) {
  return video.duration?.timestamp || video.timestamp || ''
}

async function sendButtons(sock, m, text, buttons) {
  try {
    await sock.relayMessage(m.chat, {
      buttonsMessage: {
        contentText: text,
        footerText: 'Miku · Play3',
        headerType: 1,
        buttons,
      },
    }, {})
  } catch {
    await m.reply(text)
  }
}

function makeFormatButtons(prefix, id) {
  return [
    { buttonId: `${prefix}play3 audio ${id}`, buttonText: { displayText: 'Audio' }, type: 1 },
    { buttonId: `${prefix}play3 video ${id}`, buttonText: { displayText: 'Video' }, type: 1 },
  ]
}

async function findVideos(query) {
  const result = await yts({ query })
  const videos = (result?.videos || []).filter((video) => video?.videoId && video?.title).slice(0, 5)
  if (!videos.length) throw new Error('No encontré resultados para esa búsqueda.')
  return videos
}

async function resolveVideo(query) {
  let id = ''
  try { id = extractVideoId(query) || '' } catch {}
  if (id) return { videoId: id, title: '', author: { name: '' }, duration: { timestamp: '' } }
  const videos = await findVideos(query)
  return videos[0]
}

async function deliver(m, sock, video, format) {
  const id = video.videoId || video.id
  if (!id) throw new Error('No pude identificar el video seleccionado.')
  const audio = format === 'mp3'
  const loading = await startLoading(sock, m.chat, audio ? 'audio de YouTube' : 'video de YouTube')
  let result
  try {
    result = await downloadYouTube(id, format)
  } finally {
    await loading.finish().catch(() => {})
  }
  const title = safeFilename(result?.title || video.title || 'YouTube')
  if (audio) {
    const buffer = await fetchAudioBuffer(result.url).catch(() => null)
    if (buffer?.length) {
      await sock.sendMessage(m.chat, {
        audio: buffer,
        mimetype: 'audio/mpeg',
        fileName: `${title}.mp3`,
        ptt: false,
      }, { quoted: m })
    } else {
      await sock.sendMessage(m.chat, {
        audio: { url: result.url },
        mimetype: 'audio/mpeg',
        fileName: `${title}.mp3`,
        ptt: false,
      }, { quoted: m })
    }
  } else {
    await sock.sendMessage(m.chat, {
      video: { url: result.url },
      mimetype: 'video/mp4',
      fileName: `${title}.mp4`,
      caption: `🎬 *${cleanText(result?.title || video.title || 'YouTube')}*`,
    }, { quoted: m })
  }
}

async function handler(m, { sock, conn }) {
  const client = sock || conn
  if (!client) return m.reply('❌ No hay conexión de WhatsApp disponible.')
  const prefix = m.prefix || '.'
  const args = [...(m.args || [])].map((arg) => String(arg))
  if (!args.length) {
    return m.reply(`🔎 *Play3: búsqueda con selección*\n\n• ${prefix}play3 <búsqueda> — muestra hasta 5 resultados\n• ${prefix}play3 2 — elige el segundo resultado\n• ${prefix}play3 2 audio — descarga directamente el segundo en audio\n• ${prefix}play3 video <enlace o ID> — descarga un resultado concreto`)
  }

  const first = args[0].toLowerCase()
  const requestedFormat = FORMATS.get(first) || null
  let selectedVideo = null
  let format = requestedFormat
  let query = requestedFormat ? args.slice(1).join(' ').trim() : args.join(' ').trim()
  const cache = searchCache.get(cacheKey(m))
  const isIndex = /^\d+$/.test(args[0]) && cache && cache.expiresAt > Date.now()

  if (isIndex) {
    const index = Number(args[0])
    selectedVideo = cache.videos[index - 1]
    if (!selectedVideo) return m.reply(`Elige un número entre 1 y ${cache.videos.length}.`)
    const maybeFormat = FORMATS.get(String(args[1] || '').toLowerCase())
    if (maybeFormat) format = maybeFormat
    query = selectedVideo.videoId
  }

  if (format && !query) return m.reply(`Indica una búsqueda, URL o ID. Ejemplo: ${prefix}play3 ${first} Soda Stereo`)

  try {
    if (!selectedVideo && !format) {
      await m.react?.('🔎')
      const videos = await findVideos(query)
      searchCache.set(cacheKey(m), { videos, expiresAt: Date.now() + RESULT_TTL })
      const lines = videos.map((video, index) => {
        const title = cleanText(video.title)
        const author = cleanText(video.author?.name || video.author?.channelName || 'YouTube', 55)
        const duration = durationOf(video)
        return `${index + 1}. *${title}*\n   ${author}${duration ? ` · ${duration}` : ''}\n   ${prefix}play3 ${index + 1}`
      })
      await m.reply(`🎧 *Resultados de Play3*\n\n${lines.join('\n\n')}\n\nElige un número y luego pulsa Audio o Video; también puedes usar *${prefix}play3 1 audio*.`)
      await m.react?.('✅')
      return
    }

    if (selectedVideo && !format) {
      await sendButtons(client, m,
        `🎵 *${cleanText(selectedVideo.title)}*\n${cleanText(selectedVideo.author?.name || 'YouTube')} · ${durationOf(selectedVideo) || 'duración desconocida'}\n\nElige el formato:`,
        makeFormatButtons(prefix, selectedVideo.videoId))
      return
    }

    if (!selectedVideo) selectedVideo = await resolveVideo(query)
    await m.react?.('⏳')
    await deliver(m, client, selectedVideo, format || 'mp3')
    await m.react?.('✅')
  } catch (error) {
    console.error('[PLAY3]', error)
    await m.react?.('❌')
    const message = error instanceof DownloadError ? error.message : error?.message || 'No pude procesar la descarga.'
    await m.reply(`❌ ${message}`)
  }
}

export { config, handler }
