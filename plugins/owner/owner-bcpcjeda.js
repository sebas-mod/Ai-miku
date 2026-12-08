/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from '../../src/lib/data/database.js'

const pluginConfig = {
  name: 'bcpcjeda',
  alias: ['retrasodifusionprivada', 'pausardifusionprivada', 'cambiarpausadifusionprivada'],
  category: 'owner',
  description: 'Atur jeda broadcast private chat',
  usage: '.bcpcjeda <tiempo> (contoh: 5s, 2m, 1h)',
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true
}

function parseDelay(input) {
  if (!input) return null
  const match = input.match(/^(\d+)(s|m|h|d)$/i)
  if (!match) return null
  const val = parseInt(match[1])
  const unit = match[2].toLowerCase()
  switch (unit) {
    case 's': return val * 1000
    case 'm': return val * 60 * 1000
    case 'h': return val * 60 * 60 * 1000
    case 'd': return val * 24 * 60 * 60 * 1000
    default: return null
  }
}

function formatDelay(ms) {
  if (ms >= 86400000) return `${(ms / 86400000).toFixed(0)} días`
  if (ms >= 3600000) return `${(ms / 3600000).toFixed(0)} horas`
  if (ms >= 60000) return `${(ms / 60000).toFixed(0)} minutos`
  return `${(ms / 1000).toFixed(0)} segundos`
}

async function handler(m) {
  const db = getDatabase()
  const input = m.text?.trim()
  const current = db.setting('jedaBcpc') || 5000

  if (!input) {
    return m.reply(
      `⏱️ *JEDA BROADCAST PRIVATE*\n\n` +
      `Pausa actual: *${formatDelay(current)}* (${current}ms)\n\n` +
      `*CÓMO USAR:*\n` +
      `> \`${m.prefix}bcpcjeda <número><unidad>\`\n\n` +
      `*SATUAN:*\n` +
      `• \`s\` — segundos\n• \`m\` — minutos\n• \`h\` — horas\n• \`d\` — días\n\n` +
      `*EJEMPLO:*\n` +
      `> \`${m.prefix}bcpcjeda 5s\` → 5 segundos\n` +
      `> \`${m.prefix}bcpcjeda 2m\` → 2 minutos\n` +
      `> \`${m.prefix}bcpcjeda 1h\` → 1 hora`
    )
  }

  const ms = parseDelay(input)
  if (!ms || ms < 1000) {
    return m.reply('❌ Formato incorrecto. Ejemplo: `5s`, `2m`, `1h`, `1d`')
  }

  const prev = current
  db.setting('jedaBcpc', ms)

  return m.reply(
    `✅ *Intervalo de difusión privada cambiado*\n\n` +
    `Sebelumnya: *${formatDelay(prev)}*\n` +
    `Ahora: *${formatDelay(ms)}*`
  )
}

export { pluginConfig as config, handler }
