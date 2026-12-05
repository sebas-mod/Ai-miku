/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import axios from 'axios'
import yts from 'yt-search'

const pluginConfig = {
    name: "play",
    alias: ["play2", "playaudio", "playvideo", "ytplay"],
    category: "download",
    description: "Busca en YouTube y envía el audio o el video.",
    usage: ".play <búsqueda o enlace>",
    example: ".play new west those eyes",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 2,
    isEnabled: true
}

const API = 'https://api-yosoyyo-api-ofc.onrender.com/api/youtube'
const API_V2 = 'https://api-yosoyyo-api-ofc.onrender.com/api/youtube/v2'
const XCASPER = 'https://ytm.xcasper.space/api/download'
const API_KEY = process.env.YOUTUBE_API_KEY || 'sebasapi2024'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

const MAX_BYTES = 64 * 1024 * 1024
const VIDEO_COMANDOS = ['play2', 'playvideo']
const YT_ID = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i

const react = (sock, m, emoji) =>
    sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }).catch(() => null)

const vistas = (n) => {
    const num = Number(String(n).replace(/[^\d]/g, '')) || 0
    return num.toLocaleString('es-ES')
}

const extraerId = (texto) => String(texto || '').match(YT_ID)?.[1] || null

async function buscarVideo(query) {
    const id = extraerId(query)
    const busqueda = id ? `https://www.youtube.com/watch?v=${id}` : query

    try {
        const search = await yts(busqueda)
        const video = search?.all?.find((v) => v.type === 'video') || search?.videos?.[0]
        if (video?.url) {
            return {
                id: id || extraerId(video.url),
                title: video.title,
                url: id ? busqueda : video.url,
                thumbnail: video.thumbnail,
                duration: video.timestamp,
                views: video.views,
                canal: video.author?.name || 'Desconocido',
                publicado: video.ago || '-'
            }
        }
    } catch {
        // si falla la búsqueda local se prueba la API
    }

    const { data } = await axios.get(API, {
        params: { q: id || query, apiKey: API_KEY },
        timeout: 45000,
        headers: { 'user-agent': UA, accept: 'application/json' }
    })
    const item = Array.isArray(data?.result) ? data.result[0] : null
    if (!item?.videoUrl) throw new Error('No se encontraron resultados para tu búsqueda.')

    return {
        id: id || extraerId(item.videoUrl),
        title: item.title,
        url: id ? busqueda : item.videoUrl,
        thumbnail: item.thumbnailUrl,
        duration: item.duration,
        views: item.views,
        canal: item.channelName || 'Desconocido',
        publicado: item.publishedAgo || '-'
    }
}

async function descargarXcasper(id, esVideo) {
    if (!id) return null
    try {
        const res = await axios.get(`${XCASPER}/${id}${esVideo ? '?format=mp4' : ''}`, {
            responseType: 'arraybuffer',
            timeout: 120000,
            maxContentLength: MAX_BYTES,
            maxBodyLength: MAX_BYTES,
            validateStatus: () => true,
            headers: { 'user-agent': UA, accept: '*/*' }
        })
        const tipo = String(res.headers['content-type'] || '').toLowerCase()
        const buffer = Buffer.from(res.data || [])
        if (res.status !== 200 || buffer.length < 20000) return null
        if (tipo.includes('text/html') || tipo.includes('application/json')) return null
        if (esVideo && !/video|mp4|octet-stream/.test(tipo)) return null
        if (!esVideo && !/audio|mpeg|mp4|octet-stream/.test(tipo)) return null
        return { buffer, ext: esVideo ? 'mp4' : 'mp3', quality: esVideo ? 'video' : 'audio', fuente: 'xcasper' }
    } catch {
        return null
    }
}

async function obtenerEnlaces(url) {
    const { data } = await axios.get(API_V2, {
        params: { url, apiKey: API_KEY },
        timeout: 45000,
        headers: { 'user-agent': UA, accept: 'application/json' }
    })
    const items = Array.isArray(data?.result?.results) ? data.result.results : []
    if (!data?.status || !items.length) throw new Error('La API no devolvió enlaces de descarga.')
    return items
}

function candidatosAudio(items) {
    return items
        .filter((i) => i.type === 'audio' && i.download && (!i.fileSize || i.fileSize <= MAX_BYTES))
        .sort((a, b) => {
            const puntaje = (i) => (/^128kbps$/i.test(i.quality || '') ? 0 : i.extension === 'm4a' ? 1 : 2)
            return puntaje(a) - puntaje(b)
        })
}

function candidatosVideo(items) {
    const videos = items.filter((i) => i.type === 'video' && i.download && (!i.fileSize || i.fileSize <= MAX_BYTES))
    const preferidos = ['720p', '480p', '360p', '240p', '144p']
    return videos.sort((a, b) => {
        const ia = preferidos.indexOf(a.quality), ib = preferidos.indexOf(b.quality)
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    })
}

async function descargarYosoyyo(video, esVideo) {
    const descargar = async (url) => {
        const res = await axios.get(url, {
            responseType: 'arraybuffer',
            timeout: 90000,
            maxRedirects: 5,
            maxContentLength: MAX_BYTES,
            maxBodyLength: MAX_BYTES,
            validateStatus: () => true,
            headers: { 'user-agent': UA }
        })
        if (res.status !== 200) throw new Error('respuesta ' + res.status)
        return Buffer.from(res.data)
    }

    const intentar = async (items) => {
        const lista = esVideo ? candidatosVideo(items) : candidatosAudio(items)
        for (const item of lista.slice(0, 3)) {
            try {
                const buffer = await descargar(item.download)
                if (buffer.length) {
                    const ext = String(item.extension || '').toLowerCase()
                    return {
                        buffer,
                        ext: esVideo ? 'mp4' : ext === 'weba' || ext === 'webm' ? 'webm' : 'm4a',
                        quality: item.quality || (esVideo ? 'video' : 'audio'),
                        fuente: 'yosoyyo'
                    }
                }
            } catch {
                // si un enlace falla (por ejemplo 403), se prueba el siguiente
            }
        }
        return null
    }

    const primera = await intentar(await obtenerEnlaces(video.url))
    if (primera) return primera

    // Los enlaces caducan; se piden de nuevo una sola vez y se reintenta
    return intentar(await obtenerEnlaces(video.url))
}

async function handler(m, { sock, text, command, prefix, reply }) {
    const input = String(text || '').trim()

    if (!input) {
        return reply(
            `*▢ YOUTUBE PLAY*\n\n` +
            `${prefix}play those eyes → envía el audio\n` +
            `${prefix}play2 those eyes → envía el video\n\n` +
            `> También podés pegar el enlace del video.`
        )
    }

    const esVideo = VIDEO_COMANDOS.includes(command)
    await react(sock, m, '🕒')

    try {
        const video = await buscarVideo(input)

        const thumb = await axios.get(video.thumbnail, {
            responseType: 'arraybuffer', timeout: 20000, headers: { 'user-agent': UA }
        }).then((r) => Buffer.from(r.data)).catch(() => null)

        const info =
            `*∘ Título*\n${video.title}\n\n` +
            `*∘ Duración*\n${video.duration || 'Desconocido'}\n\n` +
            `*∘ Vistas*\n${vistas(video.views)}\n\n` +
            `*∘ Canal*\n${video.canal}\n\n` +
            `*∘ Publicado*\n${video.publicado}\n\n` +
            `*∘ Enlace*\n${video.url}\n\n` +
            `*Enviando ${esVideo ? 'video' : 'audio'}*\n⏰ Espere un momento`

        await sock.sendMessage(m.chat, {
            text: info,
            contextInfo: {
                externalAdReply: {
                    title: video.title,
                    body: video.canal,
                    thumbnail: thumb || undefined,
                    sourceUrl: video.url,
                    mediaType: 1,
                    showAdAttribution: true,
                    renderLargerThumbnail: true
                }
            }
        }, { quoted: m })

        const descarga = (await descargarXcasper(video.id, esVideo))
            || (await descargarYosoyyo(video, esVideo))
        if (!descarga) {
            throw new Error('No se pudo descargar el archivo. Probá con otro video o intentá de nuevo en unos minutos.')
        }

        if (esVideo) {
            await sock.sendMessage(m.chat, {
                video: descarga.buffer,
                mimetype: 'video/mp4',
                fileName: `${video.title}.mp4`,
                caption: `🎬 *${video.title}*\n\n👤 ${video.canal}\n⏱️ ${video.duration || '-'}\n🔗 ${video.url}`,
                thumbnail: thumb || undefined
            }, { quoted: m })
        } else {
            const ext = descarga.ext === 'm4a' ? 'm4a' : descarga.ext === 'webm' ? 'webm' : 'mp3'
            const mimetype = ext === 'm4a' ? 'audio/mp4' : ext === 'webm' ? 'audio/webm' : 'audio/mpeg'
            await sock.sendMessage(m.chat, {
                audio: descarga.buffer,
                mimetype,
                fileName: `${video.title}.${ext}`,
                ptt: false
            }, { quoted: m })
        }

        await react(sock, m, '✅')
    } catch (e) {
        await react(sock, m, '❌')
        return reply(`❌ ${e.response?.data?.message || e.message}`)
    }
}

export { pluginConfig as config, handler }
