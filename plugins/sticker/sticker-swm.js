/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'

const config = MikuRuntime.config;
const te = MikuRuntime.te;
const addExifToWebp = MikuRuntime.addExifToWebp;

  const pluginConfig = {
      name: 'swm',
      alias: ['marcadeagua'],
      category: "sticker",
      description: 'Cambia el nombre del pack y el autor de un sticker',
      usage: '.swm <packname> o .swm <packname>|<author>',
      example: '.swm BotName',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 1,
      isEnabled: true
  }

  async function handler(m, { sock, config: botConfig }) {
      const quoted = m.quoted

      if (!quoted) {
          return m.reply(
              `🖼️ *sᴛɪᴄᴋᴇʀ ᴡᴀᴛᴇʀᴍᴀʀᴋ*\n\n` +
              `> Responda sticker con el título:\n` +
              `> \`${m.prefix}swm packname\`\n\n` +
              `*EJEMPLO:*\n` +
              `> \`${m.prefix}swm NombrePack\`\n` +
              `> \`${m.prefix}swm NombrePack|NombreAutor\` _(nombre del pack + autor)_`
          )
      }

      const isSticker = quoted.type === 'stickerMessage' || quoted.isSticker
      if (!isSticker) {
          return m.reply(`❌ *FALLÓ*\n\n> Responder mensaje sticker, no ${quoted.type?.replace('Message', '') || 'media lain'}`)
      }

      const input = m.text?.trim()
      if (!input) {
          return m.reply(
              `❌ *ERROR*\n\n` +
              `> Ingresa el nombre del paquete\n\n` +
              `*EJEMPLO:*\n` +
              `> \`${m.prefix}swm NombrePack\`\n` +
              `> \`${m.prefix}swm NombrePack|NombreAutor\` _(+ autor)_`
          )
      }

      let packname, author

      if (input.includes('|')) {
          const parts = input.split('|')
          packname = parts[0]?.trim() || ''
          author = parts[1]?.trim() || ''
      } else {
          packname = input
          author = ''
      }

      m.react('🕕')

      try {
          const buffer = await quoted.download()

          if (!buffer || buffer.length === 0) {
              m.react('❌')
              return m.reply(`❌ *FALLÓ*\n\n> No se pudo descargar sticker`)
          }

          const exifOpts = { packname, author, emojis: ['🤖'] }
          const riff = buffer.slice(0, 4).toString('ascii')
          const webpSig = buffer.length >= 12 ? buffer.slice(8, 12).toString('ascii') : ''
          const isWebp = riff === 'RIFF' && webpSig === 'WEBP'

          if (isWebp) {
              const stickerBuffer = await addExifToWebp(buffer, exifOpts)
              await sock.sendMessage(m.chat, {
                  sticker: stickerBuffer,
                  contextInfo: { isForwarded: true, forwardingScore: 1 }
              }, { quoted: m })
          } else {
              const isVideo = buffer.slice(0, 3).toString('hex') === '000000' ||
                              buffer.slice(4, 8).toString('ascii') === 'ftyp'

              if (isVideo) {
                  await sock.sendVideoAsSticker(m.chat, buffer, m, exifOpts)
              } else {
                  await sock.sendImageAsSticker(m.chat, buffer, m, exifOpts)
              }
          }

          m.react('✅')
      } catch (error) {
          console.error('[SWM] Error:', error.message)
          m.react('☢')
          m.reply(te(m.prefix, m.command, m.pushName))
      }
  }

export { pluginConfig as config, handler }
