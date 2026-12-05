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
    name: "stickerpack",
    alias: ["packstickers", "spack", "figuritaspack", "stickerpackdl"],
    category: "download",
    description: "Busca y descarga packs de stickers.",
    usage: ".stickerpack <búsqueda> | .stickerpackdl <slug o enlace>",
    example: ".stickerpack anime",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 8,
    energi: 1,
    isEnabled: true
}

const API = 'https://api-yosoyyo-api-ofc.onrender.com/api/stickerpack'
const API_DETAIL = 'https://api-yosoyyo-api-ofc.onrender.com/api/stickerpack/detail'
const API_KEY = process.env.STICKERPACK_API_KEY || 'sebasapi2024'
const MAX = 30

const react = (sock, m, emoji) =>
    sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }).catch(() => null)

function packTitle(pack) {
    return String(pack?.title || pack?.name || pack?.titulo || 'Pack de stickers').trim()
}

function packCount(pack) {
    const n = pack?.stickers?.length ?? pack?.total ?? pack?.count
    return Number.isFinite(Number(n)) ? Number(n) : 0
}

function packSlug(pack) {
    return String(pack?.slug || pack?.id || pack?.slug_name || '').trim()
}

async function searchPacks(query, page = '1') {
    const { data } = await axios.get(API, {
        params: { q: query, page, apiKey: API_KEY },
        timeout: 30000,
        headers: { accept: 'application/json' }
    })
    if (!data?.status) throw new Error(data?.message || 'La API no devolvió resultados.')
    const list = data?.result?.data || data?.result || []
    return Array.isArray(list) ? list : []
}

async function packDetail(slug) {
    const { data } = await axios.get(API_DETAIL, {
        params: { slug, apiKey: API_KEY },
        timeout: 30000,
        headers: { accept: 'application/json' }
    })
    if (!data?.status) throw new Error(data?.message || 'No se encontró el pack.')
    return data.result || {}
}

function slugFromInput(input) {
    if (/^https?:\/\//i.test(input)) {
        const m = input.match(/stickers\/([^/?#]+)/i) || input.match(/\/([^/?#]+)\/?$/)
        return m ? m[1] : ''
    }
    return input.replace(/^\./, '').trim()
}

async function sendPack(sock, m, slug) {
    const detail = await packDetail(slug)
    const stickers = Array.isArray(detail?.stickers) ? detail.stickers : []
    const urls = stickers
        .map((s) => s?.image || s?.url || s?.sticker)
        .filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u))
        .slice(0, MAX)

    if (!urls.length) throw new Error('Ese pack no tiene stickers disponibles.')

    const title = packTitle(detail) === 'Pack de stickers' ? slug : packTitle(detail)

    try {
        await sock.sendStickerPack(m.chat, urls, m, {
            name: title,
            packname: title,
            publisher: 'Ai Miku',
            author: 'Ai Miku',
            description: 'Pack de stickers',
            emojis: ['✨']
        })
        return urls.length
    } catch {
        let enviados = 0
        for (const url of urls) {
            try {
                await sock.sendImageAsSticker(m.chat, url, m, { packname: title, author: 'Ai Miku' })
                enviados++
                await new Promise((r) => setTimeout(r, 700))
            } catch {
                // si uno falla, se sigue con el siguiente
            }
        }
        if (!enviados) throw new Error('No se pudo enviar ningún sticker del pack.')
        return enviados
    }
}

async function handler(m, { sock, text, prefix, reply }) {
    const input = String(text || '').trim()
    const cmd = String(m.command || '').toLowerCase()
    const esDescarga = cmd === 'stickerpackdl' || /^https?:\/\//i.test(input)

    if (!input) {
        return reply(
            `*▢ PACKS DE STICKERS*\n\n` +
            `${prefix}stickerpack anime → buscar packs\n` +
            `${prefix}stickerpackdl anime-pack → descargar un pack por su nombre\n` +
            `${prefix}stickerpackdl https://getstickerpack.com/stickers/... → descargar desde un enlace`
        )
    }

    await react(sock, m, '🕒')

    try {
        if (esDescarga) {
            const slug = slugFromInput(input)
            if (!slug) throw new Error('No se pudo leer el nombre del pack.')
            const enviados = await sendPack(sock, m, slug)
            await react(sock, m, '✅')
            return reply(`✅ Pack enviado (${enviados} stickers).`)
        }

        const packs = await searchPacks(input)
        if (!packs.length) throw new Error('No se encontraron packs. Probá con otra palabra.')

        let txt = `🎨 *PACKS DE STICKERS: ${input.toUpperCase()}*\n\n`
        packs.slice(0, 10).forEach((pack, i) => {
            const slug = packSlug(pack)
            const total = packCount(pack)
            txt += `*${i + 1}.* ${packTitle(pack)}${total ? ` (${total})` : ''}\n`
            if (slug) txt += `   ↳ ${prefix}stickerpackdl ${slug}\n`
        })
        txt += `\n> Copiá el comando del pack que quieras descargar.`

        await react(sock, m, '✅')
        return reply(txt)
    } catch (e) {
        await react(sock, m, '❌')
        return reply(`❌ ${e.response?.data?.message || e.message}`)
    }
}

export { pluginConfig as config, handler }
