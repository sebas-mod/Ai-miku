import axios from 'axios'
import * as cheerio from 'cheerio'

const GURA_V1 = 'https://api-gura-test.onrender.com/download/tiktok'
const GURA_V2 = 'https://api-gura-test.onrender.com/download/tiktok-v2'
const TIKWM = 'https://www.tikwm.com/api/'
const SAVETT = 'https://savett.cc/en1/download'
const MAX_BYTES = 64 * 1024 * 1024
const MAX_SLIDES = 10
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36'

function normalizeTikTokLink(raw) {
  const found = String(raw || '').match(/https?:\/\/[^\s<>"']+/i)?.[0]
  if (!found) throw new Error('Enlace de TikTok no válido.')
  const clean = found.replace(/[),.!?;]+$/, '')
  let url
  try { url = new URL(clean) } catch { throw new Error('Enlace de TikTok no válido.') }
  const host = url.hostname.toLowerCase()
  if (!['http:', 'https:'].includes(url.protocol) || (host !== 'tiktok.com' && !host.endsWith('.tiktok.com'))) {
    throw new Error('Envíame un enlace válido de TikTok.')
  }
  return url.href
}

function mediaUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const url = new URL(value.trim())
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

function listOf(value) {
  if (!Array.isArray(value)) return []
  return value.map((item) => mediaUrl(typeof item === 'string' ? item : item?.url || item?.image || item?.src)).filter(Boolean)
}

function parseGura(data, label) {
  const result = data?.result
  if (data?.status === false || !result) throw new Error(data?.message || data?.error || `${label} no devolvió datos.`)
  const download = result.download || {}
  const images = listOf(download.images || result.slides || result.images)
  const videoUrl = mediaUrl(
    result.video_nowm || result.hd || result.video_wm ||
    download.videoHD || download.video || download.video_hd || download.videoWatermark ||
    result.videoHD || result.video
  )
  if (!images.length && !videoUrl) throw new Error(`${label} no devolvió medios descargables.`)
  return { title: String(result.title || result.description || 'Video de TikTok'), images, videoUrl }
}

async function requestGura(endpoint, url, label) {
  const response = await axios.get(endpoint, {
    params: { url },
    headers: { Accept: 'application/json', 'User-Agent': UA },
    timeout: 45000,
    maxContentLength: 2 * 1024 * 1024,
    validateStatus: () => true,
  })
  if (response.status >= 400) throw new Error(`${label} respondió HTTP ${response.status}.`)
  return parseGura(response.data, label)
}

async function requestSaveTT(url) {
  const page = await axios.get(SAVETT, {
    headers: { 'User-Agent': UA },
    timeout: 30000,
    maxContentLength: 3 * 1024 * 1024,
  })
  const html = String(page.data || '')
  const csrf = html.match(/name="csrf_token" value="([^"]+)"/)?.[1]
  if (!csrf) throw new Error('SaveTT no entregó el token de sesión.')
  const cookie = (page.headers?.['set-cookie'] || []).map((item) => item.split(';')[0]).join('; ')
  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    Origin: 'https://savett.cc',
    Referer: SAVETT,
    'User-Agent': UA,
    ...(cookie ? { Cookie: cookie } : {}),
  }
  const response = await axios.post(SAVETT, `csrf_token=${encodeURIComponent(csrf)}&url=${encodeURIComponent(url)}`, {
    headers,
    timeout: 45000,
    maxContentLength: 5 * 1024 * 1024,
  })
  const $ = cheerio.load(String(response.data || ''))
  const images = []
  $('.carousel-item[data-data]').each((_, element) => {
    try {
      const raw = String($(element).attr('data-data') || '').replace(/&quot;/g, '"')
      const parsed = JSON.parse(raw)
      const values = Array.isArray(parsed.URL) ? parsed.URL : [parsed.URL]
      for (const value of values) {
        const checked = mediaUrl(value)
        if (checked) images.push(checked)
      }
    } catch {}
  })
  if (images.length) return { title: $('#video-info h3').first().text().trim() || 'Carrusel de TikTok', images, videoUrl: null }

  let videoUrl = null
  let title = $('#video-info h3').first().text().trim() || 'Video de TikTok'
  $('#formatselect option').each((_, element) => {
    if (videoUrl) return
    try {
      const label = $(element).text().toLowerCase()
      const raw = String($(element).attr('value') || '').replace(/&quot;/g, '"')
      const parsed = JSON.parse(raw)
      const values = Array.isArray(parsed.URL) ? parsed.URL : [parsed.URL]
      if (!label.includes('mp4') || label.includes('watermark')) return
      videoUrl = values.map(mediaUrl).find(Boolean) || null
    } catch {}
  })
  if (!videoUrl) throw new Error('SaveTT no encontró un video descargable.')
  return { title, images: [], videoUrl }
}

async function requestTikWM(url) {
  const response = await axios.get(TIKWM, {
    params: { url, hd: 1 },
    headers: { Accept: 'application/json', 'User-Agent': UA, Referer: 'https://www.tikwm.com/' },
    timeout: 25000,
    maxContentLength: 2 * 1024 * 1024,
  })
  const result = response.data?.data
  if (!result) throw new Error(response.data?.msg || 'TikWM no devolvió datos.')
  const images = listOf(result.images)
  const videoUrl = mediaUrl(result.hdplay || result.play || result.wmplay)
  if (!images.length && !videoUrl) throw new Error('TikWM no devolvió medios descargables.')
  return { title: String(result.title || 'Video de TikTok'), images, videoUrl }
}

async function downloadMedia(url) {
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 60000,
    maxContentLength: MAX_BYTES,
    maxBodyLength: MAX_BYTES,
    headers: { 'User-Agent': UA },
    validateStatus: () => true,
  })
  if (response.status >= 400) throw new Error(`El archivo respondió HTTP ${response.status}.`)
  const contentType = String(response.headers?.['content-type'] || '').toLowerCase()
  if (contentType.includes('text/html')) throw new Error('El enlace devolvió una página HTML, no un medio.')
  const buffer = Buffer.from(response.data)
  if (buffer.length <= 1000) throw new Error('El archivo descargado está vacío o incompleto.')
  return buffer
}

async function materialize(candidate) {
  const title = candidate.title || 'Video de TikTok'
  if (candidate.images?.length) {
    const photos = []
    let totalBytes = 0
    for (const imageUrl of candidate.images.slice(0, MAX_SLIDES)) {
      const buffer = await downloadMedia(imageUrl)
      totalBytes += buffer.length
      if (totalBytes > MAX_BYTES) throw new Error('El carrusel supera el límite local de tamaño.')
      photos.push(buffer)
    }
    if (!photos.length) throw new Error('No pude descargar las imágenes del carrusel.')
    return { kind: 'photos', photos, title, info: `🖼️ *${title}*\n\n> Descargado automáticamente desde TikTok` }
  }
  if (!candidate.videoUrl) throw new Error('No hay una URL de video para descargar.')
  const buffer = await downloadMedia(candidate.videoUrl)
  return { kind: 'video', buffer, title, info: `🎬 *${title}*\n\n> Descargado automáticamente desde TikTok` }
}

/** Un proveedor por vez; cambia al siguiente solo si la respuesta o el archivo falla. */
async function downloadTikTokAuto(rawUrl) {
  const url = normalizeTikTokLink(rawUrl)
  const providers = [
    ['tiktok1/Gura', () => requestGura(GURA_V1, url, 'Gura')],
    ['tiktok2/SaveTT', () => requestSaveTT(url)],
    ['tiktok3/Gura v2', () => requestGura(GURA_V2, url, 'Gura v2')],
    ['tiktok4/TikWM', () => requestTikWM(url)],
  ]
  const errors = []
  for (const [name, request] of providers) {
    try {
      return { ...(await materialize(await request())), provider: name }
    } catch (error) {
      errors.push(`${name}: ${error?.message || error}`)
    }
  }
  throw new Error(`Fallaron todos los proveedores de TikTok. ${errors.join(' | ')}`)
}

export { downloadTikTokAuto, normalizeTikTokLink }
