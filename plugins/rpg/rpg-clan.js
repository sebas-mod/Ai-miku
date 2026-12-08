/**
 * Clanes del RPG.
 * Uso: .rpgclan [crear|unirse|salir|info] [nombre]
 */
import {
  COSTO_CLAN,
  MAX_CLAN,
  clanDe,
  clanes,
  crearClan,
  numero,
  poderClan,
  rankingClanes,
  salirClan,
  unirClan,
} from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgclan",
  alias: ["clan", "clanes", "gremio"],
  category: "rpg",
  description: "Crea un clan, únete a uno o mira el tuyo",
  usage: ".rpgclan <crear|unirse|salir|info> [nombre]",
  example: ".rpgclan crear Sakura",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

function fichaClan(clan) {
  const miembros = clan.miembros.length;
  return (
    `╭─── ❖ 『 🏰 *${clan.nombre.toUpperCase()}* 』 ❖\n` +
    `│ 🆔 ID: *${clan.id}*\n` +
    `│ 👑 Líder: ${clan.lider ? `@${String(clan.lider).split("@")[0]}` : "nadie"}\n` +
    `│ 👥 Miembros: ${miembros}/${MAX_CLAN}\n` +
    `│ ⚡ Poder: ${numero(Math.round(poderClan(clan)))}\n` +
    `│ ⚔️ Guerras: ${clan.guerras || 0} • Victorias: ${clan.victorias || 0}\n` +
    `╰──────────────────────────❖`
  );
}

async function handler(m, ctx) {
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const args = (m.args || []).map((a) => String(a).trim()).filter(Boolean);
  const accion = (args[0] || "").toLowerCase();
  const clan = clanDe(pj);

  if (accion === "crear") {
    const nombre = args.slice(1).join(" ");
    if (!nombre) return m.reply(`❌ Escribe el nombre del clan.\n> Ejemplo: *${prefix}rpgclan crear Sakura*`);
    try {
      const nuevo = crearClan(pj, nombre);
      await m.react?.("🏰");
      return m.reply(
        `🏰 ¡Clan *${nuevo.nombre}* creado!\n> ID para invitar: *${nuevo.id}*\n> Costó ${numero(COSTO_CLAN)} oro.`,
        { mentions: [pj.jid] }
      );
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  if (accion === "unirse" || accion === "entrar") {
    const id = (args[1] || "").toLowerCase();
    if (!id) return m.reply(`❌ Escribe el ID del clan.\n> Ejemplo: *${prefix}rpgclan unirse sakura*`);
    try {
      const unido = unirClan(pj, id);
      return m.reply(`✅ Te uniste al clan *${unido.nombre}*.`);
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  if (accion === "salir") {
    try {
      salirClan(pj);
      return m.reply("👋 Saliste del clan.");
    } catch (e) {
      return m.reply(`❌ ${e.message}`);
    }
  }

  if (accion === "lista" || accion === "top") {
    const top = rankingClanes(5);
    if (!top.length) return m.reply("🏰 Todavía no hay clanes. ¡Crea el primero!");
    return m.reply(
      `╭─── ❖ 『 🏆 *TOP CLANES* 』 ❖\n` +
        top
          .map(
            (c, i) =>
              `│ ${i + 1}. *${c.nombre}* — ${numero(Math.round(c.poder))} poder (${c.miembros.length} miembros)\n│    ↳ *${prefix}rpgclan unirse ${c.id}*`
          )
          .join("\n") +
        `\n╰──────────────────────────❖`
    );
  }

  if (clan) {
    return m.reply(fichaClan(clan), { mentions: clan.lider ? [clan.lider] : [] });
  }

  const total = Object.keys(clanes()).length;
  return m.reply(
    `╭─── ❖ 『 🏰 *CLANES* 』 ❖\n` +
      `│ ✦ No estás en ningún clan.\n` +
      `│ 🏯 Clanes existentes: ${total}\n` +
      `├─── ❖ 『 🎮 *COMANDOS* 』 ❖\n` +
      `│ ◦ *${prefix}rpgclan crear Nombre* — cuesta ${numero(COSTO_CLAN)} oro\n` +
      `│ ◦ *${prefix}rpgclan unirse id* — entrar a un clan\n` +
      `│ ◦ *${prefix}rpgclan lista* — ver el ranking\n` +
      `│ ◦ *${prefix}rpgguerra id* — guerra contra otro clan\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
