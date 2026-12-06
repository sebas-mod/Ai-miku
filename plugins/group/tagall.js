/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import {
  getMentionJid,
  participantNumbers,
  resolveFromSock,
  isLid,
} from "../../src/lib/core/lid.js";
import te from "../../src/lib/core/error.js";
const pluginConfig = {
  name: "tagall",
  alias: ["all", "everyone", "etiquetar"],
  category: "group",
  description: "Menciona a todos los miembros del grupo",
  usage: ".tagall <mensaje>",
  example: ".tagall ¡Hola a todos!",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  cooldown: 30,
  energi: 0,
  isEnabled: true,
  isAdmin: true,
  isBotAdmin: false,
};

async function handler(m, { sock }) {
  const text = m.text || "Tag All Members";

  try {
    const groupMeta = m.groupMetadata;
    const participants = groupMeta.participants || [];

    if (participants.length === 0) {
      await m.reply(`❌ *FALLIDO*\n\n> No hay miembros en este grupo.`);
      return;
    }

    const senderNum = String(m.sender || "").split("@")[0].split(":")[0];

    const targetParticipants = participants.filter(
      (participant) => !participantNumbers(participant).has(senderNum),
    );

    if (targetParticipants.length === 0) {
      await m.reply(`❌ *FALLIDO*\n\n> No hay otros miembros para etiquetar.`);
      return;
    }

    // Resolver cada miembro; si aún es LID intentar obtener el número real vía socket.
    const mentions = [];
    for (const participant of targetParticipants) {
      let jid = getMentionJid(participant);
      if (isLid(jid)) {
        const pn = await resolveFromSock(jid, sock);
        if (pn && !isLid(pn)) jid = pn;
      }
      if (jid && !mentions.includes(jid)) mentions.push(jid);
    }

    // El texto @número DEBE ser exactamente igual al user-part en mentions
    const memberList = mentions
      .map((jid) => `@${jid.split("@")[0]}`)
      .join("\n")
      .trim();

    await m.reply(
      `*Mensaje:* ${text}\n\n` +
        `\`\`\`━━━ ${mentions.length} MIEMBROS EN TOTAL ━━━\`\`\`\n` +
        memberList,
      { mentions: mentions },
    );
  } catch (error) {
    m.reply(te(m.prefix, m.command, m.pushName));
  }
}

export { pluginConfig as config, handler };
