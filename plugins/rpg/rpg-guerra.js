/**
 * Guerra entre clanes.
 * Uso: .rpgguerra <id del clan rival>
 */
import {
  clanes,
  clanDe,
  guardarRpg,
  getPersonaje,
  numero,
  poderClan,
} from "../../src/lib/rpg/store.js";
import { aleatorio, personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgguerra",
  alias: ["guerraclanes", "guerradeclanes", "rpgwar"],
  category: "rpg",
  description: "Declara la guerra a otro clan y pelea por el poder",
  usage: ".rpgguerra <id del clan rival>",
  example: ".rpgguerra sakura",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

const ESPERA = 6 * 60 * 60 * 1000;

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  const mio = clanDe(pj);
  if (!mio) return m.reply(`🏰 Necesitas estar en un clan.\n> Mira con *${prefix}rpgclan*.`);
  if (mio.lider !== pj.jid) return m.reply("👑 Solo el líder del clan puede declarar la guerra.");

  const rivalId = (m.args?.[0] || "").toLowerCase();
  if (!rivalId) return m.reply(`❌ Indica el clan rival.\n> Ejemplo: *${prefix}rpgguerra sakura*`);

  const rival = clanes()[rivalId];
  if (!rival) return m.reply("❌ Ese clan no existe.");
  if (rival.id === mio.id) return m.reply("❌ No puedes declararte la guerra a ti mismo.");

  const faltaEspera = (Number(mio.ultimaGuerra) || 0) + ESPERA - Date.now();
  if (faltaEspera > 0) {
    const horas = Math.ceil(faltaEspera / 3600000);
    return m.reply(`⚔️ Tu clan está recuperándose.\n\n> Próxima guerra en *${horas} hora(s)*.`);
  }

  mio.ultimaGuerra = Date.now();
  mio.guerras = (Number(mio.guerras) || 0) + 1;
  rival.guerras = (Number(rival.guerras) || 0) + 1;

  const poderMio = poderClan(mio) + aleatorio(0, 100);
  const poderRival = poderClan(rival) + aleatorio(0, 100);
  const gano = poderMio >= poderRival;

  const premiar = (clan, oro) => {
    for (const jid of clan.miembros) {
      const quien = getPersonaje(jid);
      if (!quien) continue;
      quien.oro = Math.max(0, (Number(quien.oro) || 0) + oro);
    }
  };

  if (gano) {
    mio.victorias = (Number(mio.victorias) || 0) + 1;
    premiar(mio, 400);
  } else {
    rival.victorias = (Number(rival.victorias) || 0) + 1;
    premiar(rival, 400);
  }
  guardarRpg();

  const html = htmlEscena({
    emoji: gano ? "🏆" : "💀",
    titulo: "Guerra de clanes",
    sub: `${mio.nombre} vs ${rival.nombre}`,
    arte: gano ? "monedas" : "peligro",
    texto: gano
      ? `El clan <b>${mio.nombre}</b> venció a <b>${rival.nombre}</b>.`
      : `El clan <b>${rival.nombre}</b> venció a <b>${mio.nombre}</b>.`,
    etiquetas: [
      { texto: `Poder ${Math.round(poderMio)} vs ${Math.round(poderRival)}` },
      { texto: gano ? "Cada miembro +400 oro" : "Tu clan perdió el botín", tipo: gano ? "ok" : "bad" },
    ],
    datos: [["Tu clan", mio.nombre], ["Rival", rival.nombre]],
  });

  const enviado = await enviarHtml(sock, m, html, "Guerra de clanes");
  if (!enviado) {
    await m.reply(`${gano ? "🏆 Ganó" : "💀 Perdió"} el clan ${mio.nombre} contra ${rival.nombre}.`);
  }
}

export { pluginConfig as config, handler };
