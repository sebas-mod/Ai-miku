/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "waifurandom",
  alias: ["waifualatoria", "waifuazar", "waifualazar"],
  category: "anime",
  description: "Envía una imagen aleatoria de waifu",
  usage: ".waifurandom",
  example: ".waifurandom",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

const API = "https://api-gura-test.onrender.com/random/waifu";

async function handler(m, { sock, reply }) {
  await m.react("💕").catch(() => {});
  try {
    await sock.sendMessage(
      m.chat,
      {
        image: { url: API },
        caption: "💕 *Waifu aleatoria* 💕",
      },
      { quoted: m }
    );
    await m.react("✅").catch(() => {});
  } catch (e) {
    await m.react("❌").catch(() => {});
    return reply(`❌ No se pudo obtener la waifu: ${e?.message || e}`);
  }
}

export { pluginConfig as config, handler };
