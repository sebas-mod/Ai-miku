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
    name: 'autoforward',
    alias: ['autofw', 'autofwd'],
    category: 'group',
    description: 'Reenvía automáticamente a este grupo los mensajes que llegan al grupo',
    usage: '.autoforward <activar/desactivar>',
    example: '.autoforward on',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    isAdmin: true,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

function handler(m, { sock }) {
    const db = getDatabase()
    const option = m.text?.toLowerCase()?.trim()
    const groupId = m.chat
    const group = db.getGroup(groupId) || {}

    if (!option) {
        const status = group.autoforward ? '✅ ON' : '❌ OFF'
        return m.reply(
            `🔄 *REENVÍO AUTOMÁTICO*\n\n` +
            `╭┈┈⬡「 📋 *INFO* 」\n` +
            `┃ ◦ Estado: *${status}*\n` +
            `╰┈┈⬡\n\n` +
            `> Usa: \`${m.prefix}autoforward activar/desactivar\`\n\n` +
            `_Esta función reenviará todos los mensajes a este grupo_`
        )
    }

    if ((option === 'activar' || option === 'on' || option === 'activar')) {
        db.setGroup(groupId, { ...group, autoforward: true })
        m.react('✅')
        return m.reply(
            `🔄 *REENVÍO AUTOMÁTICO*\n\n` +
            `╭┈┈⬡「 ✅ *ACTIVO* 」\n` +
            `┃ ◦ Estado: *ON*\n` +
            `╰┈┈⬡\n\n` +
            `> _Todos los mensajes serán reenviados_`
        )
    }

    if ((option === 'desactivar' || option === 'off' || option === 'desactivar')) {
        db.setGroup(groupId, { ...group, autoforward: false })
        m.react('❌')
        return m.reply(
            `🔄 *REENVÍO AUTOMÁTICO*\n\n` +
            `╭┈┈⬡「 ❌ *INACTIVO* 」\n` +
            `┃ ◦ Estado: *OFF*\n` +
            `╰┈┈⬡`
        )
    }

    return m.reply(`❌ Usa: on u off`)
}

export { pluginConfig as config, handler }
