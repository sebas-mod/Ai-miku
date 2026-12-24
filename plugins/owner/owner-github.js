const pluginConfig = {
  name: "github",
  alias: ["repo", "repositorio", "fuente"],
  category: "owner",
  description: "Muestra el repositorio oficial de Ai Miku",
  usage: ".github",
  example: ".github",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const REPOSITORY_URL = "https://github.com/sebas-mod/Ai-miku";

async function handler(m) {
  await m.react?.("📦").catch(() => {});

  const text =
    `📦 *Repositorio de Ai Miku*\n\n` +
    `Aquí está el código fuente del bot:\n${REPOSITORY_URL}`;

  return m.reply(text, {
    contextInfo: {
      externalAdReply: {
        title: "Ai Miku en GitHub",
        body: "Repositorio oficial del bot",
        sourceUrl: REPOSITORY_URL,
        mediaType: 1,
        renderLargerThumbnail: true,
        showAdAttribution: false,
      },
    },
  });
}

export { pluginConfig as config, handler };
