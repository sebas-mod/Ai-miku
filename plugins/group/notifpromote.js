/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
    name: 'notifpromote',
    alias: ['notificarascenso'],
    category: 'group',
    description: 'Activa o desactiva el aviso cuando alguien es nombrado admin',
    usage: '.notifpromote activar/desactivar',
    example: '.notifpromote on',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

function handler(m, { sock, db }) {
    if (!m.isAdmin && !m.isOwner) {
        return m.reply(`❌ Solo los administradores del grupo pueden usar esta función`)
    }

    const args = m.args[0]?.toLowerCase()
    const group = db.getGroup(m.chat) || {}

    if (!['on', 'off', 'activar', 'desactivar'].includes(args)) {
        const status = group.notifPromote === true ? '✅ Activo' : '❌ Inactivo'
        return m.reply(`👑 *NOTIF. ASCENSO*\n\n> Estado: ${status}\n\n*Uso:*\n\`${m.prefix}notifpromote on\` - Activar\n\`${m.prefix}notifpromote off\` - Desactivar`)
    }

    if ((args === 'activar' || args === 'on' || args === 'activar')) {
        group.notifPromote = true
        db.setGroup(m.chat, group)
        return m.reply(`✅ *NOTIF ASCENSO ACTIVADO*`)
    }

    if ((args === 'desactivar' || args === 'off' || args === 'desactivar')) {
        group.notifPromote = false
        db.setGroup(m.chat, group)
        return m.reply(`❌ *NOTIF ASCENSO DESACTIVADO*`)
    }
}

export { pluginConfig as config, handler }
