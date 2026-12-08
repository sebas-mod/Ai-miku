/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getParticipantJids } from '../../src/lib/core/lid.js'
import te from '../../src/lib/core/error.js'
const pluginConfig = {
    name: ['htpremium', 'hidetagpremium', 'htprem'],
    alias: ['avisarpremium', 'mencionarpremium'],
    category: 'group',
    description: 'Menciona a todos respondiendo a un mensaje (texto/archivo)',
    usage: '.htprem [mensaje] o responde a un mensaje',
    example: '.htprem o responde a un mensaje y luego .htprem',
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    cooldown: 30,
    energi: 0,
    isEnabled: true,
    isAdmin: true,
    isBotAdmin: false
}

async function handler(m, { sock }) {
    try {
        const groupMeta = m.groupMetadata
        const participants = groupMeta.participants || []
        const mentions = getParticipantJids(participants)
        const quoted = m.quoted
        const [cmd, text] = m.text?.split('|')
        if (quoted) {
            const qMsg = quoted.message || {}
            const type = Object.keys(qMsg)[0]
            if (type === 'imageMessage') {
                const media = await quoted.download()
                const caption = qMsg.imageMessage?.caption || text || ''
                return sock.sendMessage(m.chat, {
                    image: media,
                    caption,
                    mentions
                })
            }
            if (type === 'videoMessage') {
                const media = await quoted.download()
                const caption = qMsg.videoMessage?.caption || text || ''
                return sock.sendMessage(m.chat, {
                    video: media,
                    caption,
                    mentions
                })
            }
            if (type === 'stickerMessage') {
                const media = await quoted.download()
                await sock.sendMessage(m.chat, {
                    sticker: media,
                    mentions
                })
                if (text) {
                    await sock.sendMessage(m.chat, {
                        text,
                        mentions
                    })
                }
                return
            }
            if (type === 'audioMessage') {
                const media = await quoted.download()
                const audioMsg = qMsg.audioMessage || {}

                await sock.sendMessage(m.chat, {
                    audio: media,
                    mimetype: audioMsg.mimetype,
                    ptt: audioMsg.ptt || false,
                    mentions
                })

                if (text) {
                    await sock.sendMessage(m.chat, {
                        text,
                        mentions
                    })
                }
                return
            }
            if (type === 'documentMessage') {
                const media = await quoted.download()
                const docMsg = qMsg.documentMessage || {}

                await sock.sendMessage(m.chat, {
                    document: media,
                    mimetype: docMsg.mimetype,
                    fileName: docMsg.fileName || 'file',
                    mentions
                })

                if (text) {
                    await sock.sendMessage(m.chat, {
                        text,
                        mentions
                    })
                }
                return
            }
            const quotedText =
                quoted.text ||
                qMsg.conversation ||
                qMsg.extendedTextMessage?.text ||
                ''

            const finalText = text || quotedText

            if (!finalText) {
                return m.reply('❌ *Mensaje vacío*')
            }

            return sock.sendMessage(m.chat, {
                text: finalText,
                mentions
            })
        }
        if (!text) {
            return m.reply(
                `📢 *HIDETAG PREMIUM*\n\n` +
                `• Responde a un mensaje y escribe \`${m.prefix}ht\`\n` +
                `• O escribe \`${m.prefix}ht <etiqueta personalizada> | <mensaje>\`\n\n` +
                `• Ejemplo: \`${m.prefix}ht everyone | hola a todos\`\n\n` +
                `Compatible con: texto, imágenes, videos, stickers, audio y documentos`
            )
        }

        await sock.sendMessage(m.chat, {
            text: `@${m.chat} ${text} `,
            contextInfo: {
                groupMentions: [{
                    groupJid: m.chat,
                    groupSubject: cmd
                }],
                mentionedJid: mentions
            }
        }, { quoted: m })

    } catch (err) {
        m.reply(te(m.prefix, m.command, m.pushName))
    }
}

export { pluginConfig as config, handler }
