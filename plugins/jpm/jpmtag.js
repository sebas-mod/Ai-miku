/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { MikuRuntime } from '../../src/lib/system/bridge.js'

const jpmGroups = MikuRuntime.jpmGroups;
const jpmCfg = MikuRuntime.jpmCfg;
const jpmLoop = MikuRuntime.jpmLoop;
const getMedia = MikuRuntime.getMedia;
const mediaContent = MikuRuntime.mediaContent;
const tagList = MikuRuntime.tagList;

const pluginConfig = {
    name: "jpmtag",
    alias: ['etiquetarjpm'],
    category: "jpm",
    description: "Comando jpm jpmtag",
    usage: ".jpmtag",
    example: ".jpmtag",
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

  async function handler(m, { sock, text, reply, example }) {
      const media = await getMedia(m)
      if (!text && !media) return example('mensaje para difundir (o responde con foto/vídeo + título)')

      const groups = await jpmGroups(sock)
      const delay = jpmCfg().delayJpmTag
      await reply(`*▢ ENVIANDO JPM TAG*\n• Total de grupos: ${groups.length}\n• Retardo: ${delay}ms`)

      const { ok, fail } = await jpmLoop(groups, delay, g => {
          const tag = tagList(g)
          const caption = `${text}\n${tag.text}`
          return sock.sendMessage(g.id, media ? mediaContent(media, caption, tag.mentions) : { text: caption, mentions: tag.mentions })
      })

      return reply(`*▢ JPM TAG TERMINADO*\n• Correctos: ${ok} grupo\n• Fallidos: ${fail} grupo`)
  }

export { pluginConfig as config, handler }
