import axios from 'axios'
import fs from 'node:fs'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg'
import { MikuRuntime } from '../../src/lib/system/bridge.js'
import { startLoading } from '../../src/lib/core/menu-loading.js'
import { downloadTikTokAuto, normalizeTikTokLink } from '../../src/lib/features/tiktok-autodl.js'

const pluginConfig = {
  name: 'tiktok1',
  alias: ['tiktok', 'tt', 'tiktokdl', 'ttmp3', 'tiktokmp3', 'ttmusic', 'ttmusica', 'ttimg', 'imagentiktok'],
  category: 'download',
  description: 'Descarga videos, carruseles o audio de TikTok usando un único plugin.',
  usage: '.tiktok1 <url o búsqueda> [audio|musica|fotos]',
  example: '.tiktok1 https://vt.tiktok.com/xxx',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36'
const run = promisify(execFile)
const FFMPEG = ffmpegInstaller?.path || 'ffmpeg'

async function searchTikTok(query) {
  const providers = [
    async () => {
      const { data } = await axios.get('https://api.nexray.eu.cc/search/tiktok', {
        params: { q: query },
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        timeout: 20000,
      })
      const video = (Array.isArray(data?.result) ? data.result : []).find((item) => item?.id)
      if (!video) throw new Error('No hubo resultados de búsqueda.')
      const author = video.author?.unique_id || video.author?.nickname || video.author?.fullname || 'tiktok'
      return `https://www.tiktok.com/@${author}/video/${video.id}`
    },
    async () => {
      const { data } = await axios.get('https://www.tikwm.com/api/feed/search', {
        params: { keywords: query, count: 1 },
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        timeout: 20000,
      })
      const video = data?.data?.videos?.[0]
      if (!video?.video_id || !video.author?.unique_id) throw new Error('No hubo resultados de búsqueda.')
      return `https://www.tiktok.com/@${video.author.unique_id}/video/${video.video_id}`
    },
  ]
  for (const provider of providers) {
    try { return await provider() } catch {}
  }
  throw new Error(`No encontré videos de TikTok para "${query}".`)
}

async function resolveUrl(input) {
  return /https?:\/\//i.test(input) ? normalizeTikTokLink(input) : searchTikTok(input)
}

async function downloadMusic(url) {
  const { data } = await axios.get('https://www.tikwm.com/api/', {
    params: { url, hd: 1 },
    headers: { 'User-Agent': UA, Accept: 'application/json' },
    timeout: 30000,
  })
  const musicUrl = data?.code === 0 ? data.data?.music : null
  if (!musicUrl) throw new Error('TikTok no devolvió la pista de música.')
  const response = await axios.get(musicUrl, {
    responseType: 'arraybuffer',
    timeout: 60000,
    maxContentLength: 64 * 1024 * 1024,
    headers: { 'User-Agent': UA, Referer: 'https://www.tiktok.com/' },
  })
  const buffer = Buffer.from(response.data)
  if (buffer.length <= 1000) throw new Error('La pista de música está vacía o incompleta.')
  return { buffer, title: String(data.data?.title || 'TikTok'), author: data.data?.author?.nickname || data.data?.author?.unique_id || 'TikTok' }
}

async function extractAudio(videoBuffer) {
  const tmpDir = path.join(process.cwd(), 'database', 'tmp')
  fs.mkdirSync(tmpDir, { recursive: true })
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const inputPath = path.join(tmpDir, `tiktok-audio-${stamp}.mp4`)
  const outputPath = path.join(tmpDir, `tiktok-audio-${stamp}.mp3`)
  try {
    fs.writeFileSync(inputPath, videoBuffer)
    await run(FFMPEG, ['-y', '-i', inputPath, '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', '-f', 'mp3', outputPath], {
      timeout: 120000,
      maxBuffer: 16 * 1024 * 1024,
    })
    if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size <= 1000) {
      throw new Error('No se pudo extraer el audio del video TikTok.')
    }
    return fs.readFileSync(outputPath)
  } finally {
    for (const file of [inputPath, outputPath]) {
      try { if (fs.existsSync(file)) fs.unlinkSync(file) } catch {}
    }
  }
}

async function sendPhotos(client, chat, result, m) {
  if (result.kind !== 'photos' || !result.photos?.length) {
    throw new Error('Esta publicación no contiene un carrusel de fotos.')
  }
  const caption = `🖼️ *FOTOS DE TIKTOK*\n\n📝 ${result.title || 'Carrusel'}\nTotal: ${result.photos.length}`
  const album = result.photos.map((buffer, index) => ({
    type: 'image', buffer, caption: index === 0 ? caption : '',
  }))
  if (typeof MikuRuntime.sendAlbum === 'function') {
    await MikuRuntime.sendAlbum(client, chat, album, { quoted: m })
  } else {
    for (const item of album) {
      await client.sendMessage(chat, { image: item.buffer, caption: item.caption }, { quoted: m })
    }
  }
}

async function handler(m, { conn, sock, text, usedPrefix, command }) {
  const client = conn || sock
  const prefix = usedPrefix || m.prefix || '.'
  const invoked = String(command || m.command || 'tiktok1').toLowerCase().replace(/^\./, '')
  let input = String(m.quoted?.text || text || (m.args || []).join(' ') || '').trim()
  let mode = 'video'
  if (['ttmp3', 'tiktokmp3'].includes(invoked)) mode = 'audio'
  if (['ttmusic', 'ttmusica'].includes(invoked)) mode = 'music'
  if (['ttimg', 'imagentiktok'].includes(invoked)) mode = 'photos'

  if (invoked === 'tiktok1' && input) {
    const match = input.match(/^(audio|mp3|musica|music|fotos|imagenes|image)\s+/i)
    if (match) {
      const word = match[1].toLowerCase()
      mode = ['audio', 'mp3'].includes(word) ? 'audio' : ['fotos', 'imagenes', 'image'].includes(word) ? 'photos' : 'music'
      input = input.slice(match[0].length).trim()
    }
  }

  if (!input) {
    return m.reply(`Ejemplos:\n${prefix}tiktok1 https://vt.tiktok.com/xxx\n${prefix}tiktok1 audio https://vt.tiktok.com/xxx\n${prefix}tiktok1 fotos https://vt.tiktok.com/xxx\n${prefix}tiktok1 musica kurumi edit`)
  }

  await Promise.resolve(m.react?.('⏳')).catch(() => {})
  let loading
  try {
    loading = await startLoading(client, m.chat, mode === 'music' ? 'música de TikTok' : mode === 'audio' ? 'audio de TikTok' : mode === 'photos' ? 'fotos de TikTok' : 'descarga de TikTok')

    if (mode === 'music') {
      const url = await resolveUrl(input)
      const result = await downloadMusic(url)
      await client.sendMessage(m.chat, {
        audio: result.buffer,
        mimetype: 'audio/mpeg',
        fileName: `${result.title.replace(/[\\/:*?"<>|]/g, '_')}.mp3`,
        caption: `🎵 *TIKTOK MUSIC*\n\nTítulo: ${result.title}\nSubido por: ${result.author}`,
      }, { quoted: m })
    } else {
      const url = await resolveUrl(input)
      const result = await downloadTikTokAuto(url)
      if (mode === 'photos') {
        await sendPhotos(client, m.chat, result, m)
      } else if (mode === 'audio') {
        if (result.kind !== 'video' || !result.buffer) throw new Error('No se puede extraer audio de un carrusel de fotos.')
        const audio = await extractAudio(result.buffer)
        await client.sendMessage(m.chat, { audio, mimetype: 'audio/mpeg', fileName: 'TikTok_Audio.mp3' }, { quoted: m })
      } else if (result.kind === 'photos') {
        await sendPhotos(client, m.chat, result, m)
      } else if (result.kind === 'video' && result.buffer) {
        await client.sendMessage(m.chat, {
          video: result.buffer,
          mimetype: 'video/mp4',
          caption: `🎵 *TIKTOK*\n\n📝 ${result.title || 'Video de TikTok'}`,
        }, { quoted: m })
      } else {
        throw new Error('El proveedor no devolvió un medio válido.')
      }
    }

    await loading.finish()
    await Promise.resolve(m.react?.('✅')).catch(() => {})
  } catch (error) {
    await loading?.finish?.().catch(() => {})
    console.error('[TikTok1]', error?.message || error)
    await Promise.resolve(m.react?.('❌')).catch(() => {})
    await m.reply(`❌ No pude completar la descarga de TikTok: ${error?.message || 'inténtalo más tarde.'}`)
  }
}

export { pluginConfig as config, handler }
