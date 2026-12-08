/**
 * Comprar una publicación del mercado.
 * Uso: .rpgcomprarmercado <código>
 */
import { OBJETOS, comprarPublicacion, numero } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgcomprarmercado",
  alias: ["comprarmercado", "rpgcomprar2", "rpgcomprarpub"],
  category: "rpg",
  description: "Compra un objeto publicado por otro jugador",
  usage: ".rpgcomprarmercado <código>",
  example: ".rpgcomprarmercado abc123",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const id = (m.args?.[0] || "").toLowerCase();
  if (!id) return m.reply(`❌ Escribe el código.\n> Mira el mercado con *${prefix}rpgmercado*`);

  const resultado = comprarPublicacion(pj, id);
  if (!resultado.ok) return m.reply(`❌ ${resultado.error}`);

  const p = resultado.publicacion;
  const o = OBJETOS[p.objeto] || { nombre: p.objeto, emoji: "📦" };
  await m.react?.("🛍️");

  return m.reply(
    `╭─── ❖ 『 🛍️ *COMPRA EN EL MERCADO* 』 ❖\n` +
      `│ ${o.emoji} *${o.nombre}* x${p.cantidad}\n` +
      `│ 👤 Vendedor: ${p.vendedorNombre}\n` +
      `│ 💰 Pagaste: *${numero(p.precio)} oro*\n` +
      `│ 💵 Te queda: *${numero(pj.oro)} oro*\n` +
      `╰──────────────────────────❖`
  );
}

export { pluginConfig as config, handler };
