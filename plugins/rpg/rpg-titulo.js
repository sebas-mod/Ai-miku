/**
 * Títulos del personaje.
 * Uso: .rpgtitulo [id|quitar]
 */
import { titulosDisponibles, TITULOS, guardarRpg, normalizarTexto } from "../../src/lib/rpg/store.js";
import { personajeDe } from "../../src/lib/rpg/comun.js";

const pluginConfig = {
  name: "rpgtitulo",
  alias: ["titulo", "titulos", "rpgtitles"],
  category: "rpg",
  description: "Elige un título para mostrar en tu perfil RPG",
  usage: ".rpgtitulo <id|quitar>",
  example: ".rpgtitulo rico",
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

  const disponibles = titulosDisponibles(pj);
  const args = (m.args || []).map((a) => String(a).trim()).filter(Boolean);
  const elegido = normalizarTexto(args.join(" "));

  if (elegido === "quitar" || elegido === "ninguno") {
    pj.titulo = null;
    guardarRpg();
    return m.reply("✅ Quitaste tu título.");
  }

  if (elegido) {
    const titulo = disponibles.find((t) => t.id === elegido || normalizarTexto(t.nombre) === elegido);
    if (!titulo) return m.reply(`❌ No tienes ese título.\n> Mira los disponibles con *${prefix}rpgtitulo*.`);
    pj.titulo = titulo.id;
    guardarRpg();
    await m.react?.("🏷️");
    return m.reply(`✅ Ahora tu título es ${titulo.emoji} *${titulo.nombre}*.`);
  }

  const filas = disponibles
    .map((t) => `│ ${t.emoji} *${t.nombre}* — *${prefix}rpgtitulo ${t.id}*`)
    .join("\n");
  const bloqueados = TITULOS.filter((t) => !disponibles.includes(t)).map((t) => t.emoji + " " + t.nombre).join(" • ");

  return m.reply(
    `╭─── ❖ 『 🏷️ *TÍTULOS* 』 ❖\n` +
      `│ Actual: ${pj.titulo ? `*${pj.titulo}*` : "sin título"}\n` +
      `├─── ❖ 『 ✅ *DISPONIBLES* 』 ❖\n` +
      `${filas}\n` +
      `├─── ❖ 『 🔒 *BLOQUEADOS* 』 ❖\n` +
      `│ ${bloqueados || "ninguno"}\n` +
      `╰──────────────────────────❖\n` +
      `_Quita tu título con *${prefix}rpgtitulo quitar*_`
  );
}

export { pluginConfig as config, handler };
