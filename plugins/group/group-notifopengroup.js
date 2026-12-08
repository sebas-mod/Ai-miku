/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
    name: 'notifopengroup',
    alias: ['notificarabrir', 'notificaraperturagrupo'],
    category: 'group',
    description: 'Activa o desactiva el aviso cuando se abre el grupo',
    usage: '.notifopengroup activar/desactivar',
    example: '.notifopengroup on',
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
        const status = group.notifOpenGroup === true ? '✅ Activo' : '❌ Inactivo'
        return m.reply(`🔓 *NOTIF. APERTURA DE GRUPO*\n\n> Estado: ${status}\n\n*Uso:*\n\`${m.prefix}notifopengroup on\` - Activar\n\`${m.prefix}notifopengroup off\` - Desactivar`)
    }

    if ((args === 'activar' || args === 'on' || args === 'activar')) {
        group.notifOpenGroup = true
        db.setGroup(m.chat, group)
        return m.reply(`✅ *NOTIF APERTURA DE GRUPO ACTIVADO*`)
    }

    if ((args === 'desactivar' || args === 'off' || args === 'desactivar')) {
        group.notifOpenGroup = false
        db.setGroup(m.chat, group)
        return m.reply(`❌ *NOTIF APERTURA DE GRUPO DESACTIVADO*`)
    }
}

export { pluginConfig as config, handler }
