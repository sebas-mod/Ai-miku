/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'
import axios from 'axios'

const pluginConfig = {
    name: "ttmusic",
    alias: ['ttmusica'],
    category: "download",
    description: "ttmusic",
    usage: ".ttmusic",
    example: ".ttmusic",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true
}

  const formatDuration = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  };

  async function searchTikTok(query) {
    const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36';
    const providers = [
      async () => {
        const { data } = await axios.get('https://api.nexray.eu.cc/search/tiktok', {
          params: { q: query },
          headers: { 'User-Agent': UA, Accept: 'application/json' },
          timeout: 20000
        });
        const v = (Array.isArray(data?.result) ? data.result : []).find((x) => x?.id);
        if (!v) throw new Error('vacío');
        const user = v.author?.unique_id || v.author?.nickname || v.author?.fullname || 'tiktok';
        return `https://www.tiktok.com/@${user}/video/${v.id}`;
      },
      async () => {
        const { data } = await axios.get('https://api-yosoyyo-api-ofc.onrender.com/api/tiktoksearch', {
          params: { q: query, apiKey: 'sebasapi2024' },
          headers: { 'User-Agent': UA, Accept: 'application/json' },
          timeout: 30000
        });
        const raw = data?.result?.videos || data?.data?.videos || data?.result || data?.data || [];
        const v = Array.isArray(raw) ? raw[0] : null;
        const id = v?.video_id || v?.id || v?.aweme_id;
        if (!id) throw new Error('vacío');
        const user = (typeof v.author === 'object' ? v.author?.unique_id || v.author?.nickname : v.author) || v.username || 'tiktok';
        return `https://www.tiktok.com/@${user}/video/${id}`;
      },
      async () => {
        const { data } = await axios.get('https://tikwm.com/api/feed/search', {
          params: { keywords: query, count: 1 },
          headers: { 'User-Agent': UA, Accept: 'application/json' },
          timeout: 20000
        });
        const v = data?.code === 0 ? data.data?.videos?.[0] : null;
        if (!v) throw new Error('vacío');
        return `https://www.tiktok.com/@${v.author.unique_id}/video/${v.video_id}`;
      }
    ];
    for (const fn of providers) {
      try { return await fn(); } catch {}
    }
    throw 'Resultado no encontrado';
  }

  async function getTikTok(url) {
    const { data } = await axios.get(
      'https://tikwm.com/api/',
      {
        params: { url, hd: 1 },
        timeout: 20000
      }
    )

    if (!data || data.code !== 0) {
      throw 'Error al obtener los datos de TikTok'
    }

    return data.data
  }

  async function handler(m, { conn, text, usedPrefix, command }) {
    await m.react('🎵')

    const input = m.quoted ? m.quoted.text : text

    if (!input) {
      return m.reply(
        `Ejemplo:\n` +
        `${usedPrefix + command} https://vt.tiktok.com/xxxx\n` +
        `${usedPrefix + command} kurumi edit`
      )
    }

    try {
      let url = input

      if (!/^https?:\/\//i.test(input)) {
        url = await searchTikTok(input)
      }

      const res = await getTikTok(url)

      if (!res.music) {
        throw 'Audio de TikTok no encontrado'
      }

      const title = (res.title || '-').replace(/\s+/g, ' ').trim()
      const uploader = res.author?.nickname || res.author?.unique_id || '-'
      const duration = formatDuration(res.duration)

      const caption = `
— TIKTOK MUSIC —

❀ Título : ${title.length > 80 ? title.slice(0, 80) + '...' : title}
❀ Uploader : ${uploader}
❀ Duración : ${duration}
`.trim()

      await conn.sendMessage(
        m.chat,
        {
          audio: { url: res.music },
          mimetype: 'audio/mpeg',
          fileName: `${title}.mp3`
        },
        { quoted: m }
      )

      await m.reply(caption)
      await m.react('✅')
    } catch (e) {
      await m.react('❌')
      throw String(e)
    }
  }

export { pluginConfig as config, handler }
