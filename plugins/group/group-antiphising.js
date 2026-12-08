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
    name: 'antiphising',
    alias: ['antiphishing', 'antienlaceestafa', 'sinphishing'],
    category: 'group',
    description: 'Detecta contenido de phishing en el grupo',
    usage: '.antiphising <activar/desactivar/metode> [kick/remove]',
    example: '.antiphising on',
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

function handler(m) {
    const db = getDatabase()
    const groupData = db.getGroup(m.chat) || {}
    const option = m.text?.toLowerCase()?.trim()

    if (!option) {
        const status = groupData.antiphising || 'off'
        const mode = groupData.antiphisingMode || 'remove'
        return m.reply(
            `🎣 *ANTIPHISHING*\n\n` +
            `> Estado: *${status.toUpperCase()}*\n` +
            `> Modo: *${mode.toUpperCase()}*\n\n` +
            `> Detecta mensajes de phishing como enlaces para hacer clic, verificación de cuentas, inicios de sesión falsos, acortadores sospechosos, URL con IP, punycode y patrones similares.\n\n` +
            `> \`${m.prefix}antiphising on\`\n` +
            `> \`${m.prefix}antiphising off\`\n` +
            `> \`${m.prefix}antiphising metode kick\`\n` +
            `> \`${m.prefix}antiphising metode remove\``
        )
    }

    if ((option === 'activar' || option === 'on' || option === 'activar')) {
        db.setGroup(m.chat, { antiphising: 'on' })
        return m.reply('✅ *AntiPhising activado*')
    }

    if ((option === 'desactivar' || option === 'off' || option === 'desactivar')) {
        db.setGroup(m.chat, { antiphising: 'off' })
        return m.reply('❌ *AntiPhising desactivado*')
    }

    if (option.startsWith('metode')) {
        const method = m.args?.[1]?.toLowerCase()
        if (method === 'kick') {
            db.setGroup(m.chat, { antiphising: 'on', antiphisingMode: 'kick' })
            return m.reply('✅ *AntiPhising en modo EXPULSAR activado*')
        }
        if (method === 'remove' || method === 'delete') {
            db.setGroup(m.chat, { antiphising: 'on', antiphisingMode: 'remove' })
            return m.reply('✅ *AntiPhising en modo BORRAR activado*')
        }
        return m.reply('❌ ¡Método no válido! Usa: `kick` o `remove`')
    }

    if (option === 'kick') {
        db.setGroup(m.chat, { antiphising: 'on', antiphisingMode: 'kick' })
        return m.reply('✅ *AntiPhising en modo EXPULSAR activado*')
    }

    if (option === 'remove' || option === 'delete') {
        db.setGroup(m.chat, { antiphising: 'on', antiphisingMode: 'remove' })
        return m.reply('✅ *AntiPhising en modo BORRAR activado*')
    }

    return m.reply('❌ ¡Opción no válida! Usa: `activar`, `desactivar`, `metode kick` o `metode remove`')
}

export { pluginConfig as config, handler }
