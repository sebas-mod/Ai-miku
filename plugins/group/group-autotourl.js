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
    name: 'autotourl',
    alias: ['autourl', 'tourlauto', 'autosubir'],
    category: 'group',
    description: 'Activa o desactiva el tourl automático: sube las imágenes y videos a URL y las manda todas juntas',
    usage: '.autotourl activar/desactivar',
    example: '.autotourl on',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    isAdmin: true,
    isBotAdmin: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

function handler(m, { sock }) {
    const db = getDatabase()
    const args = Array.isArray(m.args) ? m.args : String(m.text || '').trim().split(/\s+/).slice(1)
    const arg = String(args[0] || '').toLowerCase()

    const groupData = db.getGroup(m.chat) || {}
    const current = groupData.autotourl === true

    if (!arg || arg === 'status') {
        return m.reply(
            `🔗 *AUTO TOURL*\n\n` +
            `> Estado: ${current ? '✅ Activo' : '❌ Inactivo'}\n\n` +
            `> Con esto activado, cada imagen o video que se mande al grupo se sube a URL\n` +
            `> y el bot manda la lista con todos los enlaces juntos al terminar.\n\n` +
            `*Uso:*\n` +
            `> \`${m.prefix}autotourl on\` - Activar\n` +
            `> \`${m.prefix}autotourl off\` - Desactivar`
        )
    }

    if (arg === 'on' || arg === 'activar' || arg === '1' || arg === 'aktif') {
        db.setGroup(m.chat, { ...groupData, autotourl: true })
        if (typeof db.save === 'function') db.save().catch(() => { })
        try { m.react('✅') } catch { }
        return m.reply(
            `✅ *AUTO TOURL ACTIVADO*\n\n` +
            `> Las imágenes y videos que se manden se subirán a URL automáticamente.\n` +
            `> El bot juntará todos los enlaces y los mandará juntos cuando terminen.`
        )
    }

    if (arg === 'off' || arg === 'desactivar' || arg === '0' || arg === 'nonaktif') {
        db.setGroup(m.chat, { ...groupData, autotourl: false })
        if (typeof db.save === 'function') db.save().catch(() => { })
        try { m.react('❌') } catch { }
        return m.reply(`❌ *AUTO TOURL DESACTIVADO*`)
    }

    return m.reply(`❌ *ARGUMENTO NO VÁLIDO*\n\n> Usa: \`on\` o \`off\``)
}

export { pluginConfig as config, handler }
