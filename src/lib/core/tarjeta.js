/**
 * ✦ Ai Miku — Textos de las tarjetas HTML (juegos y RPG).
 * Se cambian desde config.js → tarjetas { titulo, pieRpg }.
 */
import config from "../../../config.js";

const texto = (valor) => String(valor ?? "").trim();

/** Nombre que WhatsApp muestra arriba de cada juego/tarjeta. */
export function tituloTarjeta() {
  return texto(config.tarjetas?.titulo) || texto(config.bot?.name) || "Ai Miku";
}

/** Pie de las tarjetas del RPG ("✦ Ai Miku • Sistema RPG ✦"). */
export function pieTarjetaRpg() {
  return texto(config.tarjetas?.pieRpg) || `✦ ${tituloTarjeta()} • Sistema RPG ✦`;
}
