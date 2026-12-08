/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'

const fetchJSON = MikuRuntime.fetchJSON;
const FriendlyError = MikuRuntime.FriendlyError;
const guard = MikuRuntime.guard;

const pluginConfig = {
    name: "cekgempa",
    alias: ['revisarterremoto'],
    category: "search",
    description: "cekgempa",
    usage: ".cekgempa",
    example: ".cekgempa",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  const BASE = 'https://data.bmkg.go.id/DataMKG/TEWS'
  const SHAKEMAP = 'https://static.bmkg.go.id'

  const LISTS = {
      m5: { file: 'gempaterkini.json', title: 'TERREMOTOS M 5.0+ (ÚLTIMOS 15)' },
      dirasakan: { file: 'gempadirasakan.json', title: 'TERREMOTOS SENTIDOS (ÚLTIMOS 15)' }
  }

  const show = (v, fallback = '-') => (v === undefined || v === null || String(v).trim() === '' ? fallback : String(v).trim())

  let handler = guard(async (m, { sock, text, reply }) => {
      const arg = String(text || '').trim().toLowerCase()

      if (arg) {
          const key = arg.replace(/\s+/g, '')
          const list = LISTS[key === 'm5.0' || key === 'm5+' ? 'm5' : key]
          if (!list) return reply('Opción desconocida.\n\nUsar:\n- checkearthquake (último terremoto)\n- comprobar terremoto M5\n- comprobar el terremoto sentido')

          const json = await fetchJSON(`${BASE}/${list.file}`)
          const data = json?.Infogempa?.gempa
          const items = Array.isArray(data) ? data : (data ? [data] : [])
          if (!items.length) throw new FriendlyError('Los datos del terremoto aún no están disponibles desde BMKG.')

          const lines = items.slice(0, 15).map((g, i) =>
              `${i + 1}. M ${show(g.Magnitude)} | ${show(g.Tanggal)} ${show(g.Jam)}\n    ${show(g.Wilayah)}`
          )
          return reply(`🌋 *${list.title}*\n\n${lines.join('\n')}\n\n_Fuente: BMKG_`)
      }

      const json = await fetchJSON(`${BASE}/autogempa.json`)
      const g = json?.Infogempa?.gempa
      if (!g || typeof g !== 'object') throw new FriendlyError('Los datos del terremoto aún no están disponibles desde BMKG.')

      const caption =
          `🌋 *TERREMOTO MÁS RECIENTE*\n\n` +
          `Tiempo: ${show(g.Tanggal)} ${show(g.Jam)}\n` +
          `Magnitudo   : ${show(g.Magnitude)}\n` +
          `Profundidad : ${show(g.Kedalaman)}\n` +
          `Ubicación   : ${show(g.Wilayah)}\n` +
          `Coordenadas : ${show(g.Lintang)}, ${show(g.Bujur)}\n` +
          `Potencial   : ${show(g.Potensi)}\n` +
          `Sentido     : ${show(g.Dirasakan)}\n\n` +
          `_Fuente: BMKG_`

      const shakemap = show(g.Shakemap, '')
      if (shakemap) {
          try {
              await sock.sendMessage(m.chat, { image: { url: `${SHAKEMAP}/${shakemap}` }, caption }, { quoted: m })
              return
          } catch {
          }
      }
      return reply(caption)
  })

export { pluginConfig as config, handler }
