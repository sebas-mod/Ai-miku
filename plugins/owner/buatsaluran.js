/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const pluginConfig = {
  name: ["buatsaluran", "createsaluran", "createnewsletter"],
  alias: ['crearsaluran'],
  category: "owner",
  description: "Crea un canal/newsletter nuevo",
  usage: ".buatsaluran <nombre>|<descripción>",
  example: ".buatsaluran Info Bot|Últimas novedades de nuestro bot",
  isOwner: true,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock }) {
  const text = m.text?.trim() || "";
  const pipeIdx = text.indexOf("|");

  let name, description;
  if (pipeIdx === -1) {
    name = text;
    description = "";
  } else {
    name = text.substring(0, pipeIdx).trim();
    description = text.substring(pipeIdx + 1).trim();
  }

  if (!name || name.length < 2) {
    return m.reply(
      "📢 *CREAR CANAL*\n\n" +
        "> `.buatsaluran Nombre del canal`\n" +
        "> `.buatsaluran Nombre|Descripción`\n\n" +
        "📝 Ejemplo:\n" +
        "> `.buatsaluran Info Bot`\n" +
        "> `.buatsaluran Info del bot|Últimas novedades del bot`",
    );
  }

  try {
    const result = await sock.newsletterCreate(name, description || undefined);
    const saluranId = result?.id || result?.thread_metadata?.id || "unknown";
    const saluranName = result?.name || name;
    await m.react("✅");
    return m.reply(
      `📢 *CANAL CREADO*\n\n` +
        `> Nombre: ${saluranName}\n` +
        (description ? `> Descripción: ${description}\n` : "") +
        `> ID: ${saluranId}\n` +
        `> Suscriptores: ${result?.subscribers || 0}\n\n` +
        `_Este canal se puede configurar en config.saluran.id_`,
    );
  } catch (err) {
    return m.reply(`❌ Error al crear el canal: ${err.message}`);
  }
}

export { pluginConfig as config, handler };
