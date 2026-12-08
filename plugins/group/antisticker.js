/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from '../../src/lib/data/database.js'
import config from '../../config.js'
const pluginConfig = {
    name: 'antisticker',
    alias: ['as', 'sinstiker'],
    category: 'group',
    description: 'Configura el antistickers en el grupo',
    usage: '.antisticker <activar/desactivar>',
    example: '.antisticker on',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    isAdmin: true,
    isBotAdmin: true,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

function gpMsg(key, replacements = {}) {
    const defaults = {
        antisticker: '⚠ *AntiSticker* — Se eliminó un sticker de @%user%.',
    }
    let text = config.groupProtection?.[key] || defaults[key] || ''
    for (const [k, v] of Object.entries(replacements)) {
        text = text.replace(new RegExp(`%${k}%`, 'g'), v)
    }
    return text
}

async function checkAntisticker(m, sock, db) {
    if (!m.isGroup) return false
    if (m.isAdmin || m.isOwner || m.fromMe) return false

    const groupData = db.getGroup(m.chat) || {}
    if (!groupData.antisticker) return false

    const isSticker = m.isSticker || m.type === 'stickerMessage'
    if (!isSticker) return false

    try {
        await sock.sendMessage(m.chat, { delete: m.key })
    } catch {}

    await sock.sendMessage(m.chat, {
        text: gpMsg('antisticker', { user: m.sender.split('@')[0] }),
        mentions: [m.sender],
    })

    return true
}

async function handler(m, { sock }) {
    const db = getDatabase()
    const action = (m.args || [])[0]?.toLowerCase()
    const groupData = db.getGroup(m.chat) || {}

    if (!action) {
        const status = groupData.antisticker ? '✅ ON' : '❌ OFF'
        await m.reply(`🎭 *AntiSticker*\n\n> Estado: *${status}*\n\n> \`.antisticker activar/desactivar\``)
        return
    }

    if ((action === 'activar' || action === 'on' || action === 'activar')) {
        db.setGroup(m.chat, { antisticker: true })
        m.react('✅')
        await m.reply(`✅ *AntiSticker activado*`)
        return
    }

    if ((action === 'desactivar' || action === 'off' || action === 'desactivar')) {
        db.setGroup(m.chat, { antisticker: false })
        m.react('❌')
        await m.reply(`❌ *AntiSticker desactivado*`)
        return
    }

    await m.reply(`❌ Usa \`.antisticker on\` o \`.antisticker off\``)
}

export { pluginConfig as config, handler, checkAntisticker }
