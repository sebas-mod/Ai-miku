/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'
import axios from 'axios'

const pluginConfig = {
    name: "traducir",
    alias: ["translate", "tr"],
    category: "tools",
    description: "traducir <texto>",
    usage: ".traducir <texto>",
    example: ".traducir Hola como estas",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

const API_URL = 'https://api-yosoyyo-api-ofc.onrender.com/api/translate'
const API_KEY = process.env.YOSOYO_API_KEY || 'sebasapi2024'
const MAX_CHARS = 3000

const NAMA = {
    id: 'Indonesia', en: 'Inggris', ja: 'Jepang', ko: 'Korea', zh: 'Mandarin', 'zh-cn': 'Mandarin', ar: 'Arab',
    ms: 'Melayu', jw: 'Jawa', su: 'Sunda', es: 'Spanyol', fr: 'Prancis', de: 'Jerman', pt: 'Portugis',
    ru: 'Rusia', hi: 'Hindi', th: 'Thailand', vi: 'Vietnam', tr: 'Turki', it: 'Italia', nl: 'Belanda'
}
const nama = (code) => NAMA[String(code).toLowerCase()] || String(code).toUpperCase()

async function translate(text, to, from = 'auto') {
    const params = { text, to, apiKey: API_KEY }
    if (from && from !== 'auto') params.from = from

    const { data } = await axios.get(API_URL, { params, timeout: 30000 })

    if (!data?.status) {
        const motivo = data?.message || data?.error || 'respuesta no válida del servidor'
        throw new Error(motivo)
    }

    const out = String(data?.result?.translatedText || '').trim()
    if (!out) throw new Error('Los resultados de la traducción están vacíos.')

    return {
        text: out,
        from: data?.result?.from || from,
        to: data?.result?.to || to,
        provider: data?.result?.provider || ''
    }
}

async function handler(m, { text, command, prefix, reply }) {
    let input = String(text || '').trim()
    if (!input && m.quoted) input = String(m.quoted.text || '').trim()

    let to = null
    let from = 'auto'
    const mm = input.match(/^([a-z]{2,3}(?:-[a-zA-Z]{2,4})?|auto)\s*[|>]\s*([a-zA-Z]{2,3}(?:-[a-zA-Z]{2,4})?)\s+([\s\S]+)$/i)
    if (mm) {
        from = mm[1].toLowerCase()
        to = mm[2].toLowerCase()
        input = mm[3].trim()
    }

    if (!input) {
        return reply(
            `*▢ TRADUCIR*\n\n` +
            `${prefix}traducir <texto>  → automático (indonesio ⇄ inglés)\n` +
            `${prefix}traducir id|ja <texto>  → elige tú el idioma\n` +
            `${prefix}kodebahasa  → lista de códigos\n\n` +
            `También puedes responder a un mensaje y escribir ${prefix}${command}`
        )
    }
    if (input.length > MAX_CHARS) return reply(`El texto es demasiado largo (${input.length} caracteres, máx. ${MAX_CHARS}).`)

    try {
        let result
        if (to) {
            result = await translate(input, to, from)
        } else {
            result = await translate(input, 'id')
            if (String(result.from).toLowerCase() === 'id') result = await translate(input, 'en', 'id')
        }

        const via = result.provider ? ` · ${result.provider}` : ''
        return reply(`🌐 *Traducción* (${nama(result.from)} → ${nama(result.to)}${via})\n\n${result.text}`)
    } catch (e) {
        console.error('[TRADUCIR]', e?.message || e)
        return reply(`No se pudo traducir: ${e?.response?.status ? `el servidor lo rechazó (HTTP ${e.response.status})` : e?.message || 'error'}.\nInténtalo de nuevo en un momento.`)
    }
}

export { pluginConfig as config, handler }
