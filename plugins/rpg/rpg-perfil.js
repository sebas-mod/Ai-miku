/**
 * Ficha del personaje RPG en tarjeta HTML animada.
 * Uso: .rpgperfil [@usuario]
 */
import { datosNivel, estadoRpg, getPersonaje } from "../../src/lib/rpg/store.js";
import { enviarHtml, htmlPerfil } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgperfil",
  alias: ["perfilrpg", "mipersonaje", "personaje"],
  category: "rpg",
  description: "Muestra tu ficha RPG: nivel, vida, maná, oro y banco",
  usage: ".rpgperfil [@usuario]",
  example: ".rpgperfil",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 4,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const prefix = ctx.prefix || m.prefix || ".";

  if (!estadoRpg(m.chat)) {
    return m.reply(
      `⛔ El RPG está desactivado en este chat.\n> Un administrador debe activarlo con *${prefix}rpgon*.`
    );
  }

  const objetivo = m.mentionedJid?.[0] || m.quoted?.sender || m.sender;
  const pj = getPersonaje(objetivo);

  if (!pj) {
    const propio = String(objetivo).split("@")[0].split(":")[0];
    return m.reply(
      `⚠️ ${
        objetivo === m.sender ? "Todavía no tienes personaje" : `@${propio} no tiene personaje`
      }.\n\n> Créalo con *${prefix}rpgregistro Nombre Clase*`,
      { mentions: [objetivo] }
    );
  }

  const n = datosNivel(pj);
  const enviado = await enviarHtml(sock, m, htmlPerfil(pj), "Perfil RPG");
  if (!enviado) {
    return m.reply(
      `👤 *${pj.nombre}* — Nivel ${n.nivel}\n` +
        `💰 Oro: ${pj.oro} | 🏦 Banco: ${pj.banco}\n` +
        `❤️ Vida: ${pj.hp}/${pj.hpMax} | 💙 Maná: ${pj.mana}/${pj.manaMax}`
    );
  }
}

export { pluginConfig as config, handler };
