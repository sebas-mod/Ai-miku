/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'

const pluginConfig = {
    name: "stopjpmbasic",
    alias: ["detenerjpm"],
    category: "jpm",
    description: "Comando jpm stopjpmbasic",
    usage: ".stopjpmbasic",
    example: ".stopjpmbasic",
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  async function handler(m, { reply }) {
      if (!global.__jpmBasicRunning) return reply('❌ No se está ejecutando JPM Basic.')
      global.__jpmBasicStop = true
      return reply('*▢ DETENER JPM BASIC*\n• Estado : Deteniendo JPM Basic...')
  }

export { pluginConfig as config, handler }
