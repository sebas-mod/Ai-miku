/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import moment from 'moment-timezone'
import { getDatabase } from '../../src/lib/data/database.js'
const pluginConfig = {
    name: 'botafk',
    alias: ['botausente', 'modoausente'],
    category: 'owner',
    description: 'Modo AFK del bot: no responde comandos, solo avisa que está ausente',
    usage: '.botafk <alasan>',
    example: '.botafk Estoy descansando',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

async function handler(m, { sock }) {
    const db = getDatabase()
    const currentAfk = db.setting('botAfk')

    if (currentAfk && currentAfk.active) {
        db.setting('botAfk', { active: false })
        await m.react('✅')

        const afkDuration = Date.now() - currentAfk.since
        const duration = formatDuration(afkDuration)

        return m.reply(
            `✅ *BOT DE NUEVO EN LÍNEA*\n\n` +
            `╭┈┈⬡「 📊 *ESTADÍSTICAS DE AFK* 」\n` +
            `┃ ⏱️ DURACIÓN: \`${duration}\`\n` +
            `┃ 📝 MOTIVO: \`${currentAfk.reason || '-'}\`\n` +
            `╰┈┈⬡\n\n` +
            `> Bot siap menerima command!`
        )
    } else {
        const reason = m.args.join(' ') || 'AFK'

        db.setting('botAfk', {
            active: true,
            reason: reason,
            since: Date.now()
        })

        await m.react('💤')
        return m.reply(
            `💤 *BOT AFK ACTIVO*\n\n` +
            `╭┈┈⬡「 📋 *INFO* 」\n` +
            `┃ 📝 MOTIVO: \`${reason}\`\n` +
            `┃ ⏰ DESDE: \`${moment().tz('America/Argentina/Buenos_Aires').format('HH:mm:ss')}\`\n` +
            `╰┈┈⬡\n\n` +
            `╭┈┈⬡「 🔒 *ACCESO* 」\n` +
            `┃ ✅ Owner bot\n` +
            `┃ ✅ El propio bot (fromMe)\n` +
            `┃ ❌ Todos los demás usuarios\n` +
            `╰┈┈⬡\n\n` +
            `> Los demás usuarios recibirán el mensaje de AFK\n` +
            `> Escribe \`${m.prefix}botafk\` para volver a estar en línea`
        )
    }
}

function formatDuration(ms) {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 0) return `${days} días ${hours % 24} horas`
    if (hours > 0) return `${hours} horas ${minutes % 60} minutos`
    if (minutes > 0) return `${minutes} minutos ${seconds % 60} segundos`
    return `${seconds} segundos`
}

export { pluginConfig as config, handler }
