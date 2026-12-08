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
import axios from "axios";

  const pluginConfig = {
    name: "hotanime",
    alias: ["animeemision", "animepopulares", "animecaliente"],
    category: "anime",
    description: "Muestra anime en emisión / populares (hot)",
    usage: ".hotanime",
    example: ".hotanime",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true,
  };

  async function run(m, { sock }) {
    await m.react("🕕");

    try {
      const response = await axios.get("https://api-gura-test.onrender.com/anime/animedao/hot", {
        timeout: 20000,
      });
      const data = response.data;

      if (!data || !data.status || !Array.isArray(data.result) || data.result.length === 0) {
        await m.react("❌");
        return m.reply("No se pudo obtener la lista de anime en emisión.");
      }

      const list = data.result;
      let txt = `🔥 *ANIME EN EMISIÓN / HOT* 🔥\n\n`;
      txt += `Total: ${data.total || list.length}\n\n`;

      const maxItems = Math.min(list.length, 12);
      for (let i = 0; i < maxItems; i++) {
        const a = list[i];
        txt += `*${i + 1}. ${a.title}*\n`;
        if (a.animeName) txt += `- JP: ${a.animeName}\n`;
        if (a.episode !== undefined) txt += `- Episodio: ${a.episode}\n`;
        if (a.status) txt += `- Estado: ${a.status}\n`;
        if (a.score !== null && a.score !== undefined) txt += `- Score: ${a.score}\n`;
        if (Array.isArray(a.genres) && a.genres.length) txt += `- Géneros: ${a.genres.join(", ")}\n`;
        if (a.link) txt += `- Link: ${a.link}\n`;
        txt += `\n`;
      }

      txt += `_Mostrando ${maxItems} de ${list.length} resultados._`;

      await m.react("✅");

      const firstImage = list[0]?.image;
      if (firstImage) {
        await sock.sendMessage(m.chat, { image: { url: firstImage }, caption: txt }, { quoted: m });
      } else {
        await m.reply(txt);
      }
    } catch (error) {
      console.error("[HOTANIME Plugin Error]", error?.message || error);
      await m.react("❌");
      m.reply("Lo sentimos, se produjo un error al contactar con el servidor. Por favor inténtalo de nuevo.");
    }
  }

  const handler = mikuWrapPlugin(pluginConfig, (m, ctx) => run(m, { ...ctx, conn: ctx.sock, usedPrefix: ctx.prefix, args: m.args || [] }))

export { pluginConfig as config, handler }
