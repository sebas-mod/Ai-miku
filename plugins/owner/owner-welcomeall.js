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
    name: 'welcomeall',
    alias: ['wcall', 'bienvenidaglobal', 'bienvenidaall'],
    category: 'owner',
    description: 'Activa o desactiva la bienvenida en todos los grupos',
    usage: '.welcomeall <activar/desactivar>',
    example: '.welcomeall on',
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
            `👋 *BIENVENIDA GLOBAL*\n\n` +
            `> Activa/desactiva la bienvenida en TODOS los grupos a la vez\n\n` +
            `╭┈┈⬡「 📋 *CÓMO USAR* 」\n` +
            `┃ ${m.prefix}welcomeall on\n` +
            `┃ ${m.prefix}welcomeall off\n` +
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
            db.setGroup(groupId, { welcome: status })
            count++
        }

        await m.react('✅')

        if (status) {
            return m.reply(
                `✅ *BIENVENIDA GLOBAL ON*\n\n` +
                `╭┈┈⬡「 📊 *RESULTADO* 」\n` +
                `┃ 🌐 Total de grupos: *${count}*\n` +
                `┃ ✅ Bienvenida: *ACTIVA*\n` +
                `╰┈┈┈┈┈┈┈┈⬡\n\n` +
                `> ¡Todos los miembros nuevos serán recibidos automáticamente!`
            )
        } else {
            return m.reply(
                `❌ *BIENVENIDA GLOBAL OFF*\n\n` +
                `╭┈┈⬡「 📊 *RESULTADO* 」\n` +
                `┃ 🌐 Total de grupos: *${count}*\n` +
                `┃ ❌ Bienvenida: *INACTIVA*\n` +
                `╰┈┈┈┈┈┈┈┈⬡\n\n` +
                `> La bienvenida se desactivó en todos los grupos.`
            )
        }
    } catch (error) {
        console.error('[WelcomeAll] Error:', error.message)
        await m.react('☢')
        await m.reply(te(m.prefix, m.command, m.pushName))
    }
}

export { pluginConfig as config, handler }
