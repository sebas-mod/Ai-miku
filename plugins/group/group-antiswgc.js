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
    name: 'antiswgc',
    alias: ['antiestadogrupo', 'antiestadomenciongrupo', 'antiestadoetiquetagrupo'],
    category: 'group',
    description: 'Detecta menciones de estado o de grupo tipo SW que llegan al grupo',
    usage: '.antiswgc <activar/desactivar>',
    example: '.antiswgc on',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    isAdmin: true,
    isBotAdmin: true,
    cooldown: 3,
    energi: 0,
    isEnabled: true
}

async function handler(m, { db }) {
    const action = (m.args || [])[0]?.toLowerCase()
    const group = db.getGroup(m.chat) || {}

    if (!action) {
        const status = group.antiswgc || 'off'
        await m.reply(
            `📡 *ANTISWGC*\n\n` +
            `> Estado: *${status === 'on' || status === 'activar' ? '✅ Activo' : '❌ Inactivo'}*\n\n` +
            `> Esta función detecta las menciones masivas de estado como:\n` +
            `> • groupStatusMentionMessage\n` +
            `> • groupMentionedMessage\n` +
            `> • statusMentionMessage\n` +
            `> • contextInfo.groupMentions\n\n` +
            `> \`${m.prefix}antiswgc on\`\n` +
            `> \`${m.prefix}antiswgc off\``
        )
        return
    }

    if ((action === 'activar' || action === 'on' || action === 'activar')) {
        db.setGroup(m.chat, { ...group, antiswgc: 'on' })
        await m.reply('✅ *AntiSWGC activo*\n\n> Las menciones masivas de estado se eliminarán automáticamente.')
        return
    }

    if ((action === 'desactivar' || action === 'off' || action === 'desactivar')) {
        db.setGroup(m.chat, { ...group, antiswgc: 'off' })
        await m.reply('❌ *AntiSWGC desactivado*')
        return
    }

    await m.reply('❌ Usa: on u off')
}

export { pluginConfig as config, handler }
