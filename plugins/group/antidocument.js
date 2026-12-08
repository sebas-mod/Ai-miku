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
    name: 'antidocument',
    alias: ['antidocumento', 'nodocument', 'nodoc'],
    category: 'group',
    description: 'Configura el antidocumentos en el grupo',
    usage: '.antidocument <activar/desactivar>',
    example: '.antidocument on',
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
        antidocument: '⚠ *AntiDocumento* — Se eliminó un documento de @%user%.',
    }
    let text = config.groupProtection?.[key] || defaults[key] || ''
    for (const [k, v] of Object.entries(replacements)) {
        text = text.replace(new RegExp(`%${k}%`, 'g'), v)
    }
    return text
}

async function checkAntidocument(m, sock, db) {
    if (!m.isGroup) return false
    if (m.isAdmin || m.isOwner || m.fromMe) return false

    const groupData = db.getGroup(m.chat) || {}
    if (!groupData.antidocument) return false

    const isDocument = m.isDocument || m.type === 'documentMessage' || m.type === 'documentWithCaptionMessage'
    if (!isDocument) return false

    try {
        await sock.sendMessage(m.chat, { delete: m.key })
    } catch {}

    await sock.sendMessage(m.chat, {
        text: gpMsg('antidocument', { user: m.sender.split('@')[0] }),
        mentions: [m.sender],
    })

    return true
}

async function handler(m, { sock }) {
    const db = getDatabase()
    const action = (m.args || [])[0]?.toLowerCase()
    const groupData = db.getGroup(m.chat) || {}

    if (!action) {
        const status = groupData.antidocument ? '✅ ON' : '❌ OFF'
        await m.reply(`📄 *AntiDocument*\n\n> Estado: *${status}*\n\n> \`.antidocument activar/desactivar\``)
        return
    }

    if ((action === 'activar' || action === 'on' || action === 'activar')) {
        db.setGroup(m.chat, { antidocument: true })
        m.react('✅')
        await m.reply(`✅ *AntiDocumento activado*`)
        return
    }

    if ((action === 'desactivar' || action === 'off' || action === 'desactivar')) {
        db.setGroup(m.chat, { antidocument: false })
        m.react('❌')
        await m.reply(`❌ *AntiDocumento desactivado*`)
        return
    }

    await m.reply(`❌ Usa \`.antidocument on\` o \`.antidocument off\``)
}

export { pluginConfig as config, handler, checkAntidocument }
