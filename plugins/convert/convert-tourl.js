/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { sendInteractive } from '../../src/lib/core/buttons.js'

const pluginConfig = {
    name: "tourl",
    alias: ["subir", "aenlace", "subirurl"],
    category: "convert",
    description: "tourl (reply media): sube el archivo y deja elegir cuál enlace copiar",
    usage: ".tourl (reply media)",
    example: ".tourl (reply media)",
    isOwner: false,
    isPremiu: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

async function downloadFromMsg(m, sock) {
  const q = m.quoted || m
  const mime = q.mimetype || q.msg?.mimetype || q.message?.[q.type]?.mimetype || ''
  if (typeof q.download === 'function') {
    const buf = await q.download().catch(() => null)
    if (buf && buf.length) return { buffer: buf, mime, quoted: q }
  }
  if (typeof m.download === 'function' && q === m) {
    const buf = await m.download().catch(() => null)
    if (buf && buf.length) return { buffer: buf, mime, quoted: m }
  }
  if (sock?.downloadMediaMessage) {
    const buf = await sock.downloadMediaMessage(q).catch(() => null)
    if (buf && buf.length) return { buffer: buf, mime, quoted: q }
  }
  return null
}

// Servidores de subida. Se prueban a la vez y se muestran los enlaces que respondan.
const SERVIDORES = [
  {
    nombre: 'Zass CDN',
    async subir(buffer, filename, mime) {
      const fd = new FormData()
      fd.append('file', new Blob([buffer], { type: mime }), filename)
      const r = await fetch('https://cdn.zass.in/upload', { method: 'POST', body: fd, signal: AbortSignal.timeout(30000) })
      const j = await r.json().catch(() => null)
      return j?.url
    },
  },
  {
    nombre: 'Qu.ax',
    async subir(buffer, filename, mime) {
      const fd = new FormData()
      fd.append('files[]', new Blob([buffer], { type: mime }), filename)
      const r = await fetch('https://qu.ax/upload.php', { method: 'POST', body: fd, signal: AbortSignal.timeout(30000) })
      const j = await r.json().catch(() => null)
      return j?.success ? j?.files?.[0]?.url : null
    },
  },
  {
    nombre: 'Pomf2',
    async subir(buffer, filename, mime) {
      const fd = new FormData()
      fd.append('files[]', new Blob([buffer], { type: mime }), filename)
      const r = await fetch('https://pomf2.lain.la/upload.php', { method: 'POST', body: fd, signal: AbortSignal.timeout(30000) })
      const j = await r.json().catch(() => null)
      return j?.success ? j?.files?.[0]?.url : null
    },
  },
  {
    nombre: 'Catbox',
    async subir(buffer, filename, mime) {
      const fd = new FormData()
      fd.append('reqtype', 'fileupload')
      fd.append('fileToUpload', new Blob([buffer], { type: mime }), filename)
      const r = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: fd, signal: AbortSignal.timeout(30000) })
      const t = (await r.text()).trim()
      return /^https?:\/\//i.test(t) ? t : null
    },
  },
]

async function subirATodos(buffer, filename, mime) {
  const resultados = await Promise.allSettled(
    SERVIDORES.map(async (s) => ({ servidor: s.nombre, url: await s.subir(buffer, filename, mime) })),
  )
  const vistos = new Set()
  const enlaces = []
  for (const r of resultados) {
    if (r.status !== 'fulfilled') continue
    const url = String(r.value.url || '').trim()
    if (!/^https?:\/\//i.test(url) || vistos.has(url)) continue
    vistos.add(url)
    enlaces.push({ servidor: r.value.servidor, url })
  }
  if (!enlaces.length) throw new Error('Ningún servidor pudo subir el archivo. Prueba de nuevo en unos segundos.')
  return enlaces
}

// Sube a un solo servidor: prueba en orden y devuelve el primer enlace que funcione.
async function subirUno(buffer, filename, mime) {
  for (const s of SERVIDORES) {
    try {
      const url = String((await s.subir(buffer, filename, mime)) || '').trim()
      if (/^https?:\/\//i.test(url)) return { servidor: s.nombre, url }
    } catch { }
  }
  throw new Error('Ningún servidor pudo subir el archivo. Prueba de nuevo en unos segundos.')
}

const fmtBytes = (b) => b >= 1048576 ? `${(b / 1048576).toFixed(2)} MB` : `${(b / 1024).toFixed(1)} KB`

// Algunos servidores rechazan extensiones raras: se usa la extensión normal de cada tipo.
const EXTENSIONES = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/gif': 'gif',
  'image/webp': 'webp', 'video/mp4': 'mp4', 'video/quicktime': 'mp4', 'video/3gpp': 'mp4',
  'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/opus': 'opus',
  'application/pdf': 'pdf', 'text/plain': 'txt', 'application/zip': 'zip',
}

function extensionDe(mime = '') {
  const limpio = String(mime).split(';')[0].trim().toLowerCase()
  if (EXTENSIONES[limpio]) return EXTENSIONES[limpio]
  const sub = limpio.split('/')[1] || 'bin'
  return /^[a-z0-9]{2,5}$/.test(sub) ? sub : 'bin'
}
const soloUrl = (u) => /^https?:\/\/[^\s]+$/i.test(u) && u.length < 900

/** Manda el botón para copiar un enlace concreto. */
async function enviarBotonCopiar(m, client, url) {
  const host = ((() => { try { return new URL(url).host } catch { return 'servidor' } })())
  const texto = `🔗 *ENLACE LISTO*\n\n• *Servidor*: ${host}\n• *URL*: ${url}\n\n_Toca el botón para copiar._`
  try {
    return await sendInteractive(client, m.chat, {
      title: '📋 Copiar enlace',
      text: texto,
      footer: 'Ai Miku',
      buttons: [
        { type: 'copy', text: '📋 Copiar este enlace', code: url },
        { type: 'url', text: '🌐 Abrir enlace', url },
      ],
    })
  } catch {
    return m.reply(texto)
  }
}

async function handler(m, { conn, sock, usedPrefix = '.', command = 'tourl' }) {
  const client = conn || sock
  const args = Array.isArray(m.args) ? m.args : String(m.text || '').trim().split(/\s+/).slice(1)
  const accion = String(args[0] || '').toLowerCase()

  // Segundo paso: el usuario eligió un enlace de la lista.
  if (['copiar', 'copy', 'enlace'].includes(accion)) {
    const url = String(args[1] || '').trim()
    if (!soloUrl(url)) return m.reply('❌ Enlace no válido.')
    return enviarBotonCopiar(m, client, url)
  }

  const media = await downloadFromMsg(m, client)
  if (!media) {
    return m.reply(`🔍 Envía o responde imágenes/videos/audios/documentos con el comando *${usedPrefix + command}* para convertirlo al enlace URL.`)
  }

  await m.react('⏳')
  try {
    const ext = extensionDe(media.mime)
    const enlaces = await subirATodos(media.buffer, `miku_${Date.now()}.${ext}`, media.mime || 'application/octet-stream')

    let txt = `🔗 *MEDIA A LA URL DEL CARGADOR*\n\n`
    txt += `• *Tipo MIME* : ${media.mime || 'application/octet-stream'}\n`
    txt += `• *Tamaño*: ${fmtBytes(media.buffer.length)}\n`
    txt += `• *Enlaces*: ${enlaces.length}\n\n`
    txt += enlaces.map((e) => `• *${e.servidor}*: ${e.url}`).join('\n')
    txt += `\n\n_Elige abajo cuál enlace copiar._\n_Ai Miku_`

    await m.react('✅')

    try {
      return await sendInteractive(client, m.chat, {
        title: '🔗 Elige el enlace',
        text: txt,
        footer: 'Toca un servidor para copiar su enlace',
        buttons: [
          {
            type: 'select',
            text: '📋 Elegir enlace para copiar',
            sections: [{
              title: 'ENLACES DISPONIBLES',
              rows: enlaces.slice(0, 10).map((e, i) => ({
                title: `${i + 1}. ${e.servidor}`,
                description: e.url,
                id: `${usedPrefix}tourl copiar ${e.url}`,
              })),
            }],
          },
          { type: 'copy', text: '📋 Copiar el primero', code: enlaces[0].url },
          { type: 'url', text: '🌐 Abrir el primero', url: enlaces[0].url },
        ],
      })
    } catch {
      return m.reply(txt)
    }
  } catch (e) {
    await m.react('❌')
    return m.reply(`❌ *No se pudo cargar el medio:* ${e.message}`)
  }
}

export { pluginConfig as config, handler, downloadFromMsg, subirATodos, subirUno, extensionDe, fmtBytes, soloUrl, enviarBotonCopiar }
