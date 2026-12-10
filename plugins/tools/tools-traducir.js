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
    description: "Traduce al español el texto que le des o al que respondas",
    usage: ".traducir <texto>",
    example: ".traducir Hello, how are you?",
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
    id: 'Indonesio', en: 'Inglés', ja: 'Japonés', ko: 'Coreano', zh: 'Chino', 'zh-cn': 'Chino', ar: 'Árabe',
    ms: 'Malayo', jw: 'Javanés', su: 'Sundanés', es: 'Español', fr: 'Francés', de: 'Alemán', pt: 'Portugués',
    ru: 'Ruso', hi: 'Hindi', th: 'Tailandés', vi: 'Vietnamita', tr: 'Turco', it: 'Italiano', nl: 'Neerlandés',
    auto: 'Automático'
}
const nama = (code) => NAMA[String(code).toLowerCase()] || String(code).toUpperCase()

// Códigos que se pueden escribir solos al inicio. No incluye "de" ni "es"
// para no confundirlos con palabras normales ("de nada", "es que...").
const SHORT_CODES = new Set([
    'en', 'id', 'ja', 'ko', 'zh', 'ar', 'ms', 'fr', 'pt',
    'ru', 'hi', 'th', 'vi', 'tr', 'it', 'nl', 'jw', 'su'
])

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

    // Idioma de salida por defecto: español. El de entrada se detecta solo.
    let to = 'es'
    let from = 'auto'
    const mm = input.match(/^([a-z]{2,3}(?:-[a-zA-Z]{2,4})?|auto)\s*[|>]\s*([a-zA-Z]{2,3}(?:-[a-zA-Z]{2,4})?)\s+([\s\S]+)$/i)
    if (mm) {
        from = mm[1].toLowerCase()
        to = mm[2].toLowerCase()
        input = mm[3].trim()
    } else {
        // Forma corta: ".tr en <texto>" para elegir otro idioma de salida
        const short = input.match(/^([a-z]{2,3}(?:-[a-zA-Z]{2,4})?)\s+([\s\S]+)$/i)
        if (short && SHORT_CODES.has(short[1].toLowerCase())) {
            to = short[1].toLowerCase()
            input = short[2].trim()
        }
    }

    if (!input) {
        return reply(
            `*▢ TRADUCIR*\n\n` +
            `${prefix}traducir <texto>  → lo pasa a español\n` +
            `${prefix}traducir en <texto>  → lo pasa a inglés (o id, ja, pt...)\n` +
            `${prefix}traducir auto|en <texto>  → eliges origen y destino\n` +
            `${prefix}kodebahasa  → lista de códigos\n\n` +
            `También puedes responder a un mensaje y escribir ${prefix}${command}`
        )
    }
    if (input.length > MAX_CHARS) return reply(`El texto es demasiado largo (${input.length} caracteres, máx. ${MAX_CHARS}).`)

    try {
        const result = await translate(input, to, from)
        const via = result.provider ? ` · ${result.provider}` : ''
        const detected = String(result.from).toLowerCase()
        if (detected === String(to).toLowerCase()) {
            return reply(`🌐 El texto ya está en ${nama(to)}${via}.\n\n${input}`)
        }
        return reply(`🌐 *Traducción* (${nama(result.from)} → ${nama(result.to)}${via})\n\n${result.text}`)
    } catch (e) {
        console.error('[TRADUCIR]', e?.message || e)
        return reply(`No se pudo traducir: ${e?.response?.status ? `el servidor lo rechazó (HTTP ${e.response.status})` : e?.message || 'error'}.\nInténtalo de nuevo en un momento.`)
    }
}

export { pluginConfig as config, handler }
