/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../../src/lib/data/database.js";
import te from "../../src/lib/core/error.js";
import config from "../../config.js";

const pluginConfig = {
  name: "publicthisgc",
  alias: ["publicgc", "publicgroup", "publicthisgroup", "publicothisgc"],
  category: "group",
  description: "Activa el modo público solo en este grupo",
  usage: ".publicthisgc",
  example: ".publicthisgc",
  isOwner: true,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock }) {
  const db = getDatabase();
  const selfGroups = db.setting("selfGroups") || [];
  const publicGroups = db.setting("publicGroups") || [];

  const isSelfGroup = selfGroups.includes(m.chat);
  const isPublicGroup = publicGroups.includes(m.chat);

  if (isPublicGroup && !isSelfGroup) {
    return m.reply(
      `ℹ️ *ESTE GRUPO YA ESTÁ EN MODO PÚBLICO*\n\n` +
        `> El bot responde a todos los miembros de este grupo\n\n` +
        `_Usa ${m.prefix}selfthisgc para cerrar el acceso_`,
    );
  }

  const updatedSelf = selfGroups.filter((id) => id !== m.chat);
  db.setting("selfGroups", updatedSelf);

  if (!publicGroups.includes(m.chat)) {
    db.setting("publicGroups", [...publicGroups, m.chat]);
  }

  m.react("🌐");
  return m.reply(
    `🌐 *MODO PÚBLICO ACTIVADO*\n\n` +
      `> Ahora el bot responde a todos los miembros de este grupo\n` +
      `> El modo global queda anulado en este grupo\n\n` +
      `📋 *Los demás grupos no se ven afectados*\n\n` +
      `_Usa ${m.prefix}selfthisgc para cerrar el acceso de nuevo_`,
  );
}

export { pluginConfig as config, handler };
