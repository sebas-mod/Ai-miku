import { askGroq, getAIQuestion, reactAI } from '../../src/lib/ai/groq-chat.js'

const pluginConfig = {
  name: 'chatgpt4o',
  alias: ['gpt4o', 'gpt', 'chatgpt', 'ia4o', 'preguntargpt'],
  category: 'ai',
  description: 'Comando compatible que responde mediante la IA Groq configurada.',
  usage: '.chatgpt4o <pregunta>',
  example: '.chatgpt4o ¿qué es un agujero negro?',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
}

async function handler(m, context = {}) {
  const prefix = m.prefix || context.usedPrefix || context.prefix || '.'
  const prompt = getAIQuestion(m, context)
  if (!prompt) return m.reply(`Pregunta algo a la IA Groq.\nEjemplo: ${prefix}chatgpt4o ¿qué es un agujero negro?`)

  await reactAI(m, '⏳')
  try {
    const answer = await askGroq(prompt)
    await m.reply(`🤖 *IA de Miku · Groq*\n\n${answer}`)
    await reactAI(m, '✅')
  } catch (error) {
    console.error('[CHATGPT4O-COMPAT]', error?.message || error)
    await reactAI(m, '❌')
    await m.reply(`❌ No pude responder. ${error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'Groq tardó demasiado; inténtalo de nuevo.' : error?.message || 'Revisa la configuración de Groq.'}`)
  }
}

export { pluginConfig as config, handler }
