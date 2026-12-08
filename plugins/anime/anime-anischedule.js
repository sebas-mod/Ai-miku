/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'
const mikuWrapPlugin = MikuRuntime.mikuWrapPlugin;
import axios from 'axios';
import { createCanvas } from '@napi-rs/canvas';

  const pluginConfig = {
      name: 'anischedule',
      alias: ['anihorario'],
      category: "anime",
      description: 'Muestra el horario de estreno del anime de esta temporada (desde la API de livechart)',
      usage: '.anischedule [día] [temporada]',
      example: '.anischedule\n.anischedule lunes\n.anischedule spring-2025',
      isOwner: false,
      isPremium: false,
      isGroup: true,
      isPrivate: false,
      cooldown: 10,
      energi: 1,
      isEnabled: true
  }

  const THEME = {
      bg: '#0a050f',
      primary: '#ff2a6d',
      secondary: '#ff69b4',
      textPrimary: '#ffffff',
      textSecondary: '#ff99bb',
      glow: '#ff2a6d',
      cardBg: '#1a0b1a'
  }

  const dayMap = {
      'senin': 'monday', 'sen': 'monday',
      'selasa': 'tuesday', 'sel': 'tuesday',
      'rabu': 'wednesday', 'rab': 'wednesday',
      'kamis': 'thursday', 'kam': 'thursday',
      'jumat': 'friday', 'jum': 'friday',
      'sabtu': 'saturday', 'sab': 'saturday',
      'minggu': 'sunday', 'min': 'sunday',
      'monday': 'monday', 'tuesday': 'tuesday', 'wednesday': 'wednesday',
      'thursday': 'thursday', 'friday': 'friday', 'saturday': 'saturday', 'sunday': 'sunday'
  }

  const hariIndonesia = {
      'monday': 'Lunes', 'tuesday': 'Martes', 'wednesday': 'Miércoles',
      'thursday': 'Jueves', 'friday': 'Viernes', 'saturday': 'Sábado', 'sunday': 'Domingo'
  }

  const seasonMap = {
      'winter': 'winter', 'spring': 'spring', 'summer': 'summer', 'fall': 'fall',
      'dingin': 'winter', 'semi': 'spring', 'panas': 'summer', 'gugur': 'fall'
  }

  const ANISTATION_API = "https://ani-station-schedule-api.vercel.app"

  const FALLBACK_SCHEDULES = {
      'spring-2025': [
          { title: "DAN DA DAN Season 2", time: "23:00", studio: "Science SARU", day: "thursday" },
          { title: "Spy x Family Season 3", time: "23:00", studio: "Wit Studio/CloverWorks", day: "saturday" },
          { title: "Jujutsu Kaisen: Shimetsu Kaiyuu", time: "23:56", studio: "MAPPA", day: "thursday" },
          { title: "One Piece", time: "09:30", studio: "Toei Animation", day: "sunday" },
          { title: "Solo Leveling Season 2", time: "00:00", studio: "A-1 Pictures", day: "saturday" }
      ],
      'summer-2025': [
          { title: "Oshi no Ko Season 3", time: "23:00", studio: "Doga Kobo", day: "wednesday" },
          { title: "Kaiju No. 8 Season 2", time: "23:00", studio: "Production I.G", day: "saturday" }
      ]
  }

  async function fetchScheduleFromAPI(seasonYear = null) {
      try {
          let seasonQuery = seasonYear

          if (!seasonQuery) {
              const now = new Date()
              const month = now.getMonth()
              const year = now.getFullYear()

              let season = 'spring'
              if (month >= 0 && month <= 2) season = 'winter'
              else if (month >= 3 && month <= 5) season = 'spring'
              else if (month >= 6 && month <= 8) season = 'summer'
              else season = 'fall'

              seasonQuery = `${season}-${year}`
          }

          console.log(`[AniSchedule] Fetching schedule for: ${seasonQuery}`)

          try {
              const response = await axios.get(`${ANISTATION_API}/${seasonQuery}`, {
                  timeout: 10000,
                  headers: { 'User-Agent': 'Mozilla/5.0' }
              })

              if (response.data && Array.isArray(response.data)) {
                  return { success: true, data: response.data, source: 'anistation', season: seasonQuery }
              }
          } catch (e) {
              console.log('[AniSchedule] AniStation API error:', e.message)
          }

          if (FALLBACK_SCHEDULES[seasonQuery]) {
              return { success: true, data: FALLBACK_SCHEDULES[seasonQuery], source: 'fallback', season: seasonQuery }
          }

          return { success: true, data: FALLBACK_SCHEDULES['spring-2025'], source: 'fallback', season: 'spring-2025', isDefault: true }

      } catch (err) {
          console.error('[AniSchedule] Error:', err)
          return { success: false, error: err.message }
      }
  }

  function filterByDay(schedules, day) {
      if (!day) return schedules
      return schedules.filter(s => s.day && s.day.toLowerCase() === day)
  }

  async function renderSchedule(schedules, season, filterDay = null, source = 'api') {
      const W = 650
      let H = 300 + Math.min(schedules.length, 15) * 60
      H = Math.min(H, 800)

      const canvas = createCanvas(W, H)
      const ctx = canvas.getContext('2d')

      const grad = ctx.createLinearGradient(0, 0, W, H)
      grad.addColorStop(0, '#0a050f')
      grad.addColorStop(1, '#1a0b1a')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = THEME.primary
      ctx.font = 'bold 22px "Segoe UI"'
      ctx.textAlign = 'center'
      ctx.shadowColor = THEME.glow
      ctx.shadowBlur = 10
      ctx.fillText('🦋 ANIME SCHEDULE 🦋', W/2, 40)
      ctx.shadowBlur = 0

      ctx.fillStyle = THEME.textSecondary
      ctx.font = '12px "Segoe UI"'
      let seasonText = season.toUpperCase()
      if (filterDay) seasonText += ` - ${hariIndonesia[filterDay] || filterDay}`
      ctx.fillText(seasonText, W/2, 65)

      let y = 95
      const maxShow = 12

      for (let i = 0; i < Math.min(schedules.length, maxShow); i++) {
          const anime = schedules[i]

          ctx.fillStyle = `${THEME.cardBg}cc`
          ctx.fillRect(20, y - 12, W - 40, 50)

          ctx.fillStyle = THEME.primary
          ctx.font = 'bold 13px "Segoe UI"'
          ctx.textAlign = 'left'
          let title = anime.title.length > 30 ? anime.title.substring(0, 27) + '...' : anime.title
          ctx.fillText(`${i+1}. ${title}`, 35, y + 5)

          ctx.fillStyle = THEME.textSecondary
          ctx.font = '10px "Segoe UI"'
          let info = `${anime.studio || 'Unknown'}`
          if (anime.time && anime.time !== 'TBA') info += ` • 🕐 ${anime.time}`
          if (anime.day && hariIndonesia[anime.day]) info += ` • 📆 ${hariIndonesia[anime.day]}`
          ctx.fillText(info, 35, y + 22)

          if (anime.score && anime.score !== 'N/A') {
              ctx.fillStyle = THEME.secondary
              ctx.font = '10px "Segoe UI"'
              ctx.fillText(`⭐ ${anime.score}`, W - 50, y + 5)
          }

          y += 52
      }

      if (schedules.length > maxShow) {
          ctx.fillStyle = THEME.textSecondary
          ctx.font = '10px "Segoe UI"'
          ctx.fillText(`+ ${schedules.length - maxShow} otros animes...`, W/2, y + 10)
      }

      ctx.fillStyle = `${THEME.textSecondary}80`
      ctx.font = '9px "Segoe UI"'
      ctx.fillText(`📡 Source: ${source}`, W/2, H - 12)

      return canvas.toBuffer('image/png')
  }

  function formatCaption(schedules, season, filterDay = null, source = 'api') {
      let caption = `🦋 *Ai Miku ANIME SCHEDULE* 🦋\n\n`
      caption += `📅 *Musim:* ${season.toUpperCase()}\n`
      if (filterDay) caption += `📆 *Día:* ${hariIndonesia[filterDay] || filterDay}\n`
      caption += `📡 *Source:* ${source}\n`
      caption += `━━━━━━━━━━━━━━━━━━━━\n\n`

      const maxShow = 12
      for (let i = 0; i < Math.min(schedules.length, maxShow); i++) {
          const anime = schedules[i]
          caption += `*${i+1}. ${anime.title}*\n`
          caption += `📀 Estudio: ${anime.studio || 'Desconocido'}\n`
          if (anime.time && anime.time !== 'TBA') caption += `🕐 Estreno: ${anime.time}\n`
          if (anime.day && hariIndonesia[anime.day]) caption += `📆 Día: ${hariIndonesia[anime.day]}\n`
          if (anime.episodes) caption += `📺 Episodios: ${anime.episodes}\n`
          if (anime.score && anime.score !== 'N/A') caption += `⭐ Puntuación: ${anime.score}\n`
          caption += `━━━━━━━━━━━━━━━━━━━━\n`
      }

      if (schedules.length > maxShow) {
          caption += `\n*+ ${schedules.length - maxShow} otro anime...*\n`
      }

      caption += `\n💕 *Ai Miku:* ${['Que lo disfrutes, darling~', '¡No olvides actualizar los episodios!', '¡Vamos a ver el anime nuevo!'][Math.floor(Math.random() * 3)]} 🦋`

      return caption
  }

  async function run(m, { sock }) {
      const args = m.args || []
      let dayFilter = null
      let seasonQuery = null

      for (const arg of args) {
          const lowerArg = arg.toLowerCase()
          if (dayMap[lowerArg]) {
              dayFilter = dayMap[lowerArg]
          } else if (lowerArg.includes('-')) {
              seasonQuery = lowerArg
          } else if (seasonMap[lowerArg]) {
              const now = new Date()
              seasonQuery = `${seasonMap[lowerArg]}-${now.getFullYear()}`
          }
      }

      await m.react('⏳')

      try {
          await m.reply('🦋 *Ai Miku:* Actualmente estoy viendo el último calendario de anime, cariño ~ espera un minuto, ¡vale! 💕')

          const result = await fetchScheduleFromAPI(seasonQuery)

          if (!result.success || !result.data || result.data.length === 0) {
              await m.react('❌')
              return m.reply(`❌ ¡No pude retomar el calendario del anime!\n\nInténtalo de nuevo más tarde, cariño~ 🦋`)
          }

          let schedules = result.data
          let filteredSchedules = schedules

          if (dayFilter) {
              filteredSchedules = filterByDay(schedules, dayFilter)
              if (filteredSchedules.length === 0) {
                  return m.reply(`📆 *Horario de anime diurno ${hariIndonesia[dayFilter]}*\n\nNo hay estrenos de anime hoy. ${hariIndonesia[dayFilter]} en estación ${result.season.toUpperCase()}, cariño ~\n\n🦋 Intente consultar otra temporada u otro día, está bien ~ 💕`)
              }
          }

          let sourceName = 'API'
          if (result.source === 'anistation') sourceName = 'LiveChart (AniStation)'
          else if (result.source === 'fallback') sourceName = 'Database (Fallback)'
          if (result.isDefault) sourceName += ' (Default)'

          try {
              const imgBuffer = await renderSchedule(filteredSchedules, result.season, dayFilter, sourceName)
              await sock.sendMessage(m.chat, {
                  image: imgBuffer,
                  caption: formatCaption(filteredSchedules, result.season, dayFilter, sourceName)
              }, { quoted: m })
          } catch (imgErr) {
              console.error('[AniSchedule] Canvas error:', imgErr)
              await m.reply(formatCaption(filteredSchedules, result.season, dayFilter, sourceName))
          }

          await m.react('✅')

      } catch (err) {
          console.error('[AniSchedule] Error:', err)
          await m.react('❌')
          await m.reply(`❌ *Error:* ${err.message}\n\nInténtalo de nuevo más tarde, cariño~ 🦋`)
      }
  }

  const handler = mikuWrapPlugin(pluginConfig, (m, ctx) => run(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))

export { pluginConfig as config, handler }
