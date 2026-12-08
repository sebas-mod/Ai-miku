/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'
import { need, pickTarget, assertCanPost, explain } from './channel-setch.js'

const pluginConfig = {
    name: "chdesc",
    alias: ['descripcioncanal'],
    category: "channel",
    description: "chdesc <texto>",
    usage: ".chdesc <texto>",
    example: ".chdesc <texto>",
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  async function handler(m, { sock, text, prefix, reply }) {
      const p = prefix || '.'
      try {
          const t = await pickTarget(sock, String(text || ''), p)
          assertCanPost(t)
          need(sock, 'newsletterUpdateDescription')
          if (!t.rest) return reply(`Complete la nueva descripción.\nEjemplo: ${p}chdesc Actualización de funciones bot`)
          if (t.rest.length > 500) return reply('La descripción debe tener como máximo 500 caracteres.')
          await sock.newsletterUpdateDescription(t.id, t.rest)
          return reply(`✅ Descripción del canal *${t.name}* actualizada.`)
      } catch (err) {
          console.log('[CH] chdesc:', err.message)
          return reply(`❌ ${explain(err)}`)
      }
  }

export { pluginConfig as config, handler }
