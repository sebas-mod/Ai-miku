/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { fetchThumb } from "../../src/lib/core/media.js";
import {
  prepareWAMessageMedia,
  generateWAMessageFromContent,
} from "@rexxhayanasi/elaina-baileys";
import { formatUptime } from "../../src/lib/core/formatter.js";
import {
  getCommandsByCategory,
  getCategories,
} from "../../src/lib/core/plugins.js";

const pluginConfig = {
  name: "menu",
  alias: ["ayuda", "comandos", "m"],
  category: "main",
  description: "Muestra el menú principal del bot",
  usage: ".menu",
  example: ".menu",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

const CATEGORY_EMOJIS = {
  owner: "👑",
  rich: "🕹️",
  stalker: "🔎",
  roleplay: "🎭",
  vercel: "▲",
  audio: "🎧",
  audios: "🎵",
  maker: "🎨",
  channel: "📢",
  clan: "🏰",
  main: "🏠",
  utility: "🔧",
  tools: "🛠️",
  fun: "🎮",
  game: "🎯",
  download: "📥",
  downloader: "📥",
  search: "🔍",
  sticker: "🖼️",
  media: "🎬",
  ai: "🤖",
  group: "👥",
  info: "ℹ️",
  menfess: "💌",
  user: "📊",
  canvas: "🎨",
  random: "🎲",
  ephoto: "🖌️",
  jpm: "📨",
  anime: "🍥",
  asupan: "🎞️",
  convert: "🔄",
  berita: "📰",
  nsfw: "🔞",
  linode: "☁️",
  cecan: "💃",
  stalker: "🕵️",
  tts: "🗣️",
  vps: "🌊",
};

function getSortedCategories(m, botMode) {
  const categories = getCategories();
  const commandsByCategory = getCommandsByCategory();
  const categoryOrder = [
    "owner",
    "main",
    "utility",
    "tools",
    "fun",
    "game",
    "rich",
    "download",
    "search",
    "sticker",
    "media",
    "ai",
    "group",
    "info",
    "menfess",
    "economy",
    "user",
    "canvas",
    "random",
    "premium",
    "ephoto",
    "jpm",
    "store",
  ];
  const modeAllowedMap = {
    md: null,
    store: ["main", "group", "sticker", "owner", "store"],
  };
  const modeExcludeMap = {
    md: ["store"],
    store: null,
  };
  const allowedCats = modeAllowedMap[botMode];
  const excludeCats = modeExcludeMap[botMode] || [];
  const sortedCats = [...categories].sort((a, b) => {
    const indexA = categoryOrder.indexOf(a);
    const indexB = categoryOrder.indexOf(b);
    return (indexA === -1 ? 999 : indexA) - (indexB === -1 ? 999 : indexB);
  });

  const result = [];
  let totalCmds = 0;
  for (const cat of sortedCats) {
    if (cat === "owner" && !m.isOwner) continue;
    if (allowedCats && !allowedCats.includes(cat.toLowerCase())) continue;
    if (excludeCats && excludeCats.includes(cat.toLowerCase())) continue;
    const cmds = commandsByCategory[cat] || [];
    if (cmds.length === 0) continue;
    const emoji = CATEGORY_EMOJIS[cat] || "📁";
    result.push({ cat, cmds, emoji });
  }
  for (const cat of categories) {
    totalCmds += (commandsByCategory[cat] || []).length;
  }
  return { sorted: result, totalCmds, commandsByCategory };
}

// La imagen de cabecera se reutiliza para que el menú se envíe más rápido
let _headerCache = { key: null, media: null, ts: 0 };
const HEADER_CACHE_TTL = 15 * 60 * 1000;

async function handler(m, { sock, config: botConfig, db, uptime }) {
  const groupData = m.isGroup ? db.getGroup(m.chat) || {} : {};
  const botMode = groupData.botMode || "md";

  let imageBuffer = null;
  let thumbBuffer = null;
  const groupData2 = m.isGroup ? db.getGroup(m.chat) || {} : {};
  const customMenuImg = groupData2.menuImage || groupData2.menuImg || botConfig.bot?.menuImage || null;
  try {
    if (customMenuImg) {
      const res = await fetch(customMenuImg, { signal: AbortSignal.timeout(15000) });
      if (res.ok) imageBuffer = Buffer.from(await res.arrayBuffer());
    }
    if (!imageBuffer) imageBuffer = await fetchThumb("menu", false);
    thumbBuffer = await fetchThumb("quoted", false);
  } catch (e) {
    console.error("No se pudieron cargar los recursos:", e.message);
  }

  const prefix = botConfig.command?.prefix || ".";
  const saluranId = botConfig.saluran?.id || "120363393471527483@newsletter";
  const saluranName =
    botConfig.saluran?.name || botConfig.bot?.name || "Ai Miku";
  const saluranLink =
    botConfig.saluran?.link ||
    "https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O";

  const { sorted: menuSorted, totalCmds } = getSortedCategories(m, botMode);
  const uptimeFormatted = formatUptime(uptime);
  const user = (await db.getUser(m.sender)) || {};

  const now = new Date(
    new Date().toLocaleString("en-US", { timeZone: "America/Argentina/Buenos_Aires" })
  );
  const pad = (n) => String(n).padStart(2, "0");
  const timeStr = `${pad(now.getHours())}.${pad(now.getMinutes())}`;
  const botName = botConfig.bot?.name || "Ai Miku";
  const ownerName = botConfig.owner?.name || botConfig.bot?.developer || "Owner";
  const role = m.isOwner ? "Owner" : m.isPremium ? "Premium" : "Miembro";
  const statusEmoji = m.isOwner ? "👑" : m.isPremium ? "💎" : "🆓";
  const remaining = m.isOwner || m.isPremium ? "∞" : (user.energi ?? 0);

  const bodyText = [
    "⋆.ೃ࿔*:･⋆✴︎˚｡⋆",
    `╭ ✦ : *${botName}* ﹒‹𝟹`,
    `│ 🧼 ᐧ Hola, ${m.pushName || "Usuario"} ´ˎ˗`,
    "│ : 🌸 ⬡ Tu asistente en WhatsApp ㇌",
    `╰ ✦ • ⺌ ${timeStr} .❀`,
    "",
    "︵‿୨♡୧‿︵︵‿୨♡୧‿︵",
    "✿﹕ PERFIL",
    `│ 🍥 ˚.⁺︶ Usuario : ${m.pushName || "Usuario"}`,
    `│ 🍥 ˚.⁺︶ Rango : ${statusEmoji} ${role}`,
    `│ 🍥 ˚.⁺︶ Límite : ${remaining}`,
    "︵‿୨♡୧‿︵︵‿୨♡୧‿︵",
    "",
    "✿﹕ SISTEMA",
    `│ 🌸 ᐧ Bot : *${botName}*`,
    `│ 🌸 ᐧ Dueño : ${ownerName}`,
    `│ 🌸 ᐧ Versión : v${botConfig.bot?.version || "1.0"}`,
    `│ 🌸 ᐧ Funciones : ${totalCmds}`,
    `│ 🌸 ᐧ Activo desde : ${uptimeFormatted}`,
    `╰ ✦ • ⺌ Gracias por usarme .❀`,
    "",
    "⊹˚.⋆ ₊꒷ᘏᘏ︶ଓ︶꒷꒦⊹˚ᗢ₊꒷︶ଓ︶꒷",
    "✿ Abre el menú de abajo ♡",
  ].join("\n");

  const footerText = [
    "୨・┈﹕✦﹕﹕✦﹕┈・୧",
    "꒷︶︶꒷꒦꒷︶︶꒷꒦꒷︶︶꒦",
    `✿ Si algo falla, repórtalo al dueño ♡`,
  ].join("\n");

  const categoryRows = menuSorted.map(({ cat, emoji, cmds }) => ({
    title: `${emoji || "▪"} ${String(cat).toUpperCase()}`,
    description: `${cmds.length} funciones disponibles`,
    id: `${prefix}allmenu ${cat}`,
  }));

  const menuRows = [
    { title: "All Menu", description: `Ver las ${totalCmds} funciones del bot`, id: `${prefix}allmenu` },
    { title: "+18Menu😈", description: "Ver el menú +18 (solo owner puede activar)", id: `${prefix}menu18` },
    { title: "Perfil", description: "Ver la información de tu cuenta", id: `${prefix}profile` },
    { title: "Reglas", description: "Leer la guía y las reglas del bot", id: `${prefix}rules` },
    { title: "Dueño del bot", description: "Contactar al desarrollador del bot", id: `${prefix}owner` },
    ...categoryRows,
  ];

  // menús propios del bot que no son categorías
  const menuExtraRows = [
    {
      title: "Menú de audios",
      description: "Audios automáticos y lista de este grupo",
      id: `${prefix}menuaudios`,
    },
    {
      title: "Menú multimedia",
      description: "Funciones de multimedia: IQC, VOS y VOSV2",
      id: `${prefix}menumedia`,
    },
    {
      title: "Menús de grupo",
      description: "Todos los menús de grupo con cada función",
      id: `${prefix}listmenu`,
    },
    {
      title: "Menú de juegos",
      description: "Juegos y ranking de Rich",
      id: `${prefix}richmenu`,
    },
    {
      title: "Menú +18",
      description: "Contenido adulto (solo el dueño puede activarlo)",
      id: `${prefix}menu18`,
    },
  ];

  const buttons = [
    { name: "" },
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "Menú",
        sections: [
          { title: "MENÚ PRINCIPAL", rows: menuRows.slice(0, 5) },
          { title: "MENÚS", rows: menuExtraRows },
          { title: "CATEGORÍAS", rows: categoryRows },
        ],
        icon: "DEFAULT",
      }),
    },
    { name: "" },
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "Soporte",
        sections: [
          {
            title: `SUPPORT ${botName}`,
            rows: [
              { title: "Contactar al dueño", description: "Hablar directamente con el desarrollador", id: `${prefix}owner` },
              { title: "Donar", description: "Apoyar el desarrollo del bot", id: `${prefix}donasi` },
              { title: "+18Menu😈", description: "Ver el menú +18 (solo owner puede activar)", id: `${prefix}menu18` },
            ],
          },
        ],
        icon: "REVIEW",
      }),
    },
    { name: "" },
    {
      name: "quick_reply",
      buttonParamsJson: JSON.stringify({
        display_text: "+18Menu😈",
        id: `${prefix}menu18`,
      }),
    },
  ];

  try {
    let headerMedia = null;
    const sourceImage = imageBuffer || thumbBuffer;
    if (sourceImage && sourceImage.length) {
      const cacheKey = `${sourceImage.length}:${sourceImage.subarray(0, 24).toString("hex")}`;
      if (
        _headerCache.key === cacheKey &&
        Date.now() - _headerCache.ts < HEADER_CACHE_TTL
      ) {
        headerMedia = _headerCache.media;
      } else {
        try {
          headerMedia = await prepareWAMessageMedia(
            { image: sourceImage },
            { upload: sock.waUploadToServer }
          );
          _headerCache = { key: cacheKey, media: headerMedia, ts: Date.now() };
        } catch (mediaError) {
          console.warn("[Menu Native Flow] No se pudo preparar la imagen:", mediaError.message);
        }
      }
    }

    const ownerNumber = String(
      Array.isArray(botConfig.owner?.number)
        ? botConfig.owner.number[0] || ""
        : botConfig.owner?.number || ""
    ).replace(/\D/g, "");

    const msg = generateWAMessageFromContent(
      m.chat,
      {
        interactiveMessage: {
          header: {
            hasMediaAttachment: !!headerMedia,
            ...(headerMedia ? { imageMessage: headerMedia.imageMessage } : {}),
          },
          body: { text: bodyText },
          footer: { text: footerText },
          nativeFlowMessage: {
            buttons,
            messageParamsJson: JSON.stringify({
              limited_time_offer: {
                text: botConfig.bot?.priceTag || "$9.99 USD",
                url: ownerNumber ? `https://wa.me/${ownerNumber}` : saluranLink,
                copy_code: botName,
              },
            }),
          },
          contextInfo: {
            mentionedJid: [m.sender],
            forwardingScore: 1,
            isForwarded: true,
            ...(saluranId
              ? {
                  forwardedNewsletterMessageInfo: {
                    newsletterJid: saluranId,
                    newsletterName: saluranName,
                    serverMessageId: 127,
                  },
                }
              : {}),
          },
        },
      },
      { quoted: m, userJid: sock.user.jid }
    );

    await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
  } catch (error) {
    console.error("[Menu Native Flow] No se pudo enviar el menú:", error);
    await m.reply(`${bodyText}\n\n${footerText}`);
  }
}

export default {
  config: pluginConfig,
  handler,
};
