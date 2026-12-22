import { askGroq, getAIQuestion, reactAI } from '../../src/lib/ai/groq-chat.js'

const pluginConfig = {
  name: 'claude',
  alias: [],
  category: 'ai',
  description: 'Comando compatible que responde mediante la IA Groq configurada.',
  usage: '.claude <pregunta>',
  example: '.claude explica cómo funciona blockchain',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
}

async function handler(m, context = {}) {
  const prefix = m.prefix || context.usedPrefix || context.prefix || '.'
  const command = context.command || m.command || 'claude'
  const prompt = getAIQuestion(m, context)
  if (!prompt) return m.reply(`Ejemplo:\n${prefix}${command} explica cómo funciona blockchain`)

  await reactAI(m, '⏳')
  try {
    const answer = await askGroq(prompt)
    await m.reply(`🤖 *IA de Miku · Groq*\n\n${answer}`)
    await reactAI(m, '✅')
  } catch (error) {
    console.error('[CLAUDE-COMPAT]', error?.message || error)
    await reactAI(m, '❌')
    await m.reply(`❌ No pude responder. ${error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'Groq tardó demasiado; inténtalo de nuevo.' : error?.message || 'Revisa la configuración de Groq.'}`)
  }
}

export { pluginConfig as config, handler }
