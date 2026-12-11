/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import {
  cacheParticipantLids,
  getCachedJid,
  isLid,
  isLidConverted,
  lidToJid,
} from "../../src/lib/core/lid.js";
import moment from "moment-timezone";
import config from "../../config.js";
import { getDatabase } from "../../src/lib/data/database.js";
import { saluranCtx } from "../../src/lib/core/context.js";
import { createGoodbyeCard } from "../../src/lib/core/welcome-card.js";
import { resolveAnyLidToJid } from "../../src/lib/core/lid.js";
import { getMemberDisplayName, tagText, toMentionJid } from "./group-welcome.js";
import path from "path";
import fs from "fs";
import te from "../../src/lib/core/error.js";
import { getAssetBuffer } from "../../src/lib/core/media.js";
import { avisoEstado } from "../../src/lib/core/aviso-grupo.js";
import { prepareWAMessageMedia, generateWAMessageFromContent } from "@rexxhayanasi/elaina-baileys";
function resolvePlaceholders(
  template,
  username,
  groupName,
  groupDesc,
  memberCount,
  groupOwner,
  prefix,
) {
  const now = moment().tz("America/Argentina/Buenos_Aires");
  const dayNames = {
    Sunday: "Domingo",
    Monday: "Lunes",
    Tuesday: "Martes",
    Wednesday: "Miércoles",
    Thursday: "Jueves",
    Friday: "Viernes",
    Saturday: "Sábado",
  };
  const dayId = dayNames[now.format("dddd")] || now.format("dddd");
  return template
    .replace(/{user}/gi, `@${username}`)
    .replace(/{number}/gi, username)
    .replace(/{group}/gi, groupName || "Grupo")
    .replace(/{desc}/gi, groupDesc || "")
    .replace(/{count}/gi, memberCount?.toString() || "0")
    .replace(/{owner}/gi, groupOwner || "Admin")
    .replace(/{date}/gi, now.format("DD/MM/YYYY"))
    .replace(/{time}/gi, now.format("HH:mm"))
    .replace(/{day}/gi, dayId)
    .replace(/{bot}/gi, config.bot?.name || "miku")
    .replace(/{prefix}/gi, prefix);
}
const pluginConfig = {
  name: "goodbye",
  alias: ["adios", "despedida", "salida"],
  category: "group",
  description: "Configura el mensaje de despedida del grupo",
  usage: ".goodbye <activar/desactivar>",
  example: ".goodbye on",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: true,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};
// eslint-disable-next-line require-await
async function buildGoodbyeMessage(
  participant,
  groupName,
  groupDesc,
  memberCount,
  customMsg = null,
  groupOwner = "",
  prefix = ".",
  displayName = null,
  mentionText = null,
) {
  const farewells = [
    "Hasta pronto",
    "Nos vemos",
    "Cuídate",
    "Sayonara",
    "Adiós",
    "Que te vaya bonito",
  ];
  const quotes = [
    "Que tu camino siempre sea fácil de aquí en adelante.",
    "Gracias por haber formado parte de este grupo.",
    "Ojalá nos volvamos a encontrar en otra ocasión.",
    "La puerta queda abierta si algún día quieres volver.",
    "Cuídate mucho, tomodachi.",
    "Los recuerdos de aquí se quedan con nosotros.",
  ];
  const emojis = ["🌙", "👋", "🥀", "💫", "🤍", "🌌"];
  const farewell = farewells[Math.floor(Math.random() * farewells.length)];
  const quote = quotes[Math.floor(Math.random() * quotes.length)];
  const emoji = emojis[Math.floor(Math.random() * emojis.length)];
  const username = displayName || participant?.split("@")[0] || "User";
  const now = moment().tz("America/Argentina/Buenos_Aires");
  const dayNames = {
    Sunday: "Domingo",
    Monday: "Lunes",
    Tuesday: "Martes",
    Wednesday: "Miércoles",
    Thursday: "Jueves",
    Friday: "Viernes",
    Saturday: "Sábado",
  };
  const dayId = dayNames[now.format("dddd")] || now.format("dddd");
  if (customMsg) {
    return resolvePlaceholders(
      customMsg,
      username,
      groupName,
      groupDesc,
      memberCount,
      groupOwner,
      prefix,
    );
  }
  const desc = groupDesc
    ? `\n📝 *DESCRIPCIÓN*\n> ❝ ${groupDesc.slice(0, 120)}${groupDesc.length > 120 ? "..." : ""} ❞\n`
    : "";
  let msg = `°❀⋆.ೃ࿔*:･°❀⋆.ೃ࿔*:･°❀⋆.ೃ࿔*:･°\n\n`;
  msg += `      🌙 *HASTA PRONTO* 🌙\n\n`;
  msg += `°❀⋆.ೃ࿔*:･°❀⋆.ೃ࿔*:･°❀⋆.ೃ࿔*:･°\n\n`;
  msg += `${emoji} ${farewell}, *${mentionText || tagText(username)}*\n\n`;
  msg += `Gracias por haber estado en *${groupName}*.\n`;
  msg += `Te deseamos lo mejor en tu camino 🌸\n`;
  msg += `▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬\n`;
  msg += `📋 *DATOS DEL GRUPO*\n`;
  msg += `▸ 👥 Miembros restantes: *${memberCount}*\n`;
  msg += `▸ 📅 Fecha: *${now.format("DD/MM/YYYY")}*\n`;
  msg += `▸ 🕒 Hora: *${now.format("HH:mm")}*\n`;
  msg += `▸ 🗓️ Día: *${dayId}*\n`;
  msg += `▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬\n`;
  msg += desc;
  msg += `💌 ${quote}\n\n`;
  msg += `> 🌙 _La puerta queda abierta, tomodachi._ 🤍`;
  return msg;
}
async function sendGoodbyeMessage(sock, groupJid, participant, groupMeta, options = {}) {
  try {
    const db = getDatabase();
    const groupData = db.getGroup(groupJid);
    if (!options.simulate && groupData?.goodbye !== true && groupData?.leave !== true) return false;
    const goodbyeType = Number(db.setting("goodbyeType")) || 1;
    if (groupMeta?.participants) {
      cacheParticipantLids(groupMeta.participants);
    }
    let realParticipant = participant;
    const cachedJid = getCachedJid(participant);
    if (cachedJid && !isLidConverted(cachedJid)) {
      realParticipant = cachedJid;
    } else if (isLid(participant)) {
      const lidFormat = participant;
      const cachedFromLid = getCachedJid(lidFormat);
      if (cachedFromLid && !isLidConverted(cachedFromLid)) {
        realParticipant = cachedFromLid;
      } else {
        realParticipant = lidToJid(participant);
      }
    } else if (isLidConverted(participant)) {
      const lidNumber = participant.replace("@s.whatsapp.net", "");
      const lidFormat = lidNumber + "@lid";
      const cachedFromLid = getCachedJid(lidFormat);
      if (cachedFromLid && !isLidConverted(cachedFromLid)) {
        realParticipant = cachedFromLid;
      }
    }
    const memberCount = groupMeta?.participants?.length || 0;
    const groupName = groupMeta?.subject || "Grupo";
    const userName = await getMemberDisplayName(
      sock,
      realParticipant,
      participant,
      groupMeta,
      groupJid,
    );
    const mentionJid = toMentionJid(participant) || realParticipant;
    const mentionText = mentionJid
      ? `@${String(mentionJid).split("@")[0]}`
      : tagText(userName);
    let ppUrl = "https://github.com/Andresv27728.png";
    try {
      ppUrl = (await sock.profilePictureUrl(realParticipant, "image")) || ppUrl;
    } catch { }
    const text = await buildGoodbyeMessage(
      realParticipant,
      groupMeta?.subject,
      groupMeta?.desc,
      memberCount,
      groupData?.goodbyeMsg,
      groupMeta?.owner?.split("@")[0] || "",
      config.command?.prefix || ".",
      userName,
      mentionText,
    );
    const saluranId = config.saluran?.id || "120363393471527483@newsletter";
    const saluranName = config.saluran?.name || config.bot?.name || "Ai Miku";
    if (goodbyeType === 2) {
      const cardBody = groupData?.goodbyeMsg
        ? resolvePlaceholders(
          groupData.goodbyeMsg,
          userName,
          groupMeta?.subject,
          groupMeta?.desc,
          memberCount,
          groupMeta?.owner?.split("@")[0] || "",
          config.command?.prefix || ".",
        )
        : `Gracias por haber estado en *${groupName}*\nQuedan ${memberCount} miembros`;
      await sock.sendMessage(groupJid, {
        interactiveMessage: {
          body: {
            text: `👋 *Sayonara* *${mentionText}*`,
          },
          footer: { text: config.bot?.name || "Ai Miku" },
          header: { title: "Goodbye", hasMediaAttachment: false },
          carouselMessage: {
            cards: [
              {
                header: {
                  imageMessage: { url: ppUrl },
                },
                body: {
                  text: cardBody,
                },
                footer: { text: config.bot?.name || "Ai Miku" },
                nativeFlowMessage: {
                  buttons: [
                    {
                      name: "quick_reply",
                      buttonParamsJson: JSON.stringify({
                        display_text: "👋 Hasta luego",
                        id: "bye",
                      }),
                    },
                  ],
                },
              },
            ],
            messageVersion: 1,
            carouselCardType: 1,
          },
          contextInfo: {
            ...saluranCtx(),
            mentionedJid: [mentionJid],
          },
        },
      });
    } else if (goodbyeType === 3) {
      const textOnly = groupData?.goodbyeMsg
        ? resolvePlaceholders(
          groupData.goodbyeMsg,
          userName,
          groupMeta?.subject,
          groupMeta?.desc,
          memberCount,
          groupMeta?.owner?.split("@")[0] || "",
          config.command?.prefix || ".",
        )
        : `*Sayonara* ${mentionText} 👋`;
      await sock.sendMessage(groupJid, {
        text: textOnly,
        contextInfo: {
          ...saluranCtx(),
          mentionedJid: [mentionJid]
        },
      });
    } else if (goodbyeType === 4) {
      await sock.sendText(groupJid, text, null, {
        mentions: [mentionJid],
        contextInfo: {
          ...saluranCtx(),
          mentionedJid: [mentionJid],
        },
      });
    } else if (goodbyeType === 5) {
      await sock.sendPreview(
        groupJid,
        {
          caption: "https://goodbye.guys " + text,
          url: "https://goodbye.guys",
          title: `Despedida de ${groupName}`,
          description: `👋 Sayonara ${mentionText}!`,
          image: ppUrl,
          previewType: 1,
        },
        {
          contextInfo: {
            mentionedJid: [mentionJid],
          }
        }
      );
    } else if (goodbyeType === 6) {
      await sock.sendMessage(groupJid, {
        image: getAssetBuffer("goodbye"),
        caption: text,
        contextInfo: {
          mentionedJid: [mentionJid],
        }
      });
    } else if (goodbyeType === 7) {
      const qFake = {
        key: {
          fromMe: false,
          participant: realParticipant,
          remoteJid: realParticipant
        },
        message: {
          conversation: `¡Hasta luego a todos! 👋`
        }
      };

      const media = await prepareWAMessageMedia({
        image: { url: ppUrl }
      }, { upload: sock.waUploadToServer });

      const msg = generateWAMessageFromContent(groupJid, {
        viewOnceMessage: {
          message: {
            messageContextInfo: {},
            interactiveMessage: {
              header: {
                title: "",
                subtitle: "",
                hasMediaAttachment: true,
                imageMessage: media.imageMessage
              },
              body: {
                text: text
              },
              footer: {
                text: config.bot?.name || "Ai Miku"
              },
              contextInfo: {
                mentionedJid: [mentionJid],
                isForwarded: true,
                forwardingScore: 9
              },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: "quick_reply",
                    buttonParamsJson: JSON.stringify({
                      display_text: "👋 Hasta luego",
                      id: "bye"
                    })
                  }
                ]
              }
            }
          }
        }
      }, { quoted: qFake, userJid: sock.user.jid });

      await sock.relayMessage(groupJid, msg.message, {
        messageId: msg.key.id,
      });
    } else {
      let canvasBuffer = null;
      try {
        canvasBuffer = await createGoodbyeCard(
          userName,
          ppUrl,
          groupName,
          memberCount.toLocaleString(),
        );
      } catch (e) {
        console.error("Goodbye Canvas Error:", e.message);
      }
      await sock.sendMessage(groupJid, {
        image: canvasBuffer || getAssetBuffer("goodbye"),
        caption: text,
        mentions: [mentionJid],
        contextInfo: {
          ...saluranCtx(),
          mentionedJid: [mentionJid]
        },
      });
    }
    return true;
  } catch (error) {
    console.error("Goodbye Error:", error);
    return false;
  }
}
async function handler(m, { sock }) {
  const db = getDatabase();
  const args = m.args || [];
  const sub = args[0]?.toLowerCase();
  const sub2 = args[1]?.toLowerCase();
  const groupData = db.getGroup(m.chat) || {};
  const currentStatus = groupData.goodbye === true;
  if (sub === "on" || sub === "activar" && sub2 === "all") {
    if (!m.isOwner) {
      return m.reply(`❌ ¡Solo el dueño puede usar esta función!`);
    }
    m.react("🕕");
    try {
      const groups = await sock.groupFetchAllParticipating();
      const groupIds = Object.keys(groups);
      let count = 0;
      for (const groupId of groupIds) {
        db.setGroup(groupId, { goodbye: true, leave: true });
        count++;
      }
      m.react("✅");
      const aviso = avisoEstado(m, {
        comando: "goodbye all",
        activo: true,
        grupo: `todos los grupos (${count})`,
        detalle: "La despedida quedó activada en todos tus grupos.",
      });
      return m.reply(aviso.texto, { mentions: aviso.mentions });
    } catch (err) {
      m.react("☢");
      return m.reply(te(m.prefix, m.command, m.pushName));
    }
  }
  if (sub === "off" || sub === "desactivar" && sub2 === "all") {
    if (!m.isOwner) {
      return m.reply(`❌ ¡Solo el dueño puede usar esta función!`);
    }
    m.react("🕕");
    try {
      const groups = await sock.groupFetchAllParticipating();
      const groupIds = Object.keys(groups);
      let count = 0;
      for (const groupId of groupIds) {
        db.setGroup(groupId, { goodbye: false, leave: false });
        count++;
      }
      m.react("✅");
      const aviso = avisoEstado(m, {
        comando: "goodbye off all",
        activo: false,
        grupo: `todos los grupos (${count})`,
        detalle: "La despedida quedó desactivada en todos tus grupos.",
      });
      return m.reply(aviso.texto, { mentions: aviso.mentions });
    } catch (err) {
      m.react("☢");
      return m.reply(te(m.prefix, m.command, m.pushName));
    }
  }
  const nombreGrupo = m.groupMetadata?.subject || m.chat;
  if (sub === "on" || sub === "activar") {
    if (currentStatus) {
      const aviso = avisoEstado(m, {
        comando: "goodbye",
        activo: true,
        grupo: nombreGrupo,
        detalle: "La despedida ya estaba activada en este grupo.",
      });
      return m.reply(aviso.texto, { mentions: aviso.mentions });
    }
    db.setGroup(m.chat, { goodbye: true, leave: true });
    const aviso = avisoEstado(m, {
      comando: "goodbye",
      activo: true,
      grupo: nombreGrupo,
      detalle: "Quien salga del grupo recibirá un mensaje.",
    });
    return m.reply(aviso.texto, { mentions: aviso.mentions });
  }
  if (sub === "off" || sub === "desactivar") {
    if (!currentStatus) {
      const aviso = avisoEstado(m, {
        comando: "goodbye",
        activo: false,
        grupo: nombreGrupo,
        detalle: "La despedida ya estaba desactivada en este grupo.",
      });
      return m.reply(aviso.texto, { mentions: aviso.mentions });
    }
    db.setGroup(m.chat, { goodbye: false, leave: false });
    const aviso = avisoEstado(m, {
      comando: "goodbye",
      activo: false,
      grupo: nombreGrupo,
      detalle: "Quien salga del grupo ya no recibirá mensaje.",
    });
    return m.reply(aviso.texto, { mentions: aviso.mentions });
  }
  m.reply(
    `👋 *AJUSTES DE DESPEDIDA*\n\n` +
    `> Estado: *${currentStatus ? "✅ ON" : "❌ OFF"}*\n\n` +
    `\`\`\`━━━ OPCIONES ━━━\`\`\`\n` +
    `> \`${m.prefix}goodbye on\` → Activar\n` +
    `> \`${m.prefix}goodbye off\` → Desactivar\n` +
    `> \`${m.prefix}goodbye on all\` → Global ON (owner)\n` +
    `> \`${m.prefix}goodbye off all\` → Global OFF (owner)\n` +
    `> \`${m.prefix}setgoodbye\` → Mensaje personalizado\n` +
    `> \`${m.prefix}resetgoodbye\` → Restablecer valores predeterminados`,
  );
}
export { pluginConfig as config, handler, sendGoodbyeMessage };
