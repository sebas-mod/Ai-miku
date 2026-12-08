/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from '../../src/lib/data/database.js'
import te from '../../src/lib/core/error.js'
const pluginConfig = {
    name: 'goodbyeall',
    alias: ['pelotajuego', 'despedidaglobal', 'salirdetodos', 'despedidatodos'],
    category: 'owner',
    description: 'Activa o desactiva la despedida en todos los grupos',
    usage: '.goodbyeall <activar/desactivar>',
    example: '.goodbyeall on',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 10,
    energi: 0,
    isEnabled: true
}

async function handler(m, { sock }) {
    const db = getDatabase()
    const args = m.args || []
    const action = args[0]?.toLowerCase()

    if (!action || !['on', 'off', 'activar', 'desactivar'].includes(action)) {
        return m.reply(
            `👋 *DESPEDIDA GLOBAL*\n\n` +
            `> Activa/desactiva la despedida en TODOS los grupos a la vez\n\n` +
            `╭┈┈⬡「 📋 *CÓMO USAR* 」\n` +
            `┃ ${m.prefix}goodbyeall on\n` +
            `┃ ${m.prefix}goodbyeall off\n` +
            `╰┈┈┈┈┈┈┈┈⬡`
        )
    }

    await m.react('🕕')

    try {
        const groups = await sock.groupFetchAllParticipating()
        const groupIds = Object.keys(groups)
        const status = action === 'on' || action === 'activar'
        let count = 0

        for (const groupId of groupIds) {
            db.setGroup(groupId, { leave: status })
            count++
        }

        await m.react('✅')

        if (status) {
            return m.reply(
                `✅ *DESPEDIDA GLOBAL ON*\n\n` +
                `╭┈┈⬡「 📊 *RESULTADO* 」\n` +
                `┃ 🌐 Total de grupos: *${count}*\n` +
                `┃ ✅ Despedida: *ACTIVA*\n` +
                `╰┈┈┈┈┈┈┈┈⬡\n\n` +
                `> ¡Los miembros que salgan recibirán un mensaje de despedida!`
            )
        } else {
            return m.reply(
                `❌ *DESPEDIDA GLOBAL OFF*\n\n` +
                `╭┈┈⬡「 📊 *RESULTADO* 」\n` +
                `┃ 🌐 Total de grupos: *${count}*\n` +
                `┃ ❌ Despedida: *INACTIVA*\n` +
                `╰┈┈┈┈┈┈┈┈⬡\n\n` +
                `> La despedida se desactivó en todos los grupos.`
            )
        }
    } catch (error) {
        console.error('[GoodbyeAll] Error:', error.message)
        await m.react('☢')
        await m.reply(te(m.prefix, m.command, m.pushName))
    }
}

export { pluginConfig as config, handler }
