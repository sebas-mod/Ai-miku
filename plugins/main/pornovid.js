/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { videos18, isMenu18Enabled } from "../../src/settings/menu18.js";

const pluginConfig = {
  name: "pornovid",
  alias: [
    "nsfwvid",
    "pornovid2",
    "nsfwvid2",
    "pornovidlesbi",
    "nsfwvidlesbi",
    "pornovidgay",
    "nsfwvidgay",
    "pornovidbisexual",
    "nsfwvidbisexual",
    "pornovidrandom",
    "nsfwvidrandom",
  ],
  category: "nsfw",
  description: "Envía un video +18 al azar de la categoría pedida",
  usage: ".pornovid",
  example: ".pornovidgay",
  isOwner: false,
  isPremium: true,
  isRegistered: true,
  isGroup: false,
  isPrivate: false,
  cooldown: 8,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock, command, prefix, db }) {
  if (!isMenu18Enabled(db)) {
    return m.reply(
      "🔒 *MENÚ +18 DESACTIVADO*\n\n" +
        "> El dueño todavía no habilitó este menú.",
    );
  }

  // Los alias con "nsfw" usan la misma lista que su comando con "porno"
  const clave = /^nsfwvid/i.test(command)
    ? "pornovid" + command.slice("nsfwvid".length)
    : command;
  const lista = videos18[clave] || [];
  if (!lista.length) {
    return m.reply("❌ No hay videos cargados en esta categoría.");
  }

  const enlace = lista[Math.floor(Math.random() * lista.length)];
  const caption =
    "🔞 *CONTENIDO +18*\n\n" +
    "> Comando: `" + prefix + command + "`\n" +
    "> Si no carga, probá de nuevo.";

  await m.react("🔞");

  try {
    await sock.sendMessage(
      m.chat,
      {
        video: { url: enlace },
        mimetype: "video/mp4",
        caption,
        viewOnce: true,
      },
      { quoted: m },
    );
  } catch {
    // Si WhatsApp rechaza el modo "ver una vez", se manda normal
    await sock.sendMessage(
      m.chat,
      { video: { url: enlace }, mimetype: "video/mp4", caption },
      { quoted: m },
    );
  }
}

export { pluginConfig as config, handler };
