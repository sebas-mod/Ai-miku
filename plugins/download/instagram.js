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
    name: "instagramdl",
    alias: ["igdl", "ig", "instadl", "instagram"],
    category: "download",
    description: "Descarga fotos y videos de Instagram.",
    usage: ".instagramdl <enlace>",
    example: ".instagramdl https://www.instagram.com/p/xxxx/",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 8,
    energi: 1,
    isEnabled: true
}

const API = 'https://api-yosoyyo-api-ofc.onrender.com/api/instagram'
const API_KEY = process.env.INSTAGRAM_API_KEY || 'sebasapi2024'
const IG_URL = /^https?:\/\/(?:www\.)?(?:instagram\.com|instagr\.am)\/\S+/i

const react = (sock, m, emoji) =>
    sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }).catch(() => null)

function collectMedia(result) {
    const urls = []
    const push = (url, type = '') => {
        if (typeof url === 'string' && /^https?:\/\//i.test(url) && !urls.some((x) => x.url === url)) {
            urls.push({ url, type })
        }
    }

    if (Array.isArray(result?.media)) {
        for (const item of result.media) {
            push(item?.url || item?.src || item?.link, item?.type || item?.media_type || '')
        }
    }
    if (Array.isArray(result?.result)) {
        for (const item of result.result) {
            push(item?.url || item?.src || item?.link, item?.type || '')
        }
    }
    push(result?.videoUrl || result?.video_url, 'video')
    push(result?.downloadUrl || result?.download_url, '')
    push(result?.image || result?.imageUrl, 'image')
    return urls
}

async function fetchMedia(url) {
    const res = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 60000,
        headers: {
            'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            referer: 'https://www.instagram.com/'
        }
    })
    return Buffer.from(res.data)
}

async function handler(m, { sock, text, prefix, reply }) {
    const input = String(text || '').trim()
    const link = (input.match(IG_URL) || [])[0]

    if (!link) {
        return reply(
            `*▢ INSTAGRAM*\n\n` +
            `${prefix}instagramdl https://www.instagram.com/p/xxxx/\n` +
            `> Enviá el enlace de una publicación, reel o foto de Instagram.`
        )
    }

    await react(sock, m, '🕒')

    try {
        const { data } = await axios.get(API, {
            params: { url: link, apiKey: API_KEY },
            timeout: 60000,
            headers: { accept: 'application/json' }
        })

        if (!data?.status) throw new Error(data?.message || 'No se pudo descargar el contenido.')

        const result = data.result || {}
        const media = collectMedia(result)
        if (!media.length) throw new Error('No se encontraron fotos ni videos en ese enlace.')

        const title = String(result.title || result.caption || '').trim().slice(0, 700)
        let enviados = 0

        for (const item of media) {
            try {
                const buffer = await fetchMedia(item.url)
                if (!buffer.length) continue

                const esVideo = /video/i.test(item.type || '') || /\.mp4(\?|$)/i.test(item.url)
                const caption =
                    `📸 *INSTAGRAM*\n\n` +
                    (title ? `${title}\n\n` : '') +
                    (result.likes ? `❤️ ${result.likes} me gusta\n` : '') +
                    (media.length > 1 ? `🖼️ ${enviados + 1}/${media.length}\n` : '') +
                    `🔗 ${link}`

                if (esVideo) {
                    await sock.sendMessage(m.chat, { video: buffer, mimetype: 'video/mp4', caption }, { quoted: m })
                } else {
                    await sock.sendMessage(m.chat, { image: buffer, caption }, { quoted: m })
                }
                enviados++
            } catch {
                // si un archivo falla, se sigue con el siguiente
            }
        }

        if (!enviados) throw new Error('No se pudo descargar el contenido de ese enlace.')
        await react(sock, m, '✅')
    } catch (e) {
        await react(sock, m, '❌')
        return reply(`❌ ${e.response?.data?.message || e.message}`)
    }
}

export { pluginConfig as config, handler }
