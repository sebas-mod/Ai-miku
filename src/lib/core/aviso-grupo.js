/**
 * Avisos de cambios en el grupo.
 * Muestran quién hizo la acción (etiqueta) y la hora.
 */
import moment from "moment-timezone";
import config from "../../../config.js";

const TZ = "America/Argentina/Buenos_Aires";

export function numeroDe(jid) {
  return String(jid || "")
    .split("@")[0]
    .split(":")[0];
}

export function autorDe(m) {
  const jid = String(m?.sender || "");
  if (!jid) return { texto: "Desconocido", mentions: [] };
  const nombre = String(m?.pushName || "").trim();
  return {
    texto: `@${numeroDe(jid)}${nombre ? ` (${nombre})` : ""}`,
    mentions: [jid],
  };
}

/**
 * Aviso de un comando que se activó o desactivó.
 * Devuelve { texto, mentions } para usar con m.reply(texto, { mentions }).
 */
export function avisoEstado(m, { comando, activo, grupo, detalle = "" }) {
  const autor = autorDe(m);
  const ahora = moment().tz(TZ);
  const lineas = [
    "╭─────「 ⚙️ *AJUSTE DE GRUPO* 」",
    "│",
    `│ ${activo ? "✅" : "❌"} Comando: *${comando}*`,
    `│ 🔔 Estado: *${activo ? "ACTIVADO" : "DESACTIVADO"}*`,
    `│ 👤 Por: ${autor.texto}`,
    `│ 🏘️ Grupo: *${grupo || "Grupo"}*`,
    `│ 🕒 Hora: ${ahora.format("HH:mm")}`,
    "╰───────────────",
  ];
  if (detalle) lineas.push("", `> ${detalle}`);
  lineas.push("", `> 🌸 _${config.bot?.name || "Miku"} registró este cambio._`);
  return { texto: lineas.join("\n"), mentions: autor.mentions };
}

/**
 * Aviso de un movimiento del grupo (cierre, apertura, foto, nombre...).
 * Devuelve { texto, mentions }.
 */
export function avisoAccion({
  grupo,
  accion,
  icono = "🔔",
  autorJid = "",
  autorNombre = "",
}) {
  const ahora = moment().tz(TZ);
  const numero = numeroDe(autorJid);
  const nombre = String(autorNombre || "").trim();
  let quien = "un administrador";
  if (numero) quien = nombre ? `@${numero} (${nombre})` : `@${numero}`;
  const texto = [
    `╭─────「 ${icono} *MOVIMIENTO DE GRUPO* 」`,
    "│",
    `│ ${accion}`,
    `│ 👤 Por: ${quien}`,
    `│ 🏘️ Grupo: *${grupo || "Grupo"}*`,
    `│ 🕒 Hora: ${ahora.format("HH:mm")}`,
    "╰───────────────",
    `> 🌸 _${config.bot?.name || "Miku"} lo registró automáticamente._`,
  ].join("\n");
  return { texto, mentions: numero && autorJid ? [autorJid] : [] };
}
