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
    name: 'open',
    alias: ['abrir', 'abrirgrupo'],
    category: 'group',
    description: 'Abre el grupo para que todos los miembros puedan escribir',
    usage: '.open',
    example: '.open',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    cooldown: 10,
    energi: 0,
    isEnabled: true,
    isAdmin: true,
    isBotAdmin: true
};

async function handler(m, { sock }) {
    try {
        const groupMeta = m.groupMetadata;

        if (!groupMeta.announce) {
            await m.reply(
                `⚠️ *VALIDACIÓN FALLIDA*\n\n` +
                `> El grupo ya está \`abierto\`.\n` +
                `> Todos los miembros ya pueden enviar mensajes.`
            );
            return;
        }

        await sock.groupSettingUpdate(m.chat, 'not_announcement');

        const aviso = avisoAccion({
            grupo: m.groupMetadata?.subject || m.chat,
            accion: '🔓 Abrieron el grupo. Todos pueden escribir.',
            icono: '🔓',
            autorJid: m.sender,
            autorNombre: m.pushName,
        });

        await m.reply(aviso.texto, { mentions: aviso.mentions });

    } catch (error) {
        await m.reply(
            `❌ *ERROR*\n\n` +
            `> No se pudo abrir el grupo.\n` +
            `> _${error.message}_`
        );
    }
}

export { pluginConfig as config, handler }
