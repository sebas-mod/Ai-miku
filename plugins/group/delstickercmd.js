/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getQuotedStickerHash, deleteStickerCommand, listStickerCommands, findByCommand } from '../../src/lib/features/sticker-command.js'
const pluginConfig = {
    name: 'delstickercmd',
    alias: ['delcmdsticker', 'removesticker', 'unsticker', 'eliminarstickercmd'],
    category: 'group',
    description: 'Borra el comando de stickers',
    usage: '.delstickercmd <comando> o responde a un sticker',
    example: '.delstickercmd menu',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    isAdmin: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

async function handler(m, { sock }) {
    const args = m.args || []
    const commandName = args[0]
    if (!commandName && !m.quoted) {
        const existingCmds = listStickerCommands()
        if (existingCmds.length === 0) {
            return m.reply(
                `🖼️ *STICKER COMANDOS*\n\n` +
                `> No hay comandos de sticker registrados.\n` +
                `> Añade uno con \`.addcmdsticker\``
            )
        }

        let txt = `🖼️ *STICKER COMANDOS*\n\n`
        txt += `╭┈┈⬡「 📋 *LISTA* 」\n`

        for (const cmd of existingCmds) {
            txt += `┃ 🖼️ → \`.${cmd.command}\`\n`
        }
        txt += `╰┈┈┈┈┈┈┈┈⬡\n\n`

        txt += `*Eliminar con:*\n`
        txt += `> \`.delstickercmd <command>\`\n`
        txt += `> o responde al sticker + \`.delstickercmd\``

        return m.reply(txt)
    }

    let deleted = false
    let deletedCmd = ''
    if (m.quoted) {
        const stickerHash = getQuotedStickerHash(m)
        if (stickerHash) {
            const success = deleteStickerCommand(stickerHash)
            if (success) {
                deleted = true
                deletedCmd = 'el sticker respondido'
            }
        }
    }
    if (!deleted && commandName) {
        const cleanCmd = commandName.toLowerCase().replace(/^\./, '')
        const found = findByCommand(cleanCmd)

        if (found) {
            const success = deleteStickerCommand(found.hash)
            if (success) {
                deleted = true
                deletedCmd = cleanCmd
            }
        } else {
            return m.reply(
                `❌ ¡No se encontró el comando de sticker \`${cleanCmd}\`!\n\n` +
                `> Mira la lista con \`.delstickercmd\``
            )
        }
    }

    if (deleted) {
        await m.react('✅')
        await m.reply(
            `✅ *STICKER COMANDO ELIMINADO*\n\n` +
            `> 🗑️ \`${deletedCmd}\` se ha eliminado.`
        )
    } else {
        await m.reply(
            `❌ ¡No se pudo borrar!\n\n` +
            `> Responde al sticker que quieres eliminar, o\n` +
            `> Escribe el nombre del comando: \`.delstickercmd menu\``
        )
    }
}

export { pluginConfig as config, handler }
