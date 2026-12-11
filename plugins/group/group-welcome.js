/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import moment from "moment-timezone";
import config from "../../config.js";
import { getDatabase } from "../../src/lib/data/database.js";
import { createWideDiscordCard } from "../../src/lib/core/welcome-card.js";
import {
  resolveAnyLidToJid,
  resolveFromSock,
  isLidConverted,
  normalizeToPhoneNumber,
} from "../../src/lib/core/lid.js";
import path from "path";
import fs from "fs";
import axios from "axios";
import te from "../../src/lib/core/error.js";
import { saluranCtx } from "../../src/lib/core/context.js";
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
  name: "welcome",
  alias: ["llamadawa", "bienvenida"],
  category: "group",
  description: "Configura el mensaje de bienvenida del grupo",
  usage: ".welcome <activar/desactivar>",
  example: ".welcome on",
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
async function buildWelcomeMessage(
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
  const greetings = [
    "¡Hola!",
    "¡Bienvenido/a!",
    "¡Qué bueno verte!",
    "¡Llegaste!",
    "¡Hola, hola!",
    "¡Qué alegría tenerte aquí!",
  ];
  const quotes = [
    "Un grupo es más divertido cuando todos participan.",
    "Siéntete como en casa, aquí todos somos amigos.",
    "No seas tímido/a: saluda y ya 😄",
    "Cada nuevo miembro hace el grupo más especial.",
    "Pasa, ponte cómodo/a y únete a la conversación.",
    "Tu primera palabra puede ser un simple ¡hola!",
  ];
  const emojis = ["🌸", "✨", "🎐", "💫", "🌱", "💖"];
  const greeting = greetings[Math.floor(Math.random() * greetings.length)];
  const quote = quotes[Math.floor(Math.random() * quotes.length)];
  const emoji = emojis[Math.floor(Math.random() * emojis.length)];
  const username = displayName || participant?.split("@")[0] || "User";
  const userTag = mentionText || tagText(username);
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
  msg += `      ${emoji} *BIENVENIDO / A* ${emoji}\n\n`;
  msg += `°❀⋆.ೃ࿔*:･°❀⋆.ೃ࿔*:･°❀⋆.ೃ࿔*:･°\n\n`;
  msg += `👋 ${greeting} *${userTag}*\n\n`;
  msg += `Te damos la bienvenida a *${groupName}*.\n`;
  msg += `Ya eres parte de la familia 🌱\n`;
  msg += `▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬\n`;
  msg += `📋 *DATOS DEL GRUPO*\n`;
  msg += `▸ 👥 Miembros: *${memberCount}*\n`;
  msg += `▸ 📅 Fecha: *${now.format("DD/MM/YYYY")}*\n`;
  msg += `▸ 🕒 Hora: *${now.format("HH:mm")}*\n`;
  msg += `▸ 🗓️ Día: *${dayId}*\n`;
  msg += `▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬\n`;
  msg += desc;
  msg += `✿ ${quote}\n\n`;
  msg += `> 🌸 _¡Yoroshiku ne~ disfruta tu estadía!_ 🤍`;

  return msg;
}
const BANNER_URL = "https://api-yosoyyo-api-ofc.onrender.com/api/image/welcome-banner";
const BANNER_API_KEY = process.env.YOSOYO_API_KEY || "sebasapi2024";
const BANNER_BGS = [
  "https://files.evogb.win/UzvONJ.jpg",
  "https://iili.io/oIJTI5v.jpg",
];
const BANNER_DEFAULT_PP = "https://github.com/Andresv27728.png";

function looksLikeRawId(value) {
  return /^\d{10,}$/.test(String(value || ""));
}

function cleanName(name) {
  const value = String(name || "").trim();
  if (!value) return null;
  if (looksLikeRawId(value)) return null;
  if (/^\+?\d[\d\s-]{6,}$/.test(value)) return null;
  return value;
}

function contactName(sock, id) {
  if (!id) return null;
  const contact = sock?.store?.contacts?.[id];
  return cleanName(
    contact?.name || contact?.notify || contact?.pushName || contact?.verifiedName,
  );
}

async function getMemberDisplayName(sock, jid, participantRaw, groupMeta, groupJid) {
  const ids = [jid, participantRaw].filter(Boolean);
  const numbers = ids.map((id) => String(id).split("@")[0]);

  // 1) Nombre guardado en la lista de participantes del grupo
  for (const p of groupMeta?.participants || []) {
    const fields = [p?.id, p?.jid, p?.lid, p?.phoneNumber]
      .filter(Boolean)
      .map((v) => String(v).split("@")[0]);
    if (!fields.some((v) => numbers.includes(v))) continue;
    const name = cleanName(p?.name || p?.notify || p?.verifiedName);
    if (name) return name;
  }

  // 2) Contactos guardados del bot (por JID y por LID)
  for (const id of ids) {
    const name = contactName(sock, id) || contactName(sock, id.split("@")[0]);
    if (name) return name;
  }

  // 3) Corregir el LID y buscar el número real, luego su nombre
  for (const id of ids) {
    try {
      const realJid = await resolveFromSock(id, sock);
      if (realJid && realJid !== id) {
        const name = contactName(sock, realJid);
        if (name) return name;
      }
    } catch { }
  }

  // 4) Consulta general del bot (contactos, perfil comercial, onWhatsApp)
  try {
    if (typeof sock?.getName === "function") {
      const found = String((await sock.getName(jid, groupJid)) || "").trim();
      if (/^\+?\d{7,}$/.test(found)) return found.replace(/\D/g, "");
      const name = cleanName(found);
      if (name) return name;
    }
  } catch { }

  // 5) Sin nombre: usar el número real (o el LID) para poder etiquetar
  for (const id of ids) {
    const number = normalizeToPhoneNumber(id, groupMeta?.participants || []);
    if (number) return number;
  }
  const raw = String(jid || "").split("@")[0];
  return raw;
}

function tagText(nick) {
  return /^\d+$/.test(String(nick || "")) ? `@${nick}` : nick;
}

// El texto y la lista de menciones deben usar el MISMO número.
// Si el miembro viene con LID, se etiqueta con el LID; si no, con su número.
function toMentionJid(participant) {
  const jid = String(participant || "");
  if (!jid) return null;
  if (jid.endsWith("@lid")) return jid;
  if (isLidConverted(jid)) return jid.replace("@s.whatsapp.net", "@lid");
  if (jid.includes("@")) return jid;
  return `${jid}@s.whatsapp.net`;
}

async function createWelcomeBanner(userName, ppUrl, groupName) {
  const profile = /^https?:\/\//i.test(String(ppUrl || "")) ? ppUrl : BANNER_DEFAULT_PP;
  let lastError = null;
  for (const background of BANNER_BGS) {
    try {
      return await requestWelcomeBanner(background, profile, userName, groupName);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error("No se pudo crear el banner");
}

async function requestWelcomeBanner(backgroundUrl, profile, userName, groupName) {
  const { data } = await axios.get(BANNER_URL, {
    params: {
      width: 1000,
      height: 500,
      backgroundUrl,
      profileUrl: profile,
      profileSize: 200,
      profileX: 500,
      profileY: 200,
      text1: /^\d+$/.test(String(userName || "")) ? "¡Bienvenido/a!" : `¡Bienvenido/a, ${userName}!`,
      text1X: 500,
      text1Y: 350,
      text2: groupName || "Grupo",
      text2X: 500,
      text2Y: 400,
      apiKey: BANNER_API_KEY,
    },
    responseType: "arraybuffer",
    timeout: 30000,
  });
  const buffer = Buffer.from(data);
  if (!buffer.length) throw new Error("El banner llegó vacío");
  return buffer;
}

async function sendWelcomeMessage(sock, groupJid, participant, groupMeta, options = {}) {
  try {
    const db = getDatabase();
    const groupData = db.getGroup(groupJid);
    if (!options.simulate && groupData?.welcome !== true) return false;
    const welcomeType = Number(db.setting("welcomeType")) || 1;
    const realParticipant = resolveAnyLidToJid(
      participant,
      groupMeta?.participants || [],
    );
    const memberCount = groupMeta?.participants?.length || 0;
    const groupName = groupMeta?.subject || "Grupo";
    const memberName = await getMemberDisplayName(
      sock,
      realParticipant,
      participant,
      groupMeta,
      groupJid,
    );
    const userName = memberName;
    const mentionJid = toMentionJid(participant) || realParticipant;
    const mentionText = mentionJid
      ? `@${String(mentionJid).split("@")[0]}`
      : tagText(userName);
    let ppUrl = BANNER_DEFAULT_PP;
    try {
      ppUrl = await sock.profilePictureUrl(realParticipant, "image");
    } catch { }
    const text = await buildWelcomeMessage(
      realParticipant,
      groupMeta?.subject,
      groupMeta?.desc,
      memberCount,
      groupData?.welcomeMsg,
      groupMeta?.owner?.split("@")[0] || "",
      config.command?.prefix || ".",
      memberName,
      mentionText,
    );
    const saluranId = config.saluran?.id || "120363393471527483@newsletter";
    const saluranName = config.saluran?.name || config.bot?.name || "Ai Miku";
    if (welcomeType === 2) {
      const cardBody = groupData?.welcomeMsg
        ? resolvePlaceholders(
          groupData.welcomeMsg,
          userName,
          groupMeta?.subject,
          groupMeta?.desc,
          memberCount,
          groupMeta?.owner?.split("@")[0] || "",
          config.command?.prefix || ".",
        )
        : `Bienvenido al grupo *${groupName}* 🎉\nMiembro n.º ${memberCount}`;
      await sock.sendMessage(groupJid, {
        interactiveMessage: {
          body: {
            text: `👋 Bienvenido *${mentionText}*`,
          },
          footer: { text: config.bot?.name || "Ai Miku" },
          header: { title: "Welcome", hasMediaAttachment: false },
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
                        display_text: "👋 Hola " + userName,
                        id: "hi",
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
    } else if (welcomeType === 3) {
      const textOnly = groupData?.welcomeMsg
        ? resolvePlaceholders(
          groupData.welcomeMsg,
          userName,
          groupMeta?.subject,
          groupMeta?.desc,
          memberCount,
          groupMeta?.owner?.split("@")[0] || "",
          config.command?.prefix || ".",
        )
        : `*Hola* ${mentionText} 👋\nBienvenido al grupo *${groupName}* 🌸`;
      await sock.sendMessage(groupJid, {
        text: textOnly,
        contextInfo: {
          ...saluranCtx(),
          mentionedJid: [mentionJid]
        },
      });
    } else if (welcomeType === 4) {
      await sock.sendText(groupJid, text, null, {
        mentions: [mentionJid],
        contextInfo: {
          ...saluranCtx(),
          mentionedJid: [mentionJid],
        },
      });
    } else if (welcomeType === 5) {
      await sock.sendPreview(
        groupJid,
        {
          caption: "https://welcome.guys " + text,
          url: "https://welcome.guys",
          title: `Bienvenido a ${groupName}`,
          description: `👋 ¡Hola ${userName}!`,
          image: ppUrl,
          previewType: 0,
        },
        {
          contextInfo: {
            mentionedJid: [mentionJid],
          }
        }
      );
    } else if (welcomeType === 6) {
      await sock.sendMessage(groupJid, {
        image: getAssetBuffer("welcome"),
        caption: text,
        contextInfo: {
          mentionedJid: [mentionJid],
        }
      });
    } else if (welcomeType === 7) {
      const qFake = {
        key: {
          fromMe: false,
          participant: realParticipant,
          remoteJid: realParticipant
        },
        message: {
          conversation: `¡Hola a todos! 👋`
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
                      display_text: "👋 Hola",
                      id: "hi"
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
      const imageGroupName = String(groupName)
        .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
        .trim();
      try {
        canvasBuffer = await createWelcomeBanner(userName, ppUrl, imageGroupName || groupName);
      } catch (e) {
        console.error("Welcome Banner Error:", e?.response?.data?.message || e.message);
      }
      if (!canvasBuffer) {
        try {
          canvasBuffer = await createWideDiscordCard(
            userName,
            ppUrl,
            imageGroupName || groupName,
            memberCount.toLocaleString(),
          );
        } catch (e) {
          console.error("Welcome Canvas Error:", e.message);
        }
      }
      await sock.sendMessage(groupJid, {
        image: canvasBuffer || getAssetBuffer("welcome"),
        caption: text,
        mentions: [mentionJid],
        contextInfo: {
          ...saluranCtx(),
          mentionedJid: [mentionJid],
        },
      });
    }
    return true;
  } catch (error) {
    console.error("Welcome Error:", error);
    return false;
  }
}
async function handler(m, { sock }) {
  const db = getDatabase();
  const args = m.args || [];
  const sub = args[0]?.toLowerCase();
  const sub2 = args[1]?.toLowerCase();
  const groupData = db.getGroup(m.chat) || {};
  const currentStatus = groupData.welcome === true;
  if (sub === "on" || sub === "activar" && sub2 === "all") {
    if (!m.isOwner) {
      return m.reply(config.messages.ownerOnly);
    }
    m.react("🕕");
    try {
      const groups = await sock.groupFetchAllParticipating();
      const groupIds = Object.keys(groups);
      let count = 0;
      for (const groupId of groupIds) {
        db.setGroup(groupId, { welcome: true });
        count++;
      }
      m.react("✅");
      const aviso = avisoEstado(m, {
        comando: "welcome all",
        activo: true,
        grupo: `todos los grupos (${count})`,
        detalle: "La bienvenida quedó activa en todos tus grupos.",
      });
      return m.reply(aviso.texto, { mentions: aviso.mentions });
    } catch (err) {
      m.react("☢");
      return m.reply(te(m.prefix, m.command, m.pushName));
    }
  }
  if (sub === "off" || sub === "desactivar" && sub2 === "all") {
    if (!m.isOwner) {
      return m.reply(config.messages.ownerOnly);
    }
    m.react("🕕");
    try {
      const groups = await sock.groupFetchAllParticipating();
      const groupIds = Object.keys(groups);
      let count = 0;
      for (const groupId of groupIds) {
        db.setGroup(groupId, { welcome: false });
        count++;
      }
      m.react("✅");
      const aviso = avisoEstado(m, {
        comando: "welcome off all",
        activo: false,
        grupo: `todos los grupos (${count})`,
        detalle: "La bienvenida quedó desactivada en todos tus grupos.",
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
        comando: "welcome",
        activo: true,
        grupo: nombreGrupo,
        detalle: "La bienvenida ya estaba activada en este grupo.",
      });
      return m.reply(aviso.texto, { mentions: aviso.mentions });
    }
    db.setGroup(m.chat, { welcome: true });
    const aviso = avisoEstado(m, {
      comando: "welcome",
      activo: true,
      grupo: nombreGrupo,
      detalle: "Los nuevos miembros recibirán la bienvenida automáticamente.",
    });
    return m.reply(aviso.texto, { mentions: aviso.mentions });
  }
  if (sub === "off" || sub === "desactivar") {
    if (!currentStatus) {
      const aviso = avisoEstado(m, {
        comando: "welcome",
        activo: false,
        grupo: nombreGrupo,
        detalle: "La bienvenida ya estaba desactivada en este grupo.",
      });
      return m.reply(aviso.texto, { mentions: aviso.mentions });
    }
    db.setGroup(m.chat, { welcome: false });
    const aviso = avisoEstado(m, {
      comando: "welcome",
      activo: false,
      grupo: nombreGrupo,
      detalle: "Los nuevos miembros ya no recibirán la bienvenida.",
    });
    return m.reply(aviso.texto, { mentions: aviso.mentions });
  }
  m.reply(
    `👋 *AJUSTES DE BIENVENIDA*\n\n` +
    `> Estado: *${currentStatus ? "✅ ON" : "❌ OFF"}*\n\n` +
    `\`\`\`━━━ OPCIONES ━━━\`\`\`\n` +
    `> \`${m.prefix}welcome on\` → Activar\n` +
    `> \`${m.prefix}welcome off\` → Desactivar\n` +
    `> \`${m.prefix}welcome on all\` → Activar en todo (dueño)\n` +
    `> \`${m.prefix}welcome off all\` → Desactivar en todo (dueño)\n` +
    `> \`${m.prefix}setwelcome\` → Mensaje personalizado\n` +
    `> \`${m.prefix}resetwelcome\` → Volver al mensaje por defecto`,
  );
}
export {
  pluginConfig as config,
  handler,
  sendWelcomeMessage,
  getMemberDisplayName,
  tagText,
  toMentionJid,
};
