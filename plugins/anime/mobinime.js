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
import axios from 'axios'

  class Mobinime {
    constructor() {
      this.inst = axios.create({
        baseURL: 'https://air.vunime.my.id/mobinime',
        headers: {
          'accept-encoding': 'gzip',
          'content-type': 'application/x-www-form-urlencoded; charset=utf-8',
          host: 'air.vunime.my.id',
          'user-agent': 'Dart/3.3 (dart:io)',
          'x-api-key': 'ThWmZq4t7w!z%C*F-JaNdRgUkXn2r5u8'
        }
      })
    }

    homepage = async () => {
      const { data } = await this.inst.get('/pages/homepage')
      return data
    }

    animeList = async (type, { page = '0', count = '15', genre = '' } = {}) => {
      const types = {
        series: '1',
        movie: '3',
        ova: '2',
        'live-action': '4'
      }

      if (!types[type]) throw 'Tipo de anime no válido'

      const genres = await this.genreList()
      const gnr = genres.find(
        g => g.title.toLowerCase().replace(/\s+/g, '-') === genre.toLowerCase()
      )?.id

      if (!gnr) throw 'Género no encontrado'

      const { data } = await this.inst.post('/anime/list', {
        perpage: count,
        startpage: page,
        userid: '',
        sort: '',
        genre: gnr,
        jenisanime: types[type]
      })

      return data
    }

    genreList = async () => {
      const { data } = await this.inst.get('/anime/genre')
      return data
    }

    search = async (query, { page = '0', count = '25' } = {}) => {
      if (!query) throw 'Consulta vacía'

      const { data } = await this.inst.post('/anime/search', {
        perpage: count,
        startpage: page,
        q: query
      })

      return data
    }

    detail = async (id) => {
      if (isNaN(id)) throw 'ID no es válido'

      const { data } = await this.inst.post('/anime/detail', {
        id: id.toString()
      })

      return data
    }

    stream = async (id, epsid, { quality = 'HD' } = {}) => {
      if (!id || !epsid) throw 'ID de anime y episodio obligatorios'

      const { data: srv } = await this.inst.post('/anime/get-server-list', {
        id: epsid.toString(),
        animeId: id.toString(),
        jenisAnime: '1',
        userId: ''
      })

      const { data } = await this.inst.post('/anime/get-url-video', {
        url: srv.serverurl,
        quality,
        position: '0'
      })

      if (!data?.url) throw 'Enlace de transmisión no encontrado'
      return data.url
    }
  }

  const mob = new Mobinime()

  const pluginConfig = {
    name: "mobinime",
    alias: [],
    category: "anime",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true,
  };

  async function run(m, { text, prefix, command }) {
      const usedPrefix = prefix || m.prefix || ".";
    try {
      if (!text)
        return m.reply(
  `🎌 *MOBINIME*
Uso:
${usedPrefix + command} buscar <título>
${usedPrefix + command} detalles <id>

Ejemplo:
${usedPrefix + command} buscar naruto`
        )

      const [sub, ...rest] = text.split(' ')
      const q = rest.join(' ')

      if (sub === 'search') {
        if (!q) return m.reply('Introduce el título del anime.')

        const res = await mob.search(q)
        if (!res?.data?.length) return m.reply('Anime no encontrado')

        let out = `🔎 *Resultados de la búsqueda*\n\n`
        res.data.slice(0, 10).forEach((v, i) => {
          out += `${i + 1}. *${v.title}*\n`
          out += `   ID: ${v.id}\n`
          out += `   Episodios: ${v.total_eps}\n\n`
        })

        return m.reply(out.trim())
      }

      if (sub === 'detail') {
        if (!q || isNaN(q)) return m.reply('Escribe el ID del anime')

        const d = await mob.detail(q)

        let out = `🎬 *${d.title}*\n\n`
        out += `⭐ Puntuación : ${d.rating}\n`
        out += `📺 Episodios : ${d.total_eps}\n`
        out += `📅 Estreno : ${d.release}\n`
        out += `🏷 Género : ${d.genre?.join(', ') || '-'}\n\n`
        out += `📝 Sinopsis:\n${d.sinopsis || '-'}`

        return m.reply(out)
      }

      m.reply('Subcomando no reconocido')
    } catch (e) {
      console.error(e)
      m.reply('❌ Se produjo un error al recuperar datos de anime.')
    }
  }

  const handler = mikuWrapPlugin(pluginConfig, (m, ctx) => run(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))

export { pluginConfig as config, handler }
