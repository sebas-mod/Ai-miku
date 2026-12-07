/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from '../../src/lib/data/database.js'

const pluginConfig = {
    name: 'autoaudiosticker',
    alias: ['autosaudio', 'autostickeraudio', 'autostickersaudio'],
    category: 'group',
    description: 'Activa el audio sticker automático: guarda el último sticker/foto/video y lo combina solo con el audio que llegue',
    usage: '.autoaudiosticker on/off',
    example: '.autoaudiosticker on',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    isAdmin: true,
    isBotAdmin: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

// Último sticker / foto / video visto en cada grupo (se descarga solo cuando llega un audio)
const visuales = new Map()
const TTL_MS = 10 * 60 * 1000

function tipoDelMensaje(m) {
    const msg = m?.message
    if (!msg) return null

    const clave = Object.keys(msg)[0]
    if (!clave) return null

    const contenido = msg[clave]

    if (clave === 'viewOnceMessage' || clave === 'viewOnceMessageV2' || clave === 'viewOnceMessageV2Extension') {
        return Object.keys(contenido?.message || {})[0] || null
    }

    if (clave === 'documentMessage' && /audio|ogg|opus|mp3|m4a|aac/i.test(contenido?.mimetype || '')) {
        return 'audioMessage'
    }

    return clave
}

async function handler(m) {
    const db = getDatabase()
    const groupData = db.getGroup(m.chat) || {}
    const current = groupData.audioStickerAuto ?? false
    const arg = (m.args?.[0] || '').toLowerCase()

    if (!arg || arg === 'status') {
        return m.reply(
            `🔊 *AUDIO STICKER AUTOMÁTICO*\n\n` +
            `> Estado: ${current ? '✅ Activado' : '❌ Desactivado'}\n\n` +
            `> Cuando está activado, el bot guarda el *último sticker, foto o video* del grupo y,\n` +
            `> si después alguien manda un *audio o nota de voz*, los junta solos en un sticker con sonido.\n\n` +
            `> Usa:\n` +
            `> \`${m.prefix}autoaudiosticker on\` - activar\n` +
            `> \`${m.prefix}autoaudiosticker off\` - desactivar\n\n` +
            `> _No hace falta escribir ningún comando: es automático._`
        )
    }

    if (arg === 'on' || arg === '1' || arg === 'activar') {
        if (current) {
            return m.reply(`🔊 *AUDIO STICKER AUTOMÁTICO*\n\n> ¡Ya estaba activado!`)
        }
        db.setGroup(m.chat, { audioStickerAuto: true })
        await db.save?.()
        return m.reply(
            `🔊 *AUDIO STICKER AUTOMÁTICO*\n\n` +
            `> ✅ ¡Activado!\n\n` +
            `> Mandá un sticker, foto o video y después un audio: el bot los combina solo.`
        )
    }

    if (arg === 'off' || arg === '0' || arg === 'desactivar') {
        if (!current) {
            return m.reply(`🔊 *AUDIO STICKER AUTOMÁTICO*\n\n> ¡Ya estaba desactivado!`)
        }
        db.setGroup(m.chat, { audioStickerAuto: false })
        await db.save?.()
        visuales.delete(m.chat)
        return m.reply(`🔊 *AUDIO STICKER AUTOMÁTICO*\n\n> ❌ ¡Desactivado!`)
    }

    return m.reply(`❌ Usa: \`${m.prefix}autoaudiosticker on/off\``)
}

/**
 * Se llama en cada mensaje de grupo (desde el hook de autosticker).
 * - Guarda el último sticker/foto/video del grupo.
 * - Cuando llega un audio, arma el sticker con sonido usando el plugin .audiosticker.
 */
async function autoAudioStickerHandler(m, sock) {
    try {
        if (!m?.isGroup) return false
        if (m.fromMe) return false
        if (m.isCommand) return false

        const db = getDatabase()
        const groupData = db.getGroup(m.chat) || {}
        if (!groupData.audioStickerAuto) return false

        const tipo = tipoDelMensaje(m)
        if (!tipo) return false

        if (tipo === 'stickerMessage' || tipo === 'imageMessage' || tipo === 'videoMessage') {
            visuales.set(m.chat, { nodo: m, at: Date.now() })
            return false
        }

        if (tipo !== 'audioMessage') return false

        const guardado = visuales.get(m.chat)
        if (!guardado) return false
        if (Date.now() - guardado.at > TTL_MS) {
            visuales.delete(m.chat)
            return false
        }

        // Se borra antes de procesar para no repetir con un segundo audio
        visuales.delete(m.chat)

        const modulo = await import('../convert/audiosticker.js').catch(() => null)
        if (!modulo?.handler) return false

        const visual = guardado.nodo
        const citadoOriginal = visual.quoted
        visual.quoted = m

        try {
            m.react?.('⏳')
            await modulo.handler(visual, {
                sock,
                conn: sock,
                text: '',
                usedPrefix: '.',
                command: 'audiosticker'
            })
        } finally {
            visual.quoted = citadoOriginal
        }

        return true
    } catch {
        return false
    }
}

export { pluginConfig as config, handler, autoAudioStickerHandler }
