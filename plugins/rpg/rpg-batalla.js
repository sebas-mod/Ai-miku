/**
 * Batalla de mascotas contra otro jugador.
 * Uso: .rpgbatalla @usuario [apuesta]
 */
import { MASCOTAS, guardarRpg, getPersonaje, numero } from "../../src/lib/rpg/store.js";
import { aleatorio, personajeDe } from "../../src/lib/rpg/comun.js";
import { enviarHtml, htmlEscena } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgbatalla",
  alias: ["batallamascota", "rpgmascotapelea", "rpbmascota"],
  category: "rpg",
  description: "Pelea con tu mascota contra la mascota de otro jugador",
  usage: ".rpgbatalla <@usuario> [apuesta]",
  example: ".rpgbatalla @5491100000002 200",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const { pj, falta, prefix } = personajeDe(m, ctx);
  if (falta) return m.reply(falta);

  if (!pj.mascota) {
    return m.reply(`🐾 Necesitas una mascota.\n> Adopta una con *${prefix}rpgmascota*.`);
  }

  const rivalJid = m.mentionedJid?.[0] || m.quoted?.sender;
  if (!rivalJid) return m.reply(`❌ Menciona a otro jugador con mascota.\n> Ejemplo: *${prefix}rpgbatalla @usuario 200*`);

  const rival = getPersonaje(rivalJid);
  if (!rival) return m.reply("❌ Esa persona no tiene personaje RPG.");
  if (rival.jid === pj.jid) return m.reply("❌ Tu mascota no puede pelear contra sí misma.");
  if (!rival.mascota) return m.reply("❌ Esa persona no tiene mascota.");

  const apuesta = Math.floor(
    Number(String((m.args || []).find((a) => /\d/.test(String(a))) || "0").replace(/[^\d]/g, ""))
  );

  if (apuesta > 0) {
    if (apuesta > (Number(pj.oro) || 0)) return m.reply(`❌ No tienes *${numero(apuesta)}* oro.`);
    if (apuesta > (Number(rival.oro) || 0)) return m.reply(`❌ Tu rival no tiene *${numero(apuesta)}* oro.`);
  }

  const baseA = MASCOTAS[pj.mascota.tipo] || { bono: 0 };
  const baseB = MASCOTAS[rival.mascota.tipo] || { bono: 0 };
  const poderA = (Number(pj.mascota.nivel) || 1) * 12 + baseA.bono + aleatorio(0, 20);
  const poderB = (Number(rival.mascota.nivel) || 1) * 12 + baseB.bono + aleatorio(0, 20);
  const gano = poderA >= poderB;

  let etiquetas = [];
  if (gano) {
    pj.mascota.exp = (Number(pj.mascota.exp) || 0) + 15;
    if (pj.mascota.exp >= 100) {
      pj.mascota.exp -= 100;
      pj.mascota.nivel = (Number(pj.mascota.nivel) || 1) + 1;
    }
    if (apuesta > 0) {
      pj.oro = (Number(pj.oro) || 0) + apuesta;
      rival.oro = Math.max(0, (Number(rival.oro) || 0) - apuesta);
    }
    etiquetas = [{ texto: "¡Victoria!", tipo: "ok" }, ...(apuesta ? [{ texto: `+${numero(apuesta)} oro`, tipo: "ok" }] : [])];
  } else {
    rival.mascota.exp = (Number(rival.mascota.exp) || 0) + 15;
    if (rival.mascota.exp >= 100) {
      rival.mascota.exp -= 100;
      rival.mascota.nivel = (Number(rival.mascota.nivel) || 1) + 1;
    }
    if (apuesta > 0) {
      pj.oro = Math.max(0, (Number(pj.oro) || 0) - apuesta);
      rival.oro = (Number(rival.oro) || 0) + apuesta;
    }
    etiquetas = [{ texto: "Derrota", tipo: "bad" }, ...(apuesta ? [{ texto: `-${numero(apuesta)} oro`, tipo: "bad" }] : [])];
  }
  guardarRpg();

  const html = htmlEscena({
    emoji: "🐾",
    titulo: "Batalla de mascotas",
    sub: `${pj.mascota.nombre} vs ${rival.mascota.nombre}`,
    arte: gano ? "monedas" : "peligro",
    texto: gano
      ? `La mascota de <b>${rival.nombre}</b> huyó de la pelea.`
      : `Tu mascota perdió contra la de <b>${rival.nombre}</b>.`,
    etiquetas,
    datos: [["Poder", `${Math.round(poderA)} vs ${Math.round(poderB)}`], ["Tu oro", numero(pj.oro)]],
  });

  const enviado = await enviarHtml(sock, m, html, "Batalla de mascotas");
  if (!enviado) await m.reply(`${gano ? "🏆 Ganó" : "💀 Perdió"} tu mascota ${pj.mascota.nombre}.`);
}

export { pluginConfig as config, handler };
