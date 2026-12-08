/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
    name: 'notifclosegroup',
    alias: ['notificarcierre', 'notificarcierregrupo'],
    category: 'group',
    description: 'Activa o desactiva el aviso cuando se cierra el grupo',
    usage: '.notifclosegroup activar/desactivar',
    example: '.notifclosegroup on',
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
        const status = group.notifCloseGroup === true ? '✅ Activo' : '❌ Inactivo'
        return m.reply(`🔒 *NOTIF. CIERRE DE GRUPO*\n\n> Estado: ${status}\n\n*Uso:*\n\`${m.prefix}notifclosegroup on\` - Activar\n\`${m.prefix}notifclosegroup off\` - Desactivar`)
    }

    if ((args === 'activar' || args === 'on' || args === 'activar')) {
        group.notifCloseGroup = true
        db.setGroup(m.chat, group)
        return m.reply(`✅ *NOTIF CIERRE DE GRUPO ACTIVADO*`)
    }

    if ((args === 'desactivar' || args === 'off' || args === 'desactivar')) {
        group.notifCloseGroup = false
        db.setGroup(m.chat, group)
        return m.reply(`❌ *NOTIF CIERRE DE GRUPO DESACTIVADO*`)
    }
}

export { pluginConfig as config, handler }
