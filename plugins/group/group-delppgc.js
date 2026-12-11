/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { avisoAccion } from "../../src/lib/core/aviso-grupo.js";

const pluginConfig = {
    name: 'delppgc',
    alias: ['quitarperfilgrupo', 'quitardescripciongrupo', 'borrarfotogrupo'],
    category: 'group',
    description: 'Elimina la foto de perfil del grupo',
    usage: '.delppgc',
    example: '.delppgc',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    isAdmin: true,
    isBotAdmin: true,
    cooldown: 10,
    energi: 0,
    isEnabled: true
}

async function handler(m, { sock }) {
    try {
        await sock.removeProfilePicture(m.chat)

        const aviso = avisoAccion({
            grupo: m.groupMetadata?.subject || m.chat,
            accion: '🗑️ Quitaron la *foto de perfil* del grupo.',
            icono: '🗑️',
            autorJid: m.sender,
            autorNombre: m.pushName,
        })
        await m.reply(aviso.texto, { mentions: aviso.mentions })
    } catch (error) {
        await m.reply(
            `❌ *FALLIDO*\n\n` +
            `> No se puede eliminar la foto del grupo.\n` +
            `> _${error.message}_`
        )
    }
}

export { pluginConfig as config, handler }
