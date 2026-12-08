/**
 * Publicar un objeto en el mercado entre jugadores.
 * Uso: .rpgvendermercado objeto cantidad precio
 */
import { buscarObjeto, numero, objeto as datosObjeto, publicarVenta } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgvendermercado",
  alias: ["vendermercado", "publicarventa", "rpgpublicar"],
  category: "rpg",
  description: "Pon objetos a la venta para otros jugadores",
  usage: ".rpgvendermercado <objeto> <cantidad> <precio>",
  example: ".rpgvendermercado hierro 5 500",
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

  const args = (m.args || []).map((a) => String(a).trim()).filter(Boolean);
  const id = buscarObjeto(args[0] || "");
  const cantidad = Math.floor(Number(String(args[1] || "1").replace(/[^\d]/g, "")) || 1);
  const precio = Math.floor(Number(String(args[2] || "").replace(/[^\d]/g, "")));

  if (!id) return m.reply(`❌ No encontré ese objeto.\n> Mira tu mochila con *${prefix}rpginventario*`);
  if (!precio || precio <= 0) {
    return m.reply(`❌ Indica un precio.\n> Ejemplo: *${prefix}rpgvendermercado ${id} ${cantidad} 500*`);
  }

  try {
    const pub = publicarVenta(pj, id, cantidad, precio);
    const o = datosObjeto(id);
    await m.react?.("🏪");
    return m.reply(
      `╭─── ❖ 『 🏪 *PUBLICADO* 』 ❖\n` +
        `│ ${o.emoji} *${o.nombre}* x${pub.cantidad}\n` +
        `│ 💰 Precio: *${numero(pub.precio)} oro*\n` +
        `│ 🆔 Código: *${pub.id}*\n` +
        `╰──────────────────────────❖\n` +
        `_Otros jugadores lo compran con *${prefix}rpgmercado*_`
    );
  } catch (e) {
    return m.reply(`❌ ${e.message}`);
  }
}

export { pluginConfig as config, handler };
