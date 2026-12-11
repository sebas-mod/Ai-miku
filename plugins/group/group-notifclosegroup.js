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

    const nombreGrupo = m.groupMetadata?.subject || m.chat

    if (args === 'activar' || args === 'on') {
        group.notifCloseGroup = true
        db.setGroup(m.chat, group)
        const aviso = avisoEstado(m, {
            comando: 'notifclosegroup',
            activo: true,
            grupo: nombreGrupo,
            detalle: 'Avisaré en el grupo cada vez que lo cierren.',
        })
        return m.reply(aviso.texto, { mentions: aviso.mentions })
    }

    if (args === 'desactivar' || args === 'off') {
        group.notifCloseGroup = false
        db.setGroup(m.chat, group)
        const aviso = avisoEstado(m, {
            comando: 'notifclosegroup',
            activo: false,
            grupo: nombreGrupo,
            detalle: 'Ya no avisaré cuando cierren el grupo.',
        })
        return m.reply(aviso.texto, { mentions: aviso.mentions })
    }
}

export { pluginConfig as config, handler }
