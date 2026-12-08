/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import config from "../../config.js";
import * as timeHelper from "../../src/lib/core/time.js";
import { CronJob } from "cron";
import { getDatabase } from "../../src/lib/data/database.js";
import { fetchGroupsSafe } from "../../src/lib/features/jpm-helper.js";

function generateGiveawayId() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let id = "GA-";
  for (let i = 0; i < 6; i++)
    id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

function parseTime(str) {
  if (!str) return null;
  const match = str.match(/^(\d+)(s|m|h|d)$/i);
  if (!match) return null;
  const num = parseInt(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return num * (multipliers[unit] || 0);
}

function formatDuration(ms) {
  if (ms < 60000) return `${Math.floor(ms / 1000)} segundos`;
  if (ms < 3600000) return `${Math.floor(ms / 60000)} minutos`;
  if (ms < 86400000) return `${Math.floor(ms / 3600000)} horas`;
  return `${Math.floor(ms / 86400000)} días`;
}

function getCtx() {
  const saluranId = config.saluran?.id || "";
  const saluranName = config.saluran?.name || config.bot?.name || "";
  const ctx = { forwardingScore: 1, isForwarded: true };
  if (saluranId && saluranId !== "-@newsletter") {
    ctx.forwardedNewsletterMessageInfo = {
      newsletterJid: saluranId,
      newsletterName: saluranName,
      serverMessageId: Math.floor(Math.random() * 1000) + 1,
    };
  }
  return ctx;
}

if (!global.giveawaySessions) global.giveawaySessions = new Map();
const createSessions = global.giveawaySessions;

function hasActiveSession(senderJid) {
  return createSessions.has(senderJid);
}

async function handleSession(m, sock) {
  const session = createSessions.get(m.sender);
  if (!session) return false;

  const text = (m.body || m.text || "").trim();
  if (!text) return false;

  if (session.step === "q1") {
    const parts = text.split("|").map((s) => s.trim());
    if (parts.length < 3) return true;

    const [title, durationStr, winnersStr] = parts;
    const duration = parseTime(durationStr);
    if (!duration) return true;

    const winners = parseInt(winnersStr);
    if (isNaN(winners) || winners < 1) return true;

    session.title = title;
    session.duration = duration;
    session.winners = winners;
    session.step = "q2";

    await m.reply(
      `✅ ¡Datos guardados!\n┃ 🎁 ${title}\n┃ ⏱️ ${formatDuration(duration)}\n┃ 👥 ${winners} ganadores\n\n_Obteniendo la lista de grupos..._`,
    );

    const currentGroup = session.chatId;
    try {
      const rawGroups = await fetchGroupsSafe(sock);
      const groups = Array.isArray(rawGroups)
        ? rawGroups
        : Object.values(rawGroups);
      const otherGroups = groups.filter((g) => g.id !== currentGroup);

      const buttons = [
        {
          name: "quick_reply",
          buttonParamsJson: JSON.stringify({
            display_text: "📍 En este grupo",
            id: `.giveaway selectgroup ${currentGroup}`,
          }),
        },
      ];

      if (otherGroups.length > 0) {
        const sections = [
          {
            title: "Elige grupo",
            rows: otherGroups.slice(0, 10).map((g) => ({
              title: g.subject || g.id,
              id: `.giveaway selectgroup ${g.id}`,
            })),
          },
        ];
        buttons.push({
          name: "single_select",
          buttonParamsJson: JSON.stringify({
            title: "Elegir otro grupo",
            sections,
          }),
        });
      }

      await sock.sendButton(
        m.chat,
        null,
        "🎁 *CREADOR DE SORTEOS*\n\nPregunta 2/3:\n¿Quieres hacer el sorteo en este grupo o en otro?",
        m,
        { buttons, footer: "Elige el grupo del sorteo" },
      );
    } catch (e) {
      session.groupId = currentGroup;
      session.step = "q3";
      await m.reply("⚠️ No se pudo obtener la lista de grupos. Se usará este grupo.");
      await askPrizeDetails(m, sock, session);
    }
    return true;
  }

  if (session.step === "q3") {
    const parts = text.split("|").map((s) => s.trim());
    if (parts.length < 2) return true;

    const [prizeName, ...detailParts] = parts;
    session.prizeName = prizeName;
    session.prizeDetails = detailParts.join(" | ");

    await m.reply("✅ ¡Premio guardado! Creando el sorteo...");

    await createGiveaway(session, sock, m);
    createSessions.delete(m.sender);
    return true;
  }

  return false;
}

async function askPrizeDetails(m, sock, session) {
  try {
    const adminJid = session.adminJid;
    await sock.sendMessage(
      adminJid,
      {
        text:
          "🎁 *SORTEO DEL CREADOR*\n\n" +
          "Pregunta 3/3:\nIndica el premio con este formato:\n" +
          "nombre del premio | detalles del premio\n\n" +
          "Ejemplo: Cuenta Premium | Email: xxx@gmail.com | Contraseña: xxx",
        contextInfo: getCtx(),
      },
      { quoted: m },
    );
  } catch (e) {
    await m.reply("⚠️ No se pudo enviar el mensaje privado. Habla primero con el bot y vuelve a intentarlo.");
    createSessions.delete(session.adminJid);
  }
}

async function createGiveaway(session, sock, m) {
  const db = getDatabase();
  const giveaways = db.setting("giveaways") || {};
  const giveawayId = generateGiveawayId();

  const giveaway = {
    giveawayId,
    chatId: session.groupId,
    title: session.title,
    duration: session.duration,
    endTime: Date.now() + session.duration,
    winners: session.winners,
    prizeName: session.prizeName,
    prizeDetails: session.prizeDetails,
    participants: [],
    winnerList: [],
    ended: false,
    giveawayMsgId: null,
    createdBy: session.adminJid,
    createdAt: Date.now(),
  };

  giveaways[giveawayId] = giveaway;
  db.setting("giveaways", giveaways);

  const endTimeFormatted = timeHelper.fromTimestamp(
    giveaway.endTime,
    "DD/MM/YYYY HH:mm",
  );
  const remaining = formatDuration(giveaway.duration);

  const giveawayText =
    "🎉 *G I V E A W A Y*\n\n" +
    `╭┈┈⬡「 📋 *INFO* 」\n` +
    `┃ 🎁 TÍTULO: *${giveaway.title}*\n` +
    `┃ 🏆 PREMIO: *${giveaway.prizeName}*\n` +
    `┃ 👥 GANADORES: ${giveaway.winners}\n` +
    `┃ ⏰ FINALIZA: ${endTimeFormatted}\n` +
    `┃ ⏱️ DURACIÓN: ${remaining}\n` +
    `┃ 🆔 ID: \`${giveawayId}\`\n` +
    `╰┈┈⬡\n\n` +
    `> ¡Pulsa el botón *Join* para participar!`;

  const joinButton = [
    {
      name: "quick_reply",
      buttonParamsJson: JSON.stringify({
        display_text: "🎉 Join",
        id: `.giveaway join ${giveawayId}`,
      }),
    },
  ];

  try {
    const sentMsg = await sock.sendButton(
      giveaway.chatId,
      null,
      giveawayText,
      null,
      {
        buttons: joinButton,
        footer: "Pulsa Join para participar",
        contextInfo: getCtx(),
      },
    );

    giveaway.giveawayMsgId = sentMsg?.key?.id || null;
    giveaways[giveawayId] = giveaway;
    db.setting("giveaways", giveaways);
  } catch (e) {
    giveaway.giveawayMsgId = null;
    giveaways[giveawayId] = giveaway;
    db.setting("giveaways", giveaways);
  }

  await sock.sendMessage(
    session.adminJid,
    {
      text: "✅ ¡Sorteo creado! Mira el mensaje del sorteo en el grupo elegido.",
      contextInfo: getCtx(),
    },
    { quoted: m },
  );
}

async function endGiveaway(giveawayId, sock, db) {
  const giveaways = db.setting("giveaways") || {};
  const giveaway = giveaways[giveawayId];
  if (!giveaway || giveaway.ended) return;

  giveaway.ended = true;

  if (giveaway.participants.length === 0) {
    giveaway.winnerList = [];
    db.setting("giveaways", giveaways);

    await sock.sendMessage(giveaway.chatId, {
      text:
        `😔 *SORTEO FINALIZADO*\n\n` +
        `El sorteo *${giveaway.title}* terminó sin participantes.\n\n` +
        `╭┈┈⬡「 📋 *INFO* 」\n` +
        `┃ 🆔 ID: \`${giveawayId}\`\n` +
        `┃ 👥 PARTICIPANTES: 0\n` +
        `╰┈┈⬡`,
      contextInfo: getCtx(),
    });
    return;
  }

  const winnerCount = Math.min(giveaway.winners, giveaway.participants.length);
  const shuffled = [...giveaway.participants].sort(() => Math.random() - 0.5);
  giveaway.winnerList = shuffled.slice(0, winnerCount);
  db.setting("giveaways", giveaways);

  const winnerText = giveaway.winnerList
    .map((w, i) => `${i + 1}. @${w.split("@")[0]}`)
    .join("\n");

  const firstWinner = giveaway.winnerList[0];
  const fakeQuoted = {
    key: {
      id: `${Date.now()}@bot`,
      remoteJid: giveaway.chatId,
      participant: firstWinner,
      fromMe: false,
    },
    message: {
      conversation: "Yeyy, ¡gané!",
    },
  };

  await sock.sendMessage(
    giveaway.chatId,
    {
      text:
        `🎊 *¡SORTEO FINALIZADO!*\n\n` +
        `╭┈┈⬡「 🏆 *GANADORES* 」\n` +
        `${winnerText}\n` +
        `╰┈┈⬡\n\n` +
        `╭┈┈⬡「 📋 *INFO* 」\n` +
        `┃ 🎁 TÍTULO: *${giveaway.title}*\n` +
        `┃ 🏆 PREMIO: *${giveaway.prizeName}*\n` +
        `┃ 🆔 ID: \`${giveawayId}\`\n` +
        `┃ 👥 PARTICIPANTES: ${giveaway.participants.length}\n` +
        `╰┈┈⬡\n\n` +
        `> ¡El premio se envía al chat privado del ganador!`,
      contextInfo: { ...getCtx(), mentionedJid: giveaway.winnerList },
    },
    { quoted: fakeQuoted },
  );

  for (const winnerJid of giveaway.winnerList) {
    try {
      const winnerFakeQuoted = {
        key: {
          id: `${Date.now()}@bot`,
          remoteJid: giveaway.chatId,
          participant: winnerJid,
          fromMe: false,
        },
        message: {
          conversation: "Yeyy, ¡gané!",
        },
      };
      const ctx = getCtx();
      ctx.mentionedJid = [winnerJid];
      await sock.sendMessage(
        winnerJid,
        {
          text:
            `🎉 *¡FELICIDADES!*\n\n` +
            `> ¡Has ganado el sorteo!\n\n` +
            `╭┈┈⬡「 📋 *DETALLE* 」\n` +
            `┃ 🎁 TÍTULO: \`${giveaway.title}\`\n` +
            `┃ 🏆 PREMIO: *${giveaway.prizeName}*\n` +
            `┃ 🆔 ID: \`${giveawayId}\`\n` +
            `╰┈┈⬡\n\n` +
            `╭┈┈⬡「 🎁 *DETALLE DEL PREMIO* 」\n` +
            `${giveaway.prizeDetails || "Habla con un administrador para más detalles"}\n` +
            `╰┈┈⬡\n\n` +
            `> _Este mensaje es información oficial del bot._`,
          contextInfo: ctx,
        },
        { quoted: winnerFakeQuoted },
      );
    } catch (e) {}
  }
}

function startGiveawayChecker(sock, db) {
  new CronJob(
    "* * * * *",
    async () => {
      try {
        const { getDatabase } = await import("../../src/lib/data/database.js");
        const currentDb = getDatabase();
        const { getSocket } = await import("../../src/connection.js");
        const currentSock = getSocket();
        if (!currentSock) return;

        const giveaways = currentDb.setting("giveaways") || {};
        const now = Date.now();
        for (const [id, ga] of Object.entries(giveaways)) {
          if (!ga.ended && ga.endTime && now >= ga.endTime) {
            await endGiveaway(id, currentSock, currentDb);
          }
        }
      } catch (e) {}
    },
    null,
    true,
    "America/Argentina/Buenos_Aires",
  );
}

const createCmds = ["giveawaycreate", "gacreate", "buatgiveaway"];
const listCmds = ["giveawaylist", "galist", "listgiveaway"];
const deleteCmds = ["giveawaydelete", "gadelete", "hapusgiveaway"];
const rerollCmds = ["giveawayreroll", "gareroll", "ulangigiveaway"];

const plugin = {
  name: ["giveaway", ...createCmds, ...listCmds, ...deleteCmds, ...rerollCmds],
  alias: "ga",
  category: "group",
  description: "Sistema de sorteos con botones interactivos",
  admin: false,
};

async function handler(m, { sock }) {
  const db = getDatabase();
  const cmd = m.command?.toLowerCase() || "";
  const prefix = m.prefix || ".";
  const args = m.args || [];

  if (createCmds.includes(cmd)) {
    if (!m.isAdmin && !m.isOwner)
      return m.reply("⚠️ ¡Solo los administradores pueden crear sorteos!");
    if (!m.isGroup) return m.reply("⚠️ ¡Úsalo en un grupo!");
    if (createSessions.has(m.sender))
      return m.reply("⚠️ ¡Todavía tienes una sesión de creación abierta!");

    createSessions.set(m.sender, {
      step: "q1",
      chatId: m.chat,
      adminJid: m.sender,
      title: null,
      duration: null,
      winners: null,
      groupId: null,
      prizeName: null,
      prizeDetails: null,
    });

    await m.reply(
      "🎁 *CREADOR DE SORTEOS*\n\n" +
        "Pregunta 1/3:\nIndica los datos del sorteo con este formato:\n" +
        "nombre | duración | número de ganadores\n\n" +
        "Ejemplo: Cuenta Premium | 5m | 1\n" +
        "Duración: 30s, 5m, 1h, 1d\n\n" +
        "> Si el formato está mal, el bot no responde",
    );
    return;
  }

  if (cmd === "giveaway" && args[0]?.toLowerCase() === "selectgroup") {
    const session = createSessions.get(m.sender);
    if (!session || session.step !== "q2") return;

    const groupId = args[1];
    if (!groupId) return;

    session.groupId = groupId;
    session.step = "q3";

    await m.reply(
      "✅ ¡Grupo elegido! Mira tu chat privado para las siguientes preguntas.",
    );
    await askPrizeDetails(m, sock, session);
    return;
  }

  if (cmd === "giveaway" && args[0]?.toLowerCase() === "join") {
    const giveawayId = args[1];
    if (!giveawayId) return;

    const giveaways = db.setting("giveaways") || {};
    const giveaway = giveaways[giveawayId];
    if (!giveaway) return m.reply("⚠️ ¡Sorteo no encontrado!");
    if (giveaway.ended) return m.reply("⚠️ ¡El sorteo ya ha terminado!");
    if (giveaway.participants.includes(m.sender))
      return m.reply("⚠️ ¡Ya estás participando!");

    giveaway.participants.push(m.sender);
    db.setting("giveaways", giveaways);

    await m.react("✅");
    await m.reply(
      `✅ ¡@${m.sender.split("@")[0]} se ha apuntado al sorteo! (${giveaway.participants.length} participantes)`,
    );
    return;
  }

  if (listCmds.includes(cmd)) {
    if (!m.isAdmin && !m.isOwner) return m.reply("⚠️ ¡Solo administradores!");
    const giveaways = db.setting("giveaways") || {};
    const entries = Object.values(giveaways);
    if (entries.length === 0) return m.reply("📋 No hay ningún sorteo.");

    const active = entries.filter((g) => !g.ended);
    const ended = entries.filter((g) => g.ended);

    let text = "📋 *LISTA DE SORTEOS*\n\n";
    if (active.length > 0) {
      text += "🟢 *Activos:*\n";
      for (const g of active) {
        const endFmt = timeHelper.fromTimestamp(g.endTime, "DD/MM/YYYY HH:mm");
        text += `┃ 🆔 \`${g.giveawayId}\` — ${g.title} (${g.participants.length} participantes, acaba ${endFmt})\n`;
      }
      text += "\n";
    }
    if (ended.length > 0) {
      text += "🔴 *Finalizados:*\n";
      for (const g of ended.slice(-5)) {
        text += `┃ 🆔 \`${g.giveawayId}\` — ${g.title} (${g.winnerList?.length || 0} ganadores)\n`;
      }
    }

    await m.reply(text);
    return;
  }

  if (deleteCmds.includes(cmd)) {
    if (!m.isAdmin && !m.isOwner) return m.reply("⚠️ ¡Solo administradores!");
    const giveawayId = args[0];
    if (!giveawayId) return m.reply(`⚠️ Formato: ${prefix}${cmd} GA-XXXXXX`);

    const giveaways = db.setting("giveaways") || {};
    if (!giveaways[giveawayId]) return m.reply("⚠️ ¡Sorteo no encontrado!");

    delete giveaways[giveawayId];
    db.setting("giveaways", giveaways);
    await m.reply(`✅ ¡El sorteo \`${giveawayId}\` se ha eliminado!`);
    return;
  }

  if (rerollCmds.includes(cmd)) {
    if (!m.isAdmin && !m.isOwner) return m.reply("⚠️ ¡Solo administradores!");
    const giveawayId = args[0];
    if (!giveawayId) return m.reply(`⚠️ Formato: ${prefix}${cmd} GA-XXXXXX`);

    const giveaways = db.setting("giveaways") || {};
    const giveaway = giveaways[giveawayId];
    if (!giveaway) return m.reply("⚠️ ¡Sorteo no encontrado!");
    if (!giveaway.ended) return m.reply("⚠️ ¡El sorteo todavía no ha terminado!");
    if (giveaway.participants.length === 0)
      return m.reply("⚠️ ¡No hay participantes!");

    const winnerCount = Math.min(
      giveaway.winners,
      giveaway.participants.length,
    );
    const shuffled = [...giveaway.participants].sort(() => Math.random() - 0.5);
    giveaway.winnerList = shuffled.slice(0, winnerCount);
    db.setting("giveaways", giveaways);

    const winnerText = giveaway.winnerList
      .map((w, i) => `${i + 1}. @${w.split("@")[0]}`)
      .join("\n");

    await sock.sendMessage(giveaway.chatId, {
      text:
        `🔄 *¡SORTEO REPETIDO!*\n\n` +
        `╭┈┈⬡「 🏆 *NUEVOS GANADORES* 」\n` +
        `${winnerText}\n` +
        `╰┈┈⬡\n\n` +
        `╭┈┈⬡「 📋 *INFO* 」\n` +
        `┃ 🎁 TÍTULO: *${giveaway.title}*\n` +
        `┃ 🏆 PREMIO: *${giveaway.prizeName}*\n` +
        `┃ 🆔 ID: \`${giveawayId}\`\n` +
        `╰┈┈⬡`,
      contextInfo: { ...getCtx(), mentionedJid: giveaway.winnerList },
    });

    for (const winnerJid of giveaway.winnerList) {
      try {
        const ctx = getCtx();
        ctx.mentionedJid = [winnerJid];
        await sock.sendMessage(winnerJid, {
          text:
            `🎉 *¡FELICIDADES!*\n\n` +
            `> ¡Has ganado el sorteo (repetición)!\n\n` +
            `╭┈┈⬡「 📋 *DETALLES* 」\n` +
            `┃ 🎁 TÍTULO: \`${giveaway.title}\`\n` +
            `┃ 🏆 PREMIO: *${giveaway.prizeName}*\n` +
            `┃ 🆔 ID: \`${giveawayId}\`\n` +
            `╰┈┈⬡\n\n` +
            `╭┈┈⬡「 🎁 *DETALLES DEL PREMIO* 」\n` +
            `${giveaway.prizeDetails || "Habla con un administrador para más detalles"}\n` +
            `╰┈┈⬡\n\n` +
            `> _Este mensaje es información oficial del bot._`,
          contextInfo: ctx,
        });
      } catch (e) {}
    }
    return;
  }

  if (cmd === "giveaway") {
    await m.reply(
      "🎁 *MENÚ DE SORTEOS*\n\n" +
        `┃ ${prefix}giveawaycreate — Crear un sorteo\n` +
        `┃ ${prefix}giveawaylist — Ver la lista\n` +
        `┃ ${prefix}giveawaydelete — Eliminar un sorteo\n` +
        `┃ ${prefix}giveawayreroll — Repetir el sorteo de ganadores\n\n` +
        `> Alias: ga, gacreate, galist, gadelete, gareroll`,
    );
    return;
  }
}

export {
  plugin as config,
  handler,
  startGiveawayChecker,
  hasActiveSession,
  handleSession,
};
