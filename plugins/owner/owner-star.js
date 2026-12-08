/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
    name: ['star', 'bintang'],
    alias: [],
    category: 'owner',
    description: 'Da o quita la estrella de un mensaje',
    usage: '.star (responde al mensaje) o .star eliminar (responde al mensaje)',
    example: '.star',
    isOwner: true,
    cooldown: 3,
    energi: 0,
    isEnabled: true
}

async function handler(m, { sock }) {
    if (!m.quoted) {
        return m.reply(
            '⭐ *MENSAJE DESTACADO*\n\n' +
            '> `.star` (responde a un mensaje) — Da una estrella\n' +
            '> `.star eliminar` (responde a un mensaje) — Quita la estrella'
        )
    }

    const unstar = m.args[0]?.toLowerCase() === 'hapus' || m.args[0]?.toLowerCase() === 'eliminar' || m.args[0]?.toLowerCase() === 'unstar'
    const key = m.quoted.key

    try {
        await sock.chatModify({
            star: {
                messages: [{ id: key.id, fromMe: key.fromMe }],
                star: !unstar
            }
        }, m.chat)

        await m.react('⭐')
        return m.reply(
            unstar
                ? '❌ *Estrella eliminada del mensaje*'
                : '⭐ *Mensaje marcado con estrella*'
        )
    } catch (err) {
        return m.reply(`❌ Error: ${err.message}`)
    }
}

export { pluginConfig as config, handler }
