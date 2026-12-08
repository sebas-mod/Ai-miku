/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'

const listReminders = MikuRuntime.listReminders;
const userOf = MikuRuntime.userOf;
const formatRemaining = MikuRuntime.formatRemaining;
const formatWib = MikuRuntime.formatWib;

const pluginConfig = {
    name: "listingat",
    alias: ['listarecordatorios'],
    category: "tools",
    description: "listingat",
    usage: ".listingat",
    example: ".listingat",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  const mine = (r, sender) => userOf(r.sender) === userOf(sender)

  async function handler(m, { prefix, sender, reply }) {
      const rows = listReminders().filter(r => mine(r, sender)).sort((a, b) => a.due - b.due)
      if (!rows.length) return reply('No tienes ningún recordatorio activo.')
      return reply(
          `*▢ TUS RECORDATORIOS* (${rows.length})\n\n` +
          rows.map((r, i) => `${i + 1}. ${r.text.slice(0, 80)}\n   ⏰ ${formatWib(r.due)} (en ${formatRemaining(r.due)})`).join('\n') +
          `\n\nEliminar: ${prefix}delingat <número | all>`
      )
  }

export { pluginConfig as config, handler }
