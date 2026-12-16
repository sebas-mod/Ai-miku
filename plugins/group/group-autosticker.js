/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import config from '../../config.js'
import { getDatabase } from '../../src/lib/data/database.js'
const pluginConfig = {
    name: 'autosticker',
    alias: ['autostiker'],
    category: 'group',
    description: 'Activa o desactiva auto sticker: convierte imagen/video en sticker automáticamente',
    usage: '.autosticker activar/desactivar',
    example: '.autosticker on',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    isAdmin: true,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

async function handler(m, { sock }) {
    const db = getDatabase()
    const args = m.args || []
    const groupData = db.getGroup(m.chat) || {}
    const current = groupData.autosticker ?? false
    const arg = args[0]?.toLowerCase()

    if (!arg) {
        const status = current ? '✅ Activado' : '❌ Desactivado'
        return m.reply(
            `🖼️ *AUTOSTICKER*\n\n` +
            `> Estado: ${status}\n\n` +
            `> Usa:\n` +
            `> \`${m.prefix}autosticker on\` - activar\n` +
            `> \`${m.prefix}autosticker off\` - nonaktifkan\n\n` +
            `> _Convierte imágenes y videos en stickers automáticamente_`
        )
    }

    if (arg === 'on' || arg === 'activar' || arg === '1' || arg === 'aktif') {
        if (current) {
            return m.reply(`🖼️ *AUTOSTICKER*\n\n> ¡Ya estaba activado!`)
        }
        db.setGroup(m.chat, { autosticker: true })
        await db.save()
        return m.reply(`🖼️ *AUTOSTICKER*\n\n> ✅ ¡Activado correctamente!\n> Las imágenes y vídeos se convertirán solos en sticker`)
    }

    if (arg === 'off' || arg === 'desactivar' || arg === '0' || arg === 'nonaktif') {
        if (!current) {
            return m.reply(`🖼️ *AUTOSTICKER*\n\n> ¡Ya estaba desactivado!`)
        }
        db.setGroup(m.chat, { autosticker: false })
        await db.save()
        return m.reply(`🖼️ *AUTOSTICKER*\n\n> ❌ ¡Desactivado correctamente!`)
    }

    return m.reply(`❌ Usa: \`${m.prefix}autosticker activar/desactivar\``)
}

async function autoStickerHandler(m, sock) {
    try {
        if (!m) return false
        if (!m.isGroup) return false
        if (m.isCommand) return false
        if (m.fromMe === true) return false

        // Audio sticker automático (va con .autodl on): guarda el último sticker/foto/video
        // y lo combina solo cuando llega un audio.
        try {
            const { autoAudioStickerHandler } = await import('../../src/lib/features/auto-audio-sticker.js')
            await autoAudioStickerHandler(m, sock)
        } catch { }

        // Auto-descarga de enlaces (YouTube, TikTok, MediaFire, FB, Twitter/X, etc.)
        // Va con el mismo interruptor .autodl on.
        try {
            const { handleAutoDownload } = await import('../../src/lib/features/auto-download.js')
            handleAutoDownload(m, sock, m.text || m.body || '').catch(() => { })
        } catch { }

        // Tourl automático de imágenes (va con .autotourl on)
        try {
            const { handleAutoTourl } = await import('../../src/lib/features/auto-tourl.js')
            handleAutoTourl(m, sock).catch(() => { })
        } catch { }

        const db = getDatabase()
        const groupData = db.getGroup(m.chat) || {}

        if (!groupData.autosticker) return false

        const msg = m.message
        if (!msg) return false

        const type = Object.keys(msg)[0]
        const content = msg[type]

        const isImage = type === 'imageMessage' ||
                        (type === 'viewOnceMessage' && content?.message?.imageMessage) ||
                        (type === 'viewOnceMessageV2' && content?.message?.imageMessage)

        const isVideo = type === 'videoMessage' ||
                        (type === 'viewOnceMessage' && content?.message?.videoMessage) ||
                        (type === 'viewOnceMessageV2' && content?.message?.videoMessage)

        if (!isImage && !isVideo) return false

        const buffer = await m.download()
        if (!buffer || buffer.length === 0) return false

        if (buffer.length > 10 * 1024 * 1024) return false

        if (isImage) {
            await sock.sendImageAsSticker(m.chat, buffer, m, {
                packname: config.sticker?.packname || 'miku',
                author: config.sticker?.author || 'Bot'
            })
        } else if (isVideo) {
            const videoMsg = msg.videoMessage || content?.message?.videoMessage
            const duration = videoMsg?.seconds || 0
            if (duration > 10) return false

            await sock.sendVideoAsSticker(m.chat, buffer, m, {
                packname: config.sticker?.packname || 'miku',
                author: config.sticker?.author || 'Bot'
            })
        }

        return true
    } catch (err) {
        return false
    }
}

export { pluginConfig as config, handler, autoStickerHandler }
