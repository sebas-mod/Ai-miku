/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'
import { need, pickTarget, explain } from './channel-setch.js'

const pluginConfig = {
    name: "chunmute",
    alias: ['dessilenciarcanal'],
    category: "channel",
    description: "chunmute <enlace>",
    usage: ".chunmute <enlace>",
    example: ".chunmute <enlace>",
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  async function handler(m, { sock, text, prefix, reply }) {
      try {
          need(sock, 'newsletterUnmute')
          const t = await pickTarget(sock, text, prefix)
          await sock.newsletterUnmute(t.id)
          return reply(`✅ Silencio del canal desactivado: *${t.name}*`)
      } catch (err) {
          console.log('[CH] chunmute:', err.message)
          return reply(`❌ ${explain(err)}${/Todavía no hay canal/.test(String(err.message)) ? '' : `\nEjemplo: ${prefix || '.'}chunmute <enlace del canal>`}`)
      }
  }

export { pluginConfig as config, handler }
