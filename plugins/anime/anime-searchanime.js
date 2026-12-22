import { MikuRuntime } from '../../src/lib/system/bridge.js'
import axios from 'axios'

const mikuWrapPlugin = MikuRuntime.mikuWrapPlugin
const JIKAN_API = 'https://api.jikan.moe/v4/anime'
const LEGACY_API = 'https://api-gura-test.onrender.com/nontonanime/search'

const pluginConfig = {
  name: 'searchanime',
  alias: ['buscanime', 'buscoanime', 'buscaranime'],
  category: 'anime',
  description: 'Busca animes por título usando Jikan/MyAnimeList y un proveedor de respaldo.',
  usage: '.searchanime <nombre>',
  example: '.searchanime naruto',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 1,
  isEnabled: true,
}

const clean = (value, limit = 180) => String(value || '')
  .replace(/[\u0000-\u001f]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, limit)

async function searchJikan(query) {
  const { data } = await axios.get(JIKAN_API, {
    params: { q: query, limit: 10, sfw: true },
    headers: { Accept: 'application/json', 'User-Agent': 'Ai-Miku/2.0 (anime search)' },
    timeout: 18_000,
  })
  const rows = Array.isArray(data?.data) ? data.data : []
  return {
    source: 'Jikan / MyAnimeList',
    total: data?.pagination?.items?.total || rows.length,
    list: rows.map((anime) => ({
      title: anime.title_english || anime.title || 'Título desconocido',
      status: anime.status || '',
      badges: [anime.type, anime.episodes ? `${anime.episodes} episodios` : ''].filter(Boolean),
      score: anime.score || '',
      link: anime.url || '',
      image: anime.images?.jpg?.image_url || anime.images?.webp?.image_url || '',
    })),
  }
}

async function searchLegacy(query) {
  const { data } = await axios.get(LEGACY_API, { params: { q: query }, timeout: 12_000 })
  if (!Array.isArray(data?.result)) throw new Error(data?.message || 'El proveedor de respaldo devolvió un formato no válido.')
  return {
    source: 'respaldo',
    total: data.total || data.result.length,
    list: data.result.map((anime) => ({
      title: anime.title || 'Título desconocido',
      status: anime.status || '',
      badges: Array.isArray(anime.badges) ? anime.badges : [],
      score: anime.score || '',
      link: anime.link || '',
      image: anime.image || '',
    })),
  }
}

async function run(m, { sock, args = [], text = '' }) {
  const query = (args.length ? args.join(' ') : text).trim()
  if (!query) return m.reply(`Uso: ${m.prefix || '.'}searchanime <nombre del anime>\nEjemplo: ${m.prefix || '.'}searchanime naruto`)

  await m.react?.('🔎')
  let results
  let primaryError
  try {
    results = await searchJikan(query)
  } catch (error) {
    primaryError = error
  }
  if (!results?.list?.length) {
    try {
      results = await searchLegacy(query)
    } catch (error) {
      console.error('[SEARCHANIME]', primaryError?.message || '-', error?.message || error)
      await m.react?.('❌')
      return m.reply(`No pude consultar la búsqueda de anime ahora. ${primaryError?.response?.status === 429 ? 'Jikan está limitando consultas; espera unos segundos.' : 'Inténtalo de nuevo más tarde.'}`)
    }
  }

  if (!results.list.length) {
    await m.react?.('❌')
    return m.reply(`No se encontraron resultados para: ${query}`)
  }

  const shown = results.list.slice(0, 10)
  const lines = shown.map((anime, index) => {
    const details = [anime.status, ...(anime.badges || []), anime.score ? `Puntuación ${anime.score}` : ''].filter(Boolean)
    return `*${index + 1}. ${clean(anime.title)}*${details.length ? `\n- ${details.map(clean).join(' · ')}` : ''}${anime.link ? `\n- ${anime.link}` : ''}`
  })
  const caption = `🔍 *BÚSQUEDA DE ANIME*\nConsulta: ${clean(query)}\nResultados: ${results.total}\nFuente: ${results.source}\n\n${lines.join('\n\n')}\n\n_Mostrando ${shown.length} de ${results.list.length}._`
  const image = results.list[0]?.image
  if (image && sock?.sendMessage) {
    await sock.sendMessage(m.chat, { image: { url: image }, caption }, { quoted: m })
  } else {
    await m.reply(caption)
  }
  await m.react?.('✅')
}

const handler = mikuWrapPlugin(pluginConfig, (m, ctx) => run(m, {
  ...ctx,
  sock: ctx.sock || ctx.conn,
  args: ctx.args || m.args || [],
  text: ctx.text || '',
}))

export { pluginConfig as config, handler }
