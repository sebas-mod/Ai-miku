/**
 * Banco del RPG: depositar y retirar oro (escena HTML con camión animado).
 * Uso: .rpgbanco [depositar|retirar] <cantidad|todo>
 */
import {
  estadoRpg,
  getPersonaje,
  guardarRpg,
  numero,
} from "../../src/lib/rpg/store.js";
import { enviarHtml, htmlBanco } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgbanco",
  alias: ["bancorpg", "banco"],
  category: "rpg",
  description: "Deposita o retira oro de tu banco RPG",
  usage: ".rpgbanco depositar <cantidad>",
  example: ".rpgbanco depositar 500",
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
  const prefix = ctx.prefix || m.prefix || ".";

  if (!estadoRpg(m.chat)) {
    return m.reply(
      `⛔ El RPG está desactivado en este chat.\n> Un administrador debe activarlo con *${prefix}rpgon*.`
    );
  }

  const pj = getPersonaje(m.sender);
  if (!pj) {
    return m.reply(`⚠️ Primero crea tu personaje.\n> Escribe *${prefix}rpgregistro Nombre Clase*`);
  }

  const args = (m.args || []).map((a) => String(a).trim()).filter(Boolean);
  const accion = String(args[0] || "").toLowerCase();

  if (!["depositar", "retirar", "guardar", "sacar"].includes(accion)) {
    return enviarHtml(sock, m, htmlBanco(pj, "ver"), "Banco RPG");
  }

  const esDeposito = accion === "depositar" || accion === "guardar";
  const disponible = esDeposito ? Number(pj.oro) || 0 : Number(pj.banco) || 0;

  if (disponible <= 0) {
    return m.reply(
      esDeposito
        ? `🏦 No tienes oro en la cartera.\n> Trabaja con *${prefix}rpgtrabajar*.`
        : `🏦 Tu banco está vacío.\n> Deposita con *${prefix}rpgbanco depositar 500*.`
    );
  }

  const entrada = String(args[1] || "").toLowerCase();
  let monto = 0;

  if (entrada === "todo" || entrada === "all") {
    monto = disponible;
  } else {
    monto = Math.floor(Number(String(args[1] || "").replace(/[^\d]/g, "")));
  }

  if (!monto || monto <= 0) {
    return m.reply(
      `❌ Indica una cantidad válida.\n> Ejemplo: *${prefix}rpgbanco ${esDeposito ? "depositar" : "retirar"} 500*`
    );
  }

  if (monto > disponible) {
    return m.reply(
      `❌ No tienes suficiente ${esDeposito ? "oro en la cartera" : "oro en el banco"}.\n> Disponible: *${numero(disponible)}*`
    );
  }

  if (esDeposito) {
    pj.oro = (Number(pj.oro) || 0) - monto;
    pj.banco = (Number(pj.banco) || 0) + monto;
  } else {
    pj.banco = (Number(pj.banco) || 0) - monto;
    pj.oro = (Number(pj.oro) || 0) + monto;
  }
  guardarRpg();

  const enviado = await enviarHtml(
    sock,
    m,
    htmlBanco(pj, esDeposito ? "depositar" : "retirar", monto),
    "Banco RPG"
  );

  if (!enviado) {
    await m.reply(
      `🏦 ${esDeposito ? "Depositaste" : "Retiraste"} *${numero(monto)}* oro.\n` +
        `💰 Cartera: ${numero(pj.oro)} | 🏦 Banco: ${numero(pj.banco)}`
    );
  }
}

export { pluginConfig as config, handler };
