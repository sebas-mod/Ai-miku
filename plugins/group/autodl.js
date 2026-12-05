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
    name: ['autodl', 'autodownload'],
    alias: [],
    category: 'group',
    description: 'Activa o desactiva la descarga automática de enlaces (TikTok, IG, FB, YT, etc).',
    usage: '.autodl on/off',
    example: '.autodl on',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    isAdmin: true,
    isBotAdmin: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

function handler(m, { sock }) {
    const db = getDatabase()
    const args = m.args[0]?.toLowerCase()

    const groupData = db.getGroup(m.chat)
    const current = groupData?.autodl !== false

    if (!args || args === 'status') {
        return m.reply(
            `🔗 *AUTO DESCARGA*\n\n` +
            `> Estado: ${current ? '✅ Activo' : '❌ Inactivo'}\n\n` +
            `*Plataformas compatibles:*\n` +
            `> TikTok, Instagram, Facebook\n` +
            `> YouTube, Twitter/X, Threads\n` +
            `> Pinterest, CapCut, Reddit\n\n` +
            `*Uso:*\n` +
            `> \`${m.prefix}autodl on\` - Activar\n` +
            `> \`${m.prefix}autodl off\` - Desactivar\n\n` +
            `> Funciona en grupos y en chat privado (viene activado).`
        )
    }

    if (args === 'on') {
        db.setGroup(m.chat, { ...groupData, autodl: true })
        m.react('✅')
        return m.reply(
            `✅ *AUTO-DESCARGA ACTIVADA*\n\n` +
            `> ¡Envía un enlace de redes sociales y el bot lo descargará automáticamente!\n` +
            `> Compatible: TikTok, Instagram, Facebook, YouTube, Twitter/X, Threads, Pinterest, CapCut y Reddit.`
        )
    }

    if (args === 'off') {
        db.setGroup(m.chat, { ...groupData, autodl: false })
        m.react('❌')
        return m.reply(`❌ *AUTO-DESCARGA DESACTIVADA*`)
    }

    return m.reply(`❌ *ARGUMENTO NO VÁLIDO*\n\n> Usa: \`on\` o \`off\``)
}

export { pluginConfig as config, handler }
