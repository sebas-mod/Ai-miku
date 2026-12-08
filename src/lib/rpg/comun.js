/**
 * Ayudantes compartidos por los plugins RPG.
 */
import { estadoRpg, getPersonaje } from "./store.js";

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
export function personajeDe(m, ctx) {
  const prefix = prefijoDe(m, ctx);
  if (!estadoRpg(m.chat)) return { falta: avisoApagado(prefix), prefix };
  const pj = getPersonaje(m.sender);
  if (!pj) return { falta: sinPersonaje(prefix), prefix };
  return { pj, prefix };
}

export function esperaTexto(m, prefix, ms) {
  return `🕕 Todavía no puedes hacer eso.\n\n> Vuelve en *${ms}*.`;
}
