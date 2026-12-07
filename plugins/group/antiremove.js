/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
    name: 'antiremove',
    alias: ['antidelete', 'antihapus', 'antiborrar', 'antiquitar'],
    category: 'group',
    description: 'Activa o desactiva el antinborrado de mensajes en el grupo',
    usage: '.antiremove <activar/desactivar>',
    example: '.antiremove on',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    cooldown: 3,
    energi: 0,
    isEnabled: true,
    isAdmin: true,
    isBotAdmin: false
}

async function handler(m, { sock, db }) {
    const action = (m.args || [])[0]?.toLowerCase()
    const group = db.getGroup(m.chat) || {}

    if (!action) {
        const status = group.antiremove || 'off'
        await m.reply(
            `🗑️ *AntiRemove*\n\n` +
            `> Estado: *${status === 'on' || status === 'activar' ? '✅ Activo' : '❌ Inactivo'}*\n\n` +
            `> \`.antiremove activar/desactivar\``
        )
        return
    }

    if ((action === 'activar' || action === 'on' || action === 'activar')) {
        db.setGroup(m.chat, { ...group, antiremove: 'on' })
        m.react('✅')
        await m.reply(`✅ *AntiRemove activado*\n> Los mensajes eliminados se reenviarán.`)
        return
    }

    if ((action === 'desactivar' || action === 'off' || action === 'desactivar')) {
        db.setGroup(m.chat, { ...group, antiremove: 'off' })
        m.react('❌')
        await m.reply(`❌ *AntiRemove desactivado*`)
        return
    }

    await m.reply(`❌ Usa \`.antiremove on\` o \`.antiremove off\``)
}

export { pluginConfig as config, handler }
