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

  const pluginConfig = {
      name: 'bratvid2',
      alias: ["bratvideo2"],
      category: "sticker",
      description: 'Genera un video brat v2',
      usage: '.bratvid2 <texto>',
      example: '.bratvid2 hola mundo',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 1,
      isEnabled: true
  }

  async function handler(m, { sock }) {
      const text = m.args.join(' ')

      if (!text) {
          return m.reply(`🎬 *VIDEO BRAT V2*\n\n> Introducir texto\n\n\`Ejemplo: ${m.prefix}bratvid2 hola mundo\``)
      }

      m.react('🕕')

      try {
          const url = `https://api-faa.my.id/faa/bratvid?text=${encodeURIComponent(text)}`
          await sock.sendVideoAsSticker(m.chat, url, m, {
              packname: config.sticker.packname,
              author: config.sticker.author
          })
          m.react('✅')
      } catch (error) {
          m.react('☢')
          m.reply(te(m.prefix, m.command, m.pushName))
      }
  }

export { pluginConfig as config, handler }
