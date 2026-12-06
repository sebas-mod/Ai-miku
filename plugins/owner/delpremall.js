/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import config from '../../config.js'
import { getDatabase } from '../../src/lib/data/database.js'
import te from '../../src/lib/core/error.js'
const pluginConfig = {
    name: 'delpremall',
    alias: ['delpremiumall', 'removepremall', 'quitarpremiumall'],
    category: 'owner',
    description: 'Quita del premium a todos los miembros del grupo',
    usage: '.delprem all',
    example: '.delprem all',
    isOwner: true,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    cooldown: 10,
    energi: 0,
    isEnabled: true
}

async function handler(m, { sock }) {
    try {
        const groupMeta = m.groupMetadata
        const participants = groupMeta.participants || []

        if (participants.length === 0) {
            return m.reply(`❌ *ERROR*\n\n> No hay miembros en este grupo`)
        }

        await m.react('🕕')

        const db = getDatabase()
        if (!db.data.premium) db.data.premium = []

        let removedCount = 0
        let notPremCount = 0

        for (const participant of participants) {
            const number = participant.jid?.replace(/[^0-9]/g, '') || ''
            if (!number) continue

            const index = db.data?.premium.indexOf(number)

            if (index === -1) {
                notPremCount++
                continue
            }

            db.data.premium?.splice(index, 1)
            const jid = number + '@s.whatsapp.net'
            const user = db.getUser(jid)
            if (user) {
                user.isPremium = false
                db.setUser(jid, user)
            }

            removedCount++
        }

        db.save()

        await m.react('🗑️')

        await m.reply(
            `🗑️ *QUITAR PREMIUM A TODOS*\n\n` +
            `╭┈┈⬡「 📋 *RESULTADO* 」\n` +
            `┃ 👥 TOTAL DE MIEMBROS: \`${participants.length}\`\n` +
            `┃ ✅ ELIMINADO: \`${removedCount}\`\n` +
            `┃ ⏭️ NO ES PREMIUM: \`${notPremCount}\`\n` +
            `┃ 💎 RESTANTE PREMIUM: \`${db.data.premium.length}\`\n` +
            `╰┈┈⬡\n\n` +
            `> Grupo: ${groupMeta.subject}`
        )

    } catch (error) {
        await m.react('☢')
        await m.reply(te(m.prefix, m.command, m.pushName))
    }
}

export { pluginConfig as config, handler }
