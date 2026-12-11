/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { avisoEstado } from "../../src/lib/core/aviso-grupo.js";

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

    const nombreGrupo = m.groupMetadata?.subject || m.chat

    if (args === 'activar' || args === 'on') {
        group.notifOpenGroup = true
        db.setGroup(m.chat, group)
        const aviso = avisoEstado(m, {
            comando: 'notifopengroup',
            activo: true,
            grupo: nombreGrupo,
            detalle: 'Avisaré en el grupo cada vez que lo abran.',
        })
        return m.reply(aviso.texto, { mentions: aviso.mentions })
    }

    if (args === 'desactivar' || args === 'off') {
        group.notifOpenGroup = false
        db.setGroup(m.chat, group)
        const aviso = avisoEstado(m, {
            comando: 'notifopengroup',
            activo: false,
            grupo: nombreGrupo,
            detalle: 'Ya no avisaré cuando abran el grupo.',
        })
        return m.reply(aviso.texto, { mentions: aviso.mentions })
    }
}

export { pluginConfig as config, handler }
