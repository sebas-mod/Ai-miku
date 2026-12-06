/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import config from "../../config.js";
import {
  getMentionJid,
  resolveFromSock,
  isLid,
  cacheParticipantLids,
} from "../../src/lib/core/lid.js";

const pluginConfig = {
  name: "top5",
  alias: ["topgrupo", "rankinggrupo", "topaleatorio"],
  category: "fun",
  description: "Muestra un top 5 aleatorio del grupo",
  usage: ".top <tema>",
  example: ".top más lindos",
  isGroup: true,
  cooldown: 10,
  energi: 2,
  isEnabled: true,
};

async function handler(m, { sock }) {
  if (!m.isGroup) return m.reply(config.messages.groupOnly);
  const tema = (m.text || "").trim() || "del grupo";
  let participants = m.groupMetadata?.participants || [];
  if (participants.length === 0) {
    const fresh = await sock.groupMetadata(m.chat).catch(() => null);
    participants = fresh?.participants || [];
  }
  cacheParticipantLids(participants);
  if (participants.length < 2) return m.reply(`❌ ¡No hay suficientes miembros en el grupo!`);

  const resolveJid = async (p) => {
    let jid = getMentionJid(p) || p.phoneNumber || p.jid || p.id || p.lid;
    if (isLid(jid)) {
      const pn = await resolveFromSock(jid, sock).catch(() => null);
      if (pn && !isLid(pn)) jid = pn;
    }
    return jid;
  };

  const shuffled = [...participants].sort(() => Math.random() - 0.5).slice(0, 5);
  const jids = [];
  const lines = [];
  for (let i = 0; i < shuffled.length; i++) {
    const jid = await resolveJid(shuffled[i]);
    jids.push(jid);
    const n = String(jid).split("@")[0].split(":")[0];
    lines.push(`${i + 1}. @${n}`);
  }
  await m.reply(`🏆 *TOP 5 ${tema.toUpperCase()}*\n\n${lines.join("\n")}`, { mentions: jids });
}

export { pluginConfig as config, handler };
