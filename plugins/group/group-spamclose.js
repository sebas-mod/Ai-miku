/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
    name: 'spamclose',
    alias: ['spam-close', 'spamcerrar'],
    category: 'group',
    description: 'Cierra el grupo automáticamente cuando un miembro manda 5 mensajes seguidos',
    usage: '.spamclose activar/desactivar',
    example: '.spamclose on',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true,
    isAdmin: true,
    isBotAdmin: true
};

async function handler(m, { db }) {
    const mode = String(m.args?.[0] || '').toLowerCase();
    const group = db.getGroup(m.chat) || {};

    if (!['activar','desactivar','on','off'].includes(mode)) {
        const current = group.spamclose?.enabled === true;
        return m.reply(
            `╭─〔 🛡️ *SPAMCLOSE* 〕\n` +
            `│ Estado : *${current ? 'ON 🟢' : 'OFF 🔴'}*\n` +
            `│ Disparador: *5 mensajes seguidos*\n` +
            `│ Sticker : *detectado*\n` +
            `╰─╮\n` +
            `   ↳ Usa: *.spamclose activar/desactivar*`
        );
    }

    const enabled = (mode === 'activar' || mode === 'on' || mode === 'activar');
    db.setGroup(m.chat, {
        spamclose: {
            ...(group.spamclose || {}),
            enabled,
        },
    });

    return m.reply(
        enabled
            ? `╭─〔 🛡️ *SPAMCLOSE ACTIVO* 〕\n│ ✅ Modo: *ON*\n│ 🔢 Disparador: *5 mensajes seguidos*\n│ 🧩 Stickers: *también cuentan*\n│ 🔒 El grupo se cerrará automáticamente\n╰─╯`
            : `╭─〔 🛡️ *SPAMCLOSE DESACTIVADO* 〕\n│ 🔴 Modo: *OFF*\n│ El bot no cerrará el grupo por spam.\n╰─╯`
    );
}

export { pluginConfig as config, handler };
