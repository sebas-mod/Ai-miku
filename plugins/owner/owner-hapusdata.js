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
    name: 'hapusdata',
    alias: ['restablecerdatos', 'limpiardatos', 'borrardatos', 'borrardata'],
    category: 'owner',
    description: 'Restablece todos los datos de la base a los valores por defecto',
    usage: '.hapusdata',
    example: '.hapusdata',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 30,
    energi: 0,
    isEnabled: true
}

const pendingReset = new Map()

async function handler(m, { sock }) {
    const args = m.text

    if (args === 'ya' || args === 'yes' || args === 'confirm') {
        const pending = pendingReset.get(m.sender)
        if (!pending || Date.now() - pending > 60000) {
            pendingReset.delete(m.sender)
            return m.reply(`❌ > No hay ninguna solicitud de reinicio activa.\n\n> Escribe \`${m.prefix}hapusdata\` primero`)
        }

        pendingReset.delete(m.sender)
        await m.react('🕕')

        const db = getDatabase()
        const result = db.resetToDefaults()

        await m.react('✅')

        await sock.sendMessage(m.chat, {
            text:
                `🗑️ *DATOS RESTABLECIDOS*\n\n` +
                `> 📁 Archivos restablecidos: *${result.resetCount}/${result.total}*\n` +
                `> 💾 Copia de seguridad: \`${result.backupFolder}/\`\n\n` +
                `Todos los datos se han restablecido a los valores por defecto.\n\n` +
                `> ⚠️ Reinicia el bot para asegurar que los datos estén sincronizados`
        }, { quoted: m })
        return
    }

    const db = getDatabase()
    const dbPath = db.dbPath
    const fileMap = [
        { key: 'users', label: '👥 Usuarios' },
        { key: 'groups', label: '👥 Grupos' },
        { key: 'settings', label: '⚙️ Settings' },
        { key: 'stats', label: '📊 Stats' },
        { key: 'sewa', label: '🏪 Sewa' },
        { key: 'premium', label: '⭐ Premium' },
        { key: 'owner', label: '👑 Propietario' },
        { key: 'partner', label: '🤝 Partner' },
    ]

    const existing = []
    let totalSize = 0

    for (const { key, label } of fileMap) {
        const data = db.db.data[key]
        if (!data) continue
        const entries = Array.isArray(data) ? data.length : Object.keys(data).length
        const size = Buffer.byteLength(JSON.stringify(data))
        totalSize += size
        existing.push({ label, key, entries, size: `${(size / 1024).toFixed(1)} KB` })
    }

    if (existing.length === 0) {
        return m.reply(`❌ No se encontraron datos en la base de datos`)
    }

    pendingReset.set(m.sender, Date.now())

    let txt = `⚠️ *ADVERTENCIA — ELIMINAR DATOS*\n\n`
    txt += `Esta acción eliminará *TODOS* estos datos:\n\n`

    for (const { label, entries, size } of existing) {
        txt += `> ${label}: *${entries}* datos (${size})\n`
    }

    txt += `\n> 📦 Total: *${(totalSize / 1024).toFixed(1)} KB*\n`
    txt += `> 💾 Se crea una copia automática antes del reinicio\n\n`
    txt += `Escribe \`${m.prefix}hapusdata sí\` en 60 segundos para continuar.`

    await sock.sendMessage(m.chat, {
        text: txt,
        interactiveButtons: [
            {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: '✅ Sí, eliminar todo',
                    id: `${m.prefix}hapusdata ya`
                })
            },
            {
                name: 'quick_reply',
                buttonParamsJson: JSON.stringify({
                    display_text: '❌ Cancelarkan',
                    id: `${m.prefix}menu`
                })
            }
        ]
    }, { quoted: m })

    setTimeout(() => { pendingReset.delete(m.sender) }, 60000)
}

export { pluginConfig as config, handler }
