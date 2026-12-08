/**
 * Ayudantes compartidos por los plugins RPG.
 */
import { energiaActual, estadoRpg, gastarEnergia, getPersonaje } from "./store.js";

export const aleatorio = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
export const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];
export const suerte = (probabilidad) => Math.random() < probabilidad;

export function prefijoDe(m, ctx) {
  return ctx?.prefix || m?.prefix || ".";
}

export function avisoApagado(prefix) {
  return `⛔ El RPG está desactivado en este chat.\n> Un administrador debe activarlo con *${prefix}rpgon*.`;
}

export function sinPersonaje(prefix) {
  return `⚠️ Primero crea tu personaje.\n> Escribe *${prefix}rpgregistro Nombre Clase*`;
}

/**
 * Devuelve { pj, prefix } o { falta, prefix } con el mensaje listo para responder.
 */
export function personajeDe(m, ctx, costoEnergia = 0) {
  const prefix = prefijoDe(m, ctx);
  if (!estadoRpg(m.chat)) return { falta: avisoApagado(prefix), prefix };
  const pj = getPersonaje(m.sender);
  if (!pj) return { falta: sinPersonaje(prefix), prefix };
  if (costoEnergia > 0) {
    const actual = energiaActual(pj);
    if (actual < costoEnergia) {
      return {
        falta:
          `🔋 No tienes energía suficiente (${actual}/${pj.energiaMax}).\n` +
          `> Se recupera 1 punto cada 90 segundos.\n> Mira tu energía con *${prefix}rpgenergia*.`,
        prefix,
      };
    }
    gastarEnergia(pj, costoEnergia);
  }
  return { pj, prefix };
}

export function esperaTexto(m, prefix, ms) {
  return `🕕 Todavía no puedes hacer eso.\n\n> Vuelve en *${ms}*.`;
}
