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
    name: "chunfollow",
    alias: [],
    category: "channel",
    description: "chunfollow <enlace>",
    usage: ".chunfollow <enlace>",
    example: ".chunfollow <enlace>",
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
          need(sock, 'newsletterUnfollow')
          const t = await pickTarget(sock, text, prefix)
          await sock.newsletterUnfollow(t.id)
          return reply(`✅ Dejar de seguir canales: *${t.name}*`)
      } catch (err) {
          console.log('[CH] chunfollow:', err.message)
          return reply(`❌ ${explain(err)}${/Belum ada saluran/.test(String(err.message)) ? '' : `\nEjemplo: ${prefix || '.'}chunfollow <enlace del canal>`}`)
      }
  }

export { pluginConfig as config, handler }
