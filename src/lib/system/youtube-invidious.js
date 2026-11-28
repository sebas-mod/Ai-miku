import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg'
import ffmpeg from 'fluent-ffmpeg'

ffmpeg.setFfmpegPath(ffmpegInstaller.path)

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const INVIDIOUS_API_URLS = [
  'https://inv.nadeko.net',
  'https://invidious.nerdvpn.de',
  'https://yewtu.be',
  'https://invidious.fdn.fr'
]
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

function isTimeout(error) {
  return error?.name === 'TimeoutError' || /aborted due to timeout/i.test(String(error?.message || ''))
}

async function fetchWithRetry(url, options = {}, attempts = 2) {
  let lastError = null
  for (let index = 0; index < attempts; index += 1) {
    try {
      const response = await fetch(url, { ...options, signal: AbortSignal.timeout(options.timeoutMs || 30000) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response
    } catch (error) {
      lastError = error
      if (index < attempts - 1) await delay(400 * (index + 1))
    }
  }
  throw lastError || new Error('No se pudo conectar.')
}

function apiUrl(base, path) {
  const url = new URL(base)
  if (!url.href.endsWith('/')) url.href += '/'
  return new URL(path, url.href)
}

async function invJson(path, params = {}) {
  let lastError = null
  for (const base of INVIDIOUS_API_URLS) {
    const url = apiUrl(base, path)
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value))
    }
    try {
      const response = await fetchWithRetry(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json, text/plain, */*', 'Accept-Language': 'en-US,en;q=0.9' },
        timeoutMs: 30000
      }, 2)
      return await response.json()
    } catch (error) { lastError = error }
  }
  if (isTimeout(lastError)) throw new Error('La API de YouTube tardó demasiado; intentá de nuevo.')
  throw lastError || new Error('No se pudo consultar la API de YouTube.')
}

function extractVideoId(input) {
  const value = String(input || '').trim()
  if (/^[a-zA-Z0-9_-]{11}$/.test(value)) return value
  const match = value.match(/(?:youtube\.com\/(?:watch\?(?:[^#]*?&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/|music\.youtube\.com\/watch\?(?:[^#]*?&)?v=)([a-zA-Z0-9_-]{11})/i)
  return match?.[1] || null
}

function qualityNumber(format) {
  return Number(String(format?.qualityLabel || '').replace(/\D/g, '')) || 0
}

function selectAudio(data) {
  const formats = Array.isArray(data.adaptiveFormats) ? data.adaptiveFormats : []
  const m4a = formats.filter(f => /^audio\/mp4/.test(f.type || '') && f.url).sort((a, b) => Number(b.bitrate || 0) - Number(a.bitrate || 0))
  const opus = formats.filter(f => /^audio\/(webm|ogg)/.test(f.type || '') && f.url).sort((a, b) => Number(b.bitrate || 0) - Number(a.bitrate || 0))
  const chosen = m4a[0] || opus[0]
  if (!chosen) return null
  return { url: chosen.url, container: chosen.container || (m4a.length ? 'm4a' : 'ogg'), mimetype: m4a.length ? 'audio/mp4' : 'audio/ogg; codecs=opus', bitrate: Number(chosen.bitrate || 0) }
}

function selectVideo(data) {
  const progressive = (Array.isArray(data.formatStreams) ? data.formatStreams : [])
    .filter(f => /^video\//.test(f.type || '') && f.url)
    .sort((a, b) => qualityNumber(b) - qualityNumber(a))[0]
  if (progressive) return { url: progressive.url, progressive: true, qualityLabel: progressive.qualityLabel || '', mimetype: (progressive.type || '').includes('webm') ? 'video/webm' : 'video/mp4' }
  const formats = (Array.isArray(data.adaptiveFormats) ? data.adaptiveFormats : [])
    .filter(f => /^video\/mp4/.test(f.type || '') && f.url && f.qualityLabel)
    .sort((a, b) => Math.abs(qualityNumber(a) - 720) - Math.abs(qualityNumber(b) - 720) || qualityNumber(b) - qualityNumber(a))
  const chosen = formats[0]
  if (!chosen) return null
  return { url: chosen.url, progressive: false, qualityLabel: chosen.qualityLabel, mimetype: 'video/mp4' }
}

export async function getYouTubeVideo(videoId) {
  const id = extractVideoId(videoId)
  if (!id) throw new Error('ID de YouTube inválido.')
  const data = await invJson(`videos/${encodeURIComponent(id)}`, { local: 'true' })
  if (data.type !== 'video' || !data.videoId) throw new Error('No se pudo obtener el vídeo de YouTube.')
  if (data.liveNow) throw new Error('No se pueden descargar transmisiones en vivo.')
  const cover = (Array.isArray(data.videoThumbnails) ? data.videoThumbnails : []).find(t => t.quality === 'high')?.url || data.videoThumbnails?.[0]?.url || null
  return { id: data.videoId, title: String(data.title || '').trim(), author: String(data.author || '').trim(), duration: Number(data.lengthSeconds || 0), cover, audio: selectAudio(data), video: selectVideo(data) }
}

export async function resolveYouTube(input) {
  const value = String(input || '').trim()
  if (!value) throw new Error('Falta la consulta o URL de YouTube.')
  const id = extractVideoId(value)
  if (id) return getYouTubeVideo(id)
  const results = await invJson('search', { q: value, type: 'video', sort_by: 'relevance' })
  const first = (Array.isArray(results) ? results : []).find(item => item.type === 'video' && item.videoId)
  if (!first) throw new Error('No se encontraron vídeos para esa consulta.')
  return getYouTubeVideo(first.videoId)
}

export async function downloadBuffer(url, options = {}) {
  if (!/^https?:\/\//i.test(url || '')) throw new Error('La API no devolvió una URL de medios válida.')
  const maxBytes = options.maxBytes || 50 * 1024 * 1024
  let response
  try {
    response = await fetchWithRetry(url, { headers: { 'User-Agent': USER_AGENT, Accept: '*/*', 'Accept-Language': 'en-US,en;q=0.9', Referer: 'https://www.youtube.com/' }, timeoutMs: options.timeoutMs || 90000 }, 2)
  } catch (error) {
    if (isTimeout(error)) throw new Error('La descarga de YouTube tardó demasiado; intentá de nuevo.')
    throw error
  }
  const contentLength = Number(response.headers.get('content-length') || 0)
  if (contentLength > maxBytes) throw new Error('El archivo es demasiado grande.')
  if (!response.body) return Buffer.from(await response.arrayBuffer())
  const reader = response.body.getReader()
  const chunks = []
  let total = 0
  try {
    while (true) {
      const { done, value: chunk } = await reader.read()
      if (done) break
      total += chunk.length
      if (total > maxBytes) { await reader.cancel(); throw new Error('El archivo es demasiado grande.') }
      chunks.push(Buffer.from(chunk))
    }
  } finally { reader.releaseLock() }
  return Buffer.concat(chunks)
}

export async function downloadAudio(input, options = {}) {
  const media = typeof input === 'object' && input?.id ? input : await getYouTubeVideo(input)
  if (!media.audio) throw new Error('Este vídeo no tiene audio disponible.')
  const buffer = await downloadBuffer(media.audio.url, { maxBytes: options.maxBytes || 20 * 1024 * 1024 })
  return { media, buffer, mimetype: media.audio.mimetype, container: media.audio.container }
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    ffmpeg().outputOptions([]) // noop
    const cmd = ffmpeg()
    // use spawn-like via fluent? easier to use ffmpeg-installer path directly
    import('node:child_process').then(({ spawn }) => {
      const p = spawn(ffmpegInstaller.path, args, { stdio: ['ignore', 'ignore', 'pipe'] })
      let err = ''
      p.stderr.on('data', d => { err += d })
      p.on('error', reject)
      p.on('close', code => code === 0 ? resolve() : reject(new Error(err.slice(-300) || `ffmpeg salió con código ${code}`)))
    }).catch(reject)
  })
}

export async function downloadVideo(input, options = {}) {
  const media = typeof input === 'object' && input?.id ? input : await getYouTubeVideo(input)
  if (!media.video) throw new Error('Este vídeo no tiene vídeo MP4 disponible.')
  const maxBytes = options.maxBytes || 50 * 1024 * 1024
  if (media.video.progressive) {
    const buffer = await downloadBuffer(media.video.url, { maxBytes })
    return { media, buffer, mimetype: media.video.mimetype }
  }
  if (!media.audio) throw new Error('Este vídeo no tiene audio para unir con el vídeo.')
  const dir = await mkdtemp(join(tmpdir(), 'ytplay-'))
  try {
    const videoPath = join(dir, 'video.mp4')
    const audioPath = join(dir, 'audio.m4a')
    const outputPath = join(dir, 'output.mp4')
    const [videoBuffer, audioBuffer] = await Promise.all([
      downloadBuffer(media.video.url, { maxBytes }),
      downloadBuffer(media.audio.url, { maxBytes: 20 * 1024 * 1024 })
    ])
    await writeFile(videoPath, videoBuffer)
    await writeFile(audioPath, audioBuffer)
    await runFfmpeg(['-y', '-i', videoPath, '-i', audioPath, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', outputPath])
    const buffer = await readFile(outputPath)
    if (buffer.length > maxBytes) throw new Error('El archivo es demasiado grande.')
    return { media, buffer, mimetype: 'video/mp4' }
  } finally { await rm(dir, { recursive: true, force: true }) }
}
