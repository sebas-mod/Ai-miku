/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: "rpact",
  alias: ["rplist"],
  category: "roleplay",
  description: "Lista completa de acciones de rol de Miku",
  usage: ".rpact",
  example: ".rpact",
  isOwner: false, isPremium: false, isGroup: false, isPrivate: false,
  cooldown: 5, energi: 0, isEnabled: true,
};

async function handler(m) {
  const p = m.prefix || ".";
  await m.reply(
    `╭─❖「 🎭 *ACCIONES DE ROL DE MIKU* 」\n` +
      `│ 🤗 \`${p}hug @user\` — Abrazo cálido\n` +
      `│ 🥰 \`${p}pat @user\` — Acaricia la cabeza\n` +
      `│ 💋 \`${p}kiss @user\` — Beso dulce\n` +
      `│ 🫶 \`${p}cuddle @user\` — Mimos juntos\n` +
      `│ 👉 \`${p}poke @user\` — Toque juguetón\n` +
      `│ 🔨 \`${p}bonk @user\` — Golpecito de broma\n` +
      `│ 👋 \`${p}slap @user\` — Bofetada dramática\n` +
      `│ 🦷 \`${p}bite @user\` — Mordisco adorable\n` +
      `│ 💃 \`${p}dance [@user]\` — Baile alegre\n` +
      `│ 😊 \`${p}blush [@user]\` — Sonrojado/a\n` +
      `├───〔 *PERFIL DE ROL* 〕\n` +
      `│ 🪪 \`${p}rpprofile\`  |  💭 \`${p}rpmood <texto>\`\n` +
      `╰─────────────────────❖`
  );
}

export { pluginConfig as config, handler };
