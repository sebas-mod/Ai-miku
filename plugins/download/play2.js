import { downloadAudio, downloadVideo, resolveYouTube } from '../../src/lib/system/youtube-invidious.js'

const pluginConfig = {
    name: "play2",
    alias: ['reproducir2', 'audio2', 'yt', 'youtube', 'musica2'],
    category: "download",
    description: "Descarga música o vídeo de YouTube (Invidious): .play2 <consulta|url> [audio|video]",
    usage: ".play2 <consulta|url> [audio|video]",
    example: ".play2 canción de ejemplo",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 1,
    isEnabled: true
}

const MODES = {
  audio: 'audio', musica: 'audio', música: 'audio', mp3: 'audio', song: 'audio', '-a': 'audio', '--audio': 'audio',
  video: 'video', vid: 'video', mp4: 'video', '-v': 'video', '--video': 'video'
}

function quotedText(m) {
  const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
  return quoted?.conversation || quoted?.extendedTextMessage?.text || ''
}

function parseRequest(m) {
  const parts = (m.text || '').trim().split(/\s+/).filter(Boolean)
  const fromQuoted = !parts.length ? quotedText(m).trim().split(/\s+/).filter(Boolean) : []
  const all = parts.length ? parts : fromQuoted
  const modeToken = all.find(part => Object.hasOwn(MODES, part.toLowerCase()))
  const mode = modeToken ? MODES[modeToken.toLowerCase()] : 'audio'
  const input = all.filter(part => part !== modeToken).join(' ').trim()
  if (!input) return null
  return { input, mode }
}

function safeFileName(value) {
  return String(value || 'audio').replace(/[^\w.-]+/g, '_').slice(0, 80)
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0))
  if (!total) return ''
  const h = Math.floor(total / 3600)
  const min = Math.floor((total % 3600) / 60)
  const sec = total % 60
  const parts = []
  if (h) parts.push(`${h}h`)
  if (min) parts.push(`${min}min`)
  if (sec) parts.push(`${sec}seg`)
  return parts.join(', ')
}

function durationText(seconds) {
  const formatted = formatDuration(seconds)
  return formatted ? `Duración ${formatted}` : ''
}

function caption(media, mode, input) {
  const lines = [`╭━━━〔 *YOUTUBE PLAY2* 〕━━━╮`]
  if (input) lines.push(`┃ 🔎 *Consulta:* ${input.slice(0, 120)}`)
  if (media.title) lines.push(`┃ 🎵 *Título:* ${media.title.slice(0, 120)}`)
  if (media.author) lines.push(`┃ 👤 *Autor:* ${media.author}`)
  const duration = durationText(media.duration)
  if (duration) lines.push(`┃ ⏱️ *${duration}*`)
  lines.push(`┃ 📦 *Modo:* ${mode === 'video' ? 'vídeo' : 'audio'}`)
  if (media.id) lines.push(`┃ 🆔 *ID:* ${media.id}`)
  lines.push(`╰━━━━━━━━━━━━━━━━━━━━╯`)
  return lines.join('\n')
}

async function handler(m, { conn, usedPrefix, command }) {
  const request = parseRequest(m)
  if (!request) {
    return m.reply(
      `*YOUTUBE PLAY2*\n\n` +
      `Uso: *${usedPrefix + command} <consulta|url> [audio|video]*\n` +
      `Ejemplo: *${usedPrefix + command} canción de ejemplo*\n` +
      `Ejemplo: *${usedPrefix + command} https://www.youtube.com/watch?v=VIDEO_ID video*`
    )
  }

  const { input, mode } = request
  await m.react('⏳').catch(() => {})

  try {
    const media = await resolveYouTube(input)
    if (mode === 'video') {
      const result = await downloadVideo(media)
      await conn.sendMessage(m.chat, {
        video: result.buffer,
        caption: caption(media, mode, input),
        mimetype: result.mimetype
      }, { quoted: m })
    } else {
      const details = caption(media, mode, input)
      const image = media.cover || `https://i.ytimg.com/vi/${media.id}/hqdefault.jpg`
      await conn.sendMessage(m.chat, { image: { url: image }, caption: details }, { quoted: m }).catch(() => m.reply(details))
      const result = await downloadAudio(media)
      await conn.sendMessage(m.chat, {
        audio: result.buffer,
        mimetype: result.mimetype || 'audio/mp4',
        ptt: false,
        fileName: `${safeFileName(media.title || media.id)}.${result.container || 'm4a'}`
      }, { quoted: m })
    }
    await m.react('✅').catch(() => {})
  } catch (error) {
    console.error('[PLAY2]', error)
    await m.react('❌').catch(() => {})
    await m.reply(`❌ ${error.message || 'No se pudo descargar de YouTube.'}`)
  }
}

export { pluginConfig as config, handler }
