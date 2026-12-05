/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import axios from 'axios'

const pluginConfig = {
    name: "pinterestdl",
    alias: ["pindl", "buscarfotos", "pinterestsearch"],
    category: "download",
    description: "Busca y descarga imágenes de Pinterest.",
    usage: ".pinterestdl <búsqueda> [cantidad]",
    example: ".pinterestdl zhao lusi 5",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

const API = 'https://api-yosoyyo-api-ofc.onrender.com/api/pinterest'
const API_KEY = process.env.PINTEREST_API_KEY || 'sebasapi2024'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
const MAX = 20

async function searchPinterest(query, limit) {
    const { data } = await axios.get(API, {
        params: { q: query, limite: limit, apiKey: API_KEY },
        timeout: 30000,
        headers: { 'user-agent': UA, accept: 'application/json' }
    })
    if (!data?.status || !Array.isArray(data?.result)) {
        throw new Error('La API de Pinterest no devolvió resultados.')
    }
    return data.result.filter((r) => r?.descarga)
}

async function fetchMedia(url) {
    const res = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 30000,
        headers: { 'user-agent': UA, referer: 'https://www.pinterest.com/' }
    })
    return Buffer.from(res.data)
}

const react = (sock, m, emoji) =>
    sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }).catch(() => null)

async function handler(m, { sock, text, prefix, reply }) {
    const input = String(text || '').trim()

    if (!input) {
        return reply(
            `*▢ PINTEREST*\n\n` +
            `${prefix}pinterestdl zhao lusi → buscar 10 imágenes\n` +
            `${prefix}pinterestdl zhao lusi 5 → buscar 5 imágenes (máximo ${MAX})`
        )
    }

    const numMatch = input.match(/^(.+?)\s+(\d+)$/)
    const query = (numMatch ? numMatch[1] : input).trim()
    const limit = Math.min(MAX, Math.max(1, numMatch ? parseInt(numMatch[2], 10) : 10))

    await react(sock, m, '🕒')

    try {
        const items = await searchPinterest(query, limit)
        if (!items.length) throw new Error('No se encontraron imágenes. Probá con otra búsqueda.')

        let enviados = 0
        for (const item of items) {
            try {
                const buffer = await fetchMedia(item.descarga)
                const esVideo = /video/i.test(item.tipo || '') || /\.mp4(\?|$)/i.test(item.descarga)
                if (!buffer.length) continue

                enviados++
                const caption =
                    `📌 *PINTEREST: ${query}*\n\n` +
                    `🖼️ Resultado: ${enviados}/${items.length}\n` +
                    `👤 Autor: ${item.autor || 'Desconocido'}\n` +
                    `❤️ Me gusta: ${item.likes || '0'}` +
                    (item.titulo ? `\n📝 ${item.titulo}` : '') +
                    (item.url ? `\n🔗 ${item.url}` : '')

                if (esVideo) {
                    await sock.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4', caption }, { quoted: m })
                } else {
                    await sock.sendMessage(m.chat, { image: buffer, caption }, { quoted: m })
                }
            } catch {
                // Si un resultado falla, se sigue con el siguiente
            }
        }

        if (!enviados) throw new Error('No se pudo descargar ninguna imagen.')
        await react(sock, m, '✅')
    } catch (e) {
        await react(sock, m, '❌')
        return reply(`❌ ${e.response?.data?.message || e.message}`)
    }
}

export { pluginConfig as config, handler }
