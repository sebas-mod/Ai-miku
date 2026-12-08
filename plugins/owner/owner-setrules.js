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
    name: 'setrules',
    alias: ['cambiareglasbot', 'cambiarreglasbot', 'cambiareglas'],
    category: 'owner',
    description: 'Configura reglas personalizadas del bot',
    usage: '.setrules <texto>',
    example: '.setrules 1. No hacer spam\n2. Respetar a los demás',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

function handler(m) {
    const db = getDatabase()
    const text = m.text?.trim() || (m.quoted?.body || m.quoted?.text || '')

    if (!text) {
        return m.reply(
            `📝 *REGLAS DEL BOT*\n\n` +
            `> Escribe el nuevo texto de las reglas\n\n` +
            `\`Ejemplo:\`\n` +
            `\`${m.prefix}setrules 1. No hagas spam\\n2. Respeta a los demás\``
        )
    }

    db.setting('botRules', text)

    m.reply(
        `✅ *REGLAS DEL BOT ACTUALIZADAS*\n\n` +
        `> ¡Las reglas del bot se cambiaron!\n` +
        `> Escribe \`${m.prefix}rules\` para verlas.`
    )
}

export { pluginConfig as config, handler }
