const API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b'
const MAX_INPUT_CHARS = 6000
const MAX_OUTPUT_CHARS = 7000

const SYSTEM_PROMPT = [
  'Eres una asistente útil y clara integrada en el bot Ai Miku.',
  'Responde en español salvo que el usuario pida otro idioma.',
  'No inventes datos ni afirmes haber ejecutado acciones externas.',
].join(' ')

export function getAIQuestion(m, context = {}) {
  const fromContext = String(context.text || '').trim()
  const fromArgs = Array.isArray(m?.args) ? m.args.join(' ').trim() : ''
  const quoted = String(m?.quoted?.text || '').trim()
  return (fromContext || fromArgs || quoted).slice(0, MAX_INPUT_CHARS)
}

export function formatAIAnswer(value) {
  return String(value || '')
    .replace(/^#{1,6}\s*(.+)$/gm, (_, title) => `*${title.trim()}*`)
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1 ($2)')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_OUTPUT_CHARS)
}

export async function askGroq(prompt) {
  const apiKey = String(process.env.GROQ_API_KEY || '').trim()
  if (!apiKey) {
    throw new Error('Falta configurar GROQ_API_KEY en el entorno del bot.')
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: String(prompt).slice(0, MAX_INPUT_CHARS) },
      ],
      max_completion_tokens: 1200,
      stream: false,
    }),
    signal: AbortSignal.timeout(35_000),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Groq rechazó la clave o el acceso al modelo configurado.')
    }
    if (response.status === 429) {
      throw new Error('Groq alcanzó su límite temporal; espera un momento y vuelve a intentarlo.')
    }
    throw new Error(data?.error?.message || `Groq respondió HTTP ${response.status}.`)
  }

  const content = data?.choices?.[0]?.message?.content
  const answer = Array.isArray(content)
    ? content.map((part) => typeof part === 'string' ? part : part?.text || '').join('')
    : content
  const result = formatAIAnswer(answer)
  if (!result) throw new Error('Groq devolvió una respuesta vacía.')
  return result
}

export async function reactAI(m, emoji) {
  try {
    await m?.react?.(emoji)
  } catch {}
}
