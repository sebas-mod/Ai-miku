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
  name: "gorreado",
  alias: ["gorreada", "cornudo", "cornuda", "cuernos"],
  category: "fun",
  description: "Mide qué tan gorreado/a está alguien del grupo",
  usage: ".gorreado",
  isGroup: true,
  cooldown: 10,
  energi: 2,
  isEnabled: true,
};

async function handler(m, { sock }) {
  if (!m.isGroup) return m.reply(config.messages.groupOnly);
  let participants = m.groupMetadata?.participants || [];
  if (participants.length === 0) {
    const fresh = await sock.groupMetadata(m.chat).catch(() => null);
    participants = fresh?.participants || [];
  }
  cacheParticipantLids(participants);
  if (participants.length === 0) return m.reply(`❌ ¡No hay miembros en el grupo!`);

  const resolveJid = async (p) => {
    let jid = getMentionJid(p) || p.phoneNumber || p.jid || p.id || p.lid;
    if (isLid(jid)) {
      const pn = await resolveFromSock(jid, sock).catch(() => null);
      if (pn && !isLid(pn)) jid = pn;
    }
    return jid;
  };

  const target = participants[Math.floor(Math.random() * participants.length)];
  const jid = await resolveJid(target);
  const n = String(jid).split("@")[0].split(":")[0];
  const pct = Math.floor(Math.random() * 101);
  await m.reply(`🐂 *MEDIDOR DE CUERNOS*\n\n@${n} está *${pct}%* gorreado/a.`, { mentions:[jid] });
}

export { pluginConfig as config, handler };
