import { getDatabase } from '../../src/lib/data/database.js'

const pluginConfig = {
    name: 'mute',
    alias: ['bisukan', 'silenciar', 'callar'],
    category: 'group',
    description: 'Silencia el grupo (solo administradores pueden hablar)',
    usage: '.mute',
    example: '.mute',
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

async function handler(m) {
    const db = getDatabase()
    const group = db.getGroup(m.chat) || {}
    const groupName = m.groupMetadata?.subject || 'este grupo'

    if (group.mute) return m.reply('❌ El grupo ya está silenciado.')

    db.setGroup(m.chat, { ...group, mute: true })
    return m.reply(
        `✅ El grupo *${groupName}* ha sido silenciado.\n\n` +
        `Solo los administradores pueden enviar mensajes.\n` +
        `_Escribe *${m.prefix}unmute* para reactivarlo._`
    )
}

function isMuted(groupJid, db) {
    const group = db.getGroup(groupJid) || {}
    return !!group.mute
}

export { pluginConfig as config, handler, isMuted }
