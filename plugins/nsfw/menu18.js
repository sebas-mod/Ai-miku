import moment from "moment-timezone";

const pluginConfig = {
  name: "menu18",
  alias: ["menu+18", "menunsfw", "menuhorny"],
  category: "nsfw",
  description: "Muestra el menú +18 (NSFW)",
  usage: ".menu18",
  example: ".menu18",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function nowWita() {
  return moment.tz("Asia/Makassar");
}

function isWithinSchedule(horario) {
  if (!horario?.inicio || !horario?.fin) return true;
  const now = nowWita();
  const current = now.clone();
  const start = moment.tz(horario.inicio, "HH:mm", "Asia/Makassar");
  const end = moment.tz(horario.fin, "HH:mm", "Asia/Makassar");
  current.year(start.year()).month(start.month()).date(start.date());
  if (start.isAfter(end)) {
    const endNext = end.clone().add(1, "day");
    const nowAdj = current.isBefore(start) ? current.clone().add(1, "day") : current;
    return nowAdj.isBetween(start, endNext) || nowAdj.isSame(start) || nowAdj.isSame(endNext);
  }
  return current.isBetween(start, end) || current.isSame(start) || current.isSame(end);
}

async function handler(m, { sock, db, config }) {
  if (!m.isGroup) return m.reply("❌ Este comando solo funciona en grupos.");
  const group = (await db.getGroup(m.chat)) || {};
  if (!group.nsfw && !group.modohorny) {
    return m.reply("🔞 El modo NSFW/+18 está desactivado en este grupo.\nUn admin puede activarlo con: *.activar nsfw*");
  }

  if (!isWithinSchedule(group.horarioNsfw)) {
    const { inicio, fin } = group.horarioNsfw;
    return m.reply(`⚠️ Este comando solo funciona en el horario habilitado en este grupo: ${inicio} a ${fin}`);
  }

  const prefix = config.command?.prefix || ".";
  const botName = config.bot?.name || "Ai Miku";
  const text = [
    `╭━━━『 *MENU ÷18 😈* 』━━━⬣`,
    `┃ Bot: ${botName}`,
    `┃`,
    `┃ *Videos*`,
    `┃ ▸ ${prefix}pornovid  ${prefix}pornovid2`,
    `┃ ▸ ${prefix}pornovidlesbi  ${prefix}pornovidgay`,
    `┃ ▸ ${prefix}pornovidbisexual  ${prefix}pornovidrandom`,
    `┃`,
    `┃ *Imágenes*`,
    `┃ ▸ ${prefix}tetas  ${prefix}booty  ${prefix}ecchi`,
    `┃ ▸ ${prefix}furro  ${prefix}trapito  ${prefix}pornolesbiana`,
    `┃ ▸ ${prefix}bragas  ${prefix}pene  ${prefix}porno`,
    `┃ ▸ ${prefix}pornoaleatorio  ${prefix}pechos`,
    `┃ ▸ ${prefix}yaoi  ${prefix}yaoi2  ${prefix}yuri  ${prefix}yuri2`,
    `┃ ▸ ${prefix}hentai  ${prefix}pornopack  ${prefix}packchica  ${prefix}packchico`,
    `┃`,
    `┃ Activa/desactiva: ${prefix}activar nsfw / ${prefix}desactivar nsfw`,
    `╰━━━━━━━━━━━━━━━━⬣`,
  ].join("\n");

  const saluranId = config.saluran?.id || "120363348355703366@newsletter";
  const saluranName = config.saluran?.name || botName;
  await sock.sendMessage(m.chat, {
    text,
    contextInfo: {
      forwardingScore: 999,
      isForwarded: true,
      forwardedNewsletterMessageInfo: {
        newsletterJid: saluranId,
        newsletterName: saluranName,
        serverMessageId: 127,
      },
    },
  }, { quoted: m });
}

export default { config: pluginConfig, handler };
