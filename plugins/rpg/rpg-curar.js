/**
 * Curar la vida del personaje con una poción o pagando oro.
 * Uso: .rpgcurar [pocion|oro]
 */
import {
  buscarObjeto,
  curar,
  guardarRpg,
  numero,
  objeto as datosObjeto,
  quitarObjeto,
} from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgcurar",
  alias: ["curarrpg", "rpgsanar", "rpghospital"],
  category: "rpg",
  description: "Recupera vida usando pociones o pagando oro",
  usage: ".rpgcurar [pocion|oro]",
  example: ".rpgcurar pocion",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const args = (m.args || []).map((a) => String(a).trim().toLowerCase()).filter(Boolean);
  const que = args[0] || "";
  const faltante = Math.max(0, (Number(pj.hpMax) || 0) - (Number(pj.hp) || 0));

  if (que === "oro") {
    if (faltante <= 0) return m.reply("❤️ Tu vida ya está completa.");
    const costo = Math.max(50, faltante * 2);
    if ((Number(pj.oro) || 0) < costo) {
      return m.reply(
        `💸 Curarte cuesta *${numero(costo)}* oro y tienes *${numero(pj.oro)}*.\n> Usa una poción con *${prefix}rpgcurar pocion*.`
      );
    }
    pj.oro -= costo;
    curar(pj, faltante);
    guardarRpg();
    const html = htmlEscena({
      emoji: "💚",
      titulo: "Hospital de Miku",
      sub: pj.nombre,
      arte: "estrellas",
      texto: `Pagaste <b>${numero(costo)} oro</b> y recuperaste toda tu vida.`,
      etiquetas: [{ texto: `-${numero(costo)} oro`, tipo: "bad" }, { texto: `+${numero(faltante)} vida`, tipo: "ok" }],
      datos: [["Vida", `${pj.hp} / ${pj.hpMax}`], ["Oro", numero(pj.oro)]],
    });
    return enviarHtml(sock, m, html, "Hospital RPG");
  }

  if (que && que !== "pocion" && que !== "pocion_grande" && que !== "elixir") {
    return m.reply(`❌ No puedo curarte con eso.\n> Usa *${prefix}rpgcurar pocion* o *${prefix}rpgcurar oro*.`);
  }

  let id = que || null;
  if (!id) {
    id = ["elixir", "pocion_grande", "pocion"].find((x) => Number(pj.inventario?.[x]) > 0) || null;
  }

  if (!id || !(Number(pj.inventario?.[id]) > 0)) {
    return m.reply(
      `🎒 No tienes pociones.\n> Compra con *${prefix}rpgcomprar pocion*\n> O paga al hospital con *${prefix}rpgcurar oro*.`
    );
  }

  if (faltante <= 0) return m.reply("❤️ Tu vida ya está completa. Guarda la poción para después.");

  const o = datosObjeto(id);
  quitarObjeto(pj, id, 1);
  const recuperado = curar(pj, o.cura || 40);
  guardarRpg();

  const html = htmlEscena({
    emoji: o.emoji,
    titulo: `Usaste ${o.nombre}`,
    sub: pj.nombre,
    arte: "estrellas",
    texto: `Recuperaste <b>${numero(recuperado)}</b> de vida.`,
    etiquetas: [{ texto: `+${numero(recuperado)} vida`, tipo: "ok" }],
    datos: [["Vida", `${pj.hp} / ${pj.hpMax}`], ["Poción usada", o.nombre]],
  });
  return enviarHtml(sock, m, html, "Curación RPG");
}

export { pluginConfig as config, handler };
