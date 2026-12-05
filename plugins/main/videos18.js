/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getThumb, fetchThumb } from "../../src/lib/core/media.js";
import {
  prepareWAMessageMedia,
  generateWAMessageFromContent,
} from "@rexxhayanasi/elaina-baileys";
import { formatUptime } from "../../src/lib/core/formatter.js";
import { menu18, videos18, isMenu18Enabled } from "../../src/settings/menu18.js";
import { imagenes18 } from "../../src/settings/nsfwImages.js";

const pluginConfig = {
  name: "menu+18",
  alias: [
    "+18",
    "menu18",
    "videos18",
    "18",
    "adultos",
    "nsfwmenu",
    "menu+18v",
    "menu+18i",
    "menu+18d",
  ],
  category: "nsfw",
  description: "Muestra el menú +18 de videos, imágenes y descargas",
  usage: ".menu+18",
  example: ".menu+18",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

const totalImagenes = Object.keys(imagenes18).length;

function textoVideos(prefix) {
  const lines = ["🔞 *COMANDOS DE VIDEOS* 🔞", ""];
  for (const item of menu18.sections[0].items) {
    const total = videos18[item.command]?.length || 0;
    lines.push("   ✧ `" + prefix + item.command + "` — " + item.desc + " *(" + total + ")*");
  }
  lines.push("");
  lines.push("> Cada comando manda un video al azar.");
  return lines.join("\n");
}

function textoImagenes(prefix) {
  const lines = ["🔞 *COMANDOS DE IMÁGENES* 🔞", ""];
  for (const [cmd, info] of Object.entries(imagenes18)) {
    lines.push("   ✧ `" + prefix + cmd + "` — " + info.desc);
  }
  lines.push("");
  lines.push("> Cada comando manda una imagen al azar.");
  return lines.join("\n");
}

function textoDescargas(prefix) {
  return (
    "🔞 *DESCARGAS +18* 🔞\n\n" +
    "   ✧ `" + prefix + "xnxxdl <enlace>`\n" +
    "     Baja el video de ese enlace de xnxx.\n\n" +
    "> Ejemplo:\n" +
    "> `" + prefix + "xnxxdl https://www.xnxx.com/video-xxxx/titulo`"
  );
}

function textoMenu(prefix, botName, ownerName) {
  const lines = [];
  lines.push("😈 *" + menu18.title + "* 😈");
  lines.push("");
  lines.push("« " + menu18.note + " »");
  lines.push("");

  for (const section of menu18.sections) {
    lines.push("—–·「 " + section.emoji + " " + section.title + " 」·–—");
    for (const item of section.items) {
      const total = videos18[item.command]?.length || 0;
      lines.push("   ✧ *" + item.name + "* — " + item.desc + " *(" + total + ")*");
      lines.push("     `" + prefix + item.command + "`");
    }
    lines.push("");
  }

  lines.push("—–·「 🖼️ IMÁGENES 」·–—");
  lines.push("   ✧ " + totalImagenes + " comandos para ver imágenes");
  lines.push("   ✧ Abrilos desde el botón *Imágenes*");
  lines.push("");
  lines.push("—–·「 📥 DESCARGAS 」·–—");
  lines.push("   ✧ `" + prefix + "xnxxdl <enlace>` — baja un video de xnxx");
  lines.push("");
  lines.push("> Bot: *" + botName + "* · Dueño: *" + ownerName + "*");
  lines.push("> Se apaga con `" + prefix + "nsfw off`");
  return lines.join("\n");
}

// La imagen de cabecera se reutiliza para que el menú se envíe más rápido
let _headerCache = { key: null, media: null, ts: 0 };
const HEADER_CACHE_TTL = 15 * 60 * 1000;

async function handler(m, { sock, command, config: botConfig, db, uptime }) {
  const prefix = m.prefix || botConfig?.command?.prefix || ".";
  const cmd = String(command || "").toLowerCase();

  if (!isMenu18Enabled(db)) {
    if (m.isOwner) {
      return m.reply(
        "🔒 *MENÚ +18 DESACTIVADO*\n\n" +
          "> Nadie puede verlo ahora.\n" +
          "> Activalo con `" + prefix + "nsfw on`",
      );
    }
    return m.reply(
      "🔒 *MENÚ +18 DESACTIVADO*\n\n" +
        "> El dueño todavía no habilitó este menú.",
    );
  }

  if (cmd === "menu+18v") return m.reply(textoVideos(prefix));
  if (cmd === "menu+18i") return m.reply(textoImagenes(prefix));
  if (cmd === "menu+18d") return m.reply(textoDescargas(prefix));

  const botName = botConfig?.bot?.name || "Ai Miku";
  const ownerName = botConfig?.owner?.name || botConfig?.bot?.developer || "Dueño";
  const saluranId = botConfig?.saluran?.id || "120363393471527483@newsletter";
  const saluranName = botConfig?.saluran?.name || botName;

  const bodyText = textoMenu(prefix, botName, ownerName);
  const role = m.isOwner ? "Dueño" : m.isPremium ? "Premium" : "Miembro";
  const statusEmoji = m.isOwner ? "👑" : m.isPremium ? "💎" : "🆓";
  let remaining = m.isOwner || m.isPremium ? "∞" : 0;
  try {
    const user = (await db.getUser(m.sender)) || {};
    remaining = m.isOwner || m.isPremium ? "∞" : (user.energi ?? 0);
  } catch {
    // si falla la base, se muestra el límite por defecto
  }

  const footerText = [
    "—–·「 PERFIL 」·–—",
    "   ✧ Usuario : " + (m.pushName || "Usuario"),
    "   ✧ Estado  : " + statusEmoji + " " + role,
    "   ✧ Límite  : " + remaining,
    "",
    "—–·「 SISTEMA 」·–—",
    "   ✧ Nombre-Bot     : " + botName,
    "   ✧ Dueño          : " + ownerName,
    "   ✧ Comandos +18   : " + (menu18.sections[0].items.length + totalImagenes + 1),
    "   ✧ Activo desde   : " + formatUptime(uptime || 0),
  ].join("\n");

  const buttons = [
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "MENÚ +18 😈",
        sections: [
          {
            title: "CONTENIDO +18",
            rows: [
              {
                title: "🎬 Comandos de videos",
                description: menu18.sections[0].items.length + " categorías de videos",
                id: prefix + "menu+18v",
              },
              {
                title: "🖼️ Comandos de imágenes",
                description: totalImagenes + " categorías de imágenes",
                id: prefix + "menu+18i",
              },
              {
                title: "📥 Descargar de xnxx",
                description: "Bajar un video con su enlace",
                id: prefix + "menu+18d",
              },
            ],
          },
        ],
        icon: "DEFAULT",
      }),
    },
  ];

  try {
    let headerMedia = null;
    // Imagen propia del menú +18 (clave "menu18" en las miniaturas).
    // Si no está puesta o falla la descarga, usa la del menú normal.
    let sourceImage = null;
    try {
      sourceImage = await fetchThumb("menu18", false);
    } catch {
      sourceImage = null;
    }
    if (!sourceImage || !sourceImage.length) {
      try {
        sourceImage = getThumb("menu");
      } catch {
        sourceImage = null;
      }
    }

    if (sourceImage && sourceImage.length) {
      const cacheKey =
        sourceImage.length + ":" + sourceImage.subarray(0, 24).toString("hex");
      if (
        _headerCache.key === cacheKey &&
        Date.now() - _headerCache.ts < HEADER_CACHE_TTL
      ) {
        headerMedia = _headerCache.media;
      } else {
        try {
          headerMedia = await prepareWAMessageMedia(
            { image: sourceImage },
            { upload: sock.waUploadToServer },
          );
          _headerCache = { key: cacheKey, media: headerMedia, ts: Date.now() };
        } catch (mediaError) {
          console.warn(
            "[Menu +18] No se pudo preparar la imagen:",
            mediaError.message,
          );
        }
      }
    }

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
          nativeFlowMessage: { buttons },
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
      { quoted: m, userJid: sock.user?.jid },
    );

    await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
  } catch (error) {
    console.error("[Menu +18] No se pudo enviar el menú:", error.message);
    await m.reply(bodyText + "\n\n" + footerText);
  }
}

export { pluginConfig as config, handler };
