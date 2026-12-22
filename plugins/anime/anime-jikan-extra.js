const config = {
  name: 'jikan',
  alias: ['malanime'],
  category: 'anime',
  description: 'Consulta personajes, staff y recomendaciones de anime mediante la API pública de Jikan/MyAnimeList.',
  usage: '.jikan characters|staff|recommend <ID de MAL o título>',
  example: '.jikan characters Naruto',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
}

const API = 'https://api.jikan.moe/v4'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const clean = (value, limit = 120) => String(value || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, limit)

async function getJson(path, attempt = 0) {
  const response = await fetch(`${API}${path}`, {
    headers: { 'User-Agent': 'Ai-Miku/2.0 (Jikan anime lookup)', Accept: 'application/json' },
    signal: AbortSignal.timeout(20_000),
  })
  if (response.status === 429 && attempt < 1) {
    await sleep(1100)
    return getJson(path, attempt + 1)
  }
  if (!response.ok) throw new Error(response.status === 429 ? 'Jikan está limitando consultas; espera unos segundos.' : `Jikan respondió HTTP ${response.status}.`)
  return response.json()
}

async function resolveAnimeId(raw) {
  const value = String(raw || '').trim()
  const urlMatch = value.match(/myanimelist\.net\/anime\/(\d+)/i)
  const numeric = value.match(/^\d{1,10}$/)
  if (urlMatch || numeric) return { id: urlMatch?.[1] || numeric[0], title: '' }
  const result = await getJson(`/anime?q=${encodeURIComponent(value)}&limit=1`)
  const anime = result?.data?.[0]
  if (!anime?.mal_id) throw new Error('No encontré ese anime en MyAnimeList/Jikan.')
  return { id: String(anime.mal_id), title: anime.title || anime.title_english || '' }
}

function parseOperation(args) {
  const commands = new Map([
    ['characters', 'characters'], ['character', 'characters'], ['personajes', 'characters'],
    ['staff', 'staff'], ['equipo', 'staff'], ['personal', 'staff'],
    ['recommend', 'recommendations'], ['recommendations', 'recommendations'], ['recomendaciones', 'recommendations'], ['recomienda', 'recommendations'],
  ])
  const operation = commands.get(String(args[0] || '').toLowerCase())
  if (!operation) return null
  return { operation, query: args.slice(1).join(' ').trim() }
}

async function handler(m, { args = [], usedPrefix = '.', command = 'jikan' }) {
  const parsed = parseOperation(args.length ? args : (m.args || []))
  if (!parsed) {
    return m.reply(`🌸 *Jikan / MyAnimeList*\n\nUsos:\n• ${usedPrefix}${command} characters <ID o título>\n• ${usedPrefix}${command} staff <ID o título>\n• ${usedPrefix}${command} recommend <ID o título>\n\nEjemplo: ${usedPrefix}${command} characters Naruto`)
  }
  if (!parsed.query) return m.reply('Indica el ID de MyAnimeList o el título del anime.')

  try {
    await m.react?.('⏳')
    const { id, title } = await resolveAnimeId(parsed.query)
    await sleep(400)
    const result = await getJson(`/anime/${id}/${parsed.operation}`)
    const data = Array.isArray(result?.data) ? result.data : []
    const animeName = clean(title || `MAL ID ${id}`)
    const link = `https://myanimelist.net/anime/${id}`
    let content

    if (parsed.operation === 'characters') {
      const rows = data.slice(0, 10).map((row) => {
        const name = clean(row.character?.name || 'Nombre desconocido')
        const voiceActor = row.voice_actors?.find((actor) => /japanese/i.test(actor.language || ''))?.person?.name
        return `• *${name}* — ${clean(row.role || 'rol sin especificar')}${voiceActor ? ` · voz: ${clean(voiceActor, 80)}` : ''}`
      })
      content = rows.length ? rows.join('\n') : 'Jikan no devolvió personajes para este anime.'
    } else if (parsed.operation === 'staff') {
      const rows = data.slice(0, 12).map((row) => `• *${clean(row.person?.name || 'Nombre desconocido')}* — ${clean((row.positions || []).join(', ') || 'puesto no especificado')}`)
      content = rows.length ? rows.join('\n') : 'Jikan no devolvió información de staff para este anime.'
    } else {
      const rows = data.slice(0, 10).map((row) => {
        const entry = row.entry || {}
        const votes = Number(row.votes || 0)
        const url = typeof entry.url === 'string' ? entry.url : ''
        return `• *${clean(entry.title || 'Título desconocido')}*${votes ? ` — ${votes} votos` : ''}${url ? `\n  ${url}` : ''}`
      })
      content = rows.length ? rows.join('\n') : 'Jikan no devolvió recomendaciones para este anime.'
    }

    await m.reply(`🎌 *${parsed.operation === 'characters' ? 'Personajes' : parsed.operation === 'staff' ? 'Staff' : 'Recomendaciones'}*\n*${animeName}*\n${link}\n\n${content}`)
    await m.react?.('✅')
  } catch (error) {
    await m.react?.('❌')
    return m.reply(`❌ No pude consultar Jikan: ${error.message}`)
  }
}

export { config, handler }
