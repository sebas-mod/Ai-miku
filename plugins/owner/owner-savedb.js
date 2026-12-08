/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import moment from 'moment-timezone'
import fs from 'fs'
import path from 'path'
import config from '../../config.js'
import te from '../../src/lib/core/error.js'
const pluginConfig = {
    name: 'savedb',
    alias: ['descargarbd', 'obtenerbd', 'guardardb'],
    category: 'owner',
    description: 'Descarga el archivo de la base de datos',
    usage: '.savedb',
    example: '.savedb',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 30,
    energi: 0,
    isEnabled: true
}
async function handler(m, { sock }) {
    if (!config.isOwner(m.sender)) {
        return m.reply('❌ *¡Solo el owner!*')
    }
    const dbPath = path.join(process.cwd(), 'database', 'db.json')
    if (!fs.existsSync(dbPath)) {
        return m.reply(`❌ ¡Archivo de base de datos no encontrado!`)
    }
    try {
        const stats = fs.statSync(dbPath)
        const data = fs.readFileSync(dbPath)
        const now = moment().tz('America/Argentina/Buenos_Aires')
        const timestamp = now.format('YYYY-MM-DD_HH-mm-ss')
        const fileName = `db_backup_${timestamp}.json`
        await sock.sendMessage(m.chat, {
            document: data,
            fileName: fileName,
            mimetype: 'application/json',
            caption: `📦 *COPIA DE LA BASE DE DATOS*\n\n` +
                `╭┈┈⬡「 📋 *INFO* 」\n` +
                `┃ 📁 Archivo: \`db.json\`\n` +
                `┃ 📊 Size: \`${(stats.size / 1024).toFixed(2)} KB\`\n` +
                `┃ 📅 Date: \`${now.format('DD/MM/YYYY')}\`\n` +
                `┃ ⏰ Time: \`${now.format('HH:mm:ss')}\`\n` +
                `╰┈┈┈┈┈┈┈┈⬡`
        }, { quoted: m })
    } catch (error) {
        await m.reply(te(m.prefix, m.command, m.pushName))
    }
}
export { pluginConfig as config, handler }
