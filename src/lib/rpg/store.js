/**
 * ✦ Ai Miku — Sistema RPG v2
 * Guarda los personajes en database/rpg_v2.json.
 * Es independiente del sistema RPG viejo: no toca los datos de usuario existentes.
 */
import fs from "node:fs";
import path from "node:path";

const CARPETA = path.join(process.cwd(), "database");
const ARCHIVO = path.join(CARPETA, "rpg_v2.json");
const VERSION = 2;

export const CLASES = {
  guerrero: {
    nombre: "Guerrero",
    emoji: "🛡️",
    hp: 140,
    mana: 40,
    oro: 500,
    descripcion: "Aguanta mucho daño y cobra más en trabajos pesados.",
  },
  mago: {
    nombre: "Mago",
    emoji: "🔮",
    hp: 100,
    mana: 140,
    oro: 550,
    descripcion: "Mucha maná para delitos arriesgados y bonus de EXP.",
  },
  arquero: {
    nombre: "Arquero",
    emoji: "🏹",
    hp: 120,
    mana: 80,
    oro: 600,
    descripcion: "Equilibrado: buen oro y menos probabilidad de fracasar.",
  },
  sanador: {
    nombre: "Sanador",
    emoji: "💚",
    hp: 130,
    mana: 110,
    oro: 450,
    descripcion: "Recupera vida más rápido y pierde menos al fallar.",
  },
};

export const TRABAJO_ESPERA = 5 * 60 * 1000;
export const CRIMEN_ESPERA = 10 * 60 * 1000;

let estado = null;
let guardadoPendiente = null;

function vacio() {
  return { version: VERSION, personajes: {}, ajustes: {} };
}

function cargar() {
  if (estado) return estado;
  try {
    if (fs.existsSync(ARCHIVO)) {
      const leido = JSON.parse(fs.readFileSync(ARCHIVO, "utf8"));
      estado = {
        version: VERSION,
        personajes: leido.personajes || {},
        ajustes: leido.ajustes || {},
      };
    } else {
      estado = vacio();
    }
  } catch {
    estado = vacio();
  }
  return estado;
}

function escribirAhora() {
  guardadoPendiente = null;
  try {
    fs.mkdirSync(CARPETA, { recursive: true });
    fs.writeFileSync(ARCHIVO, JSON.stringify(cargar(), null, 2));
  } catch (e) {
    console.error("[RPG] No se pudo guardar el archivo:", e.message);
  }
}

export function guardarRpg() {
  if (guardadoPendiente) return;
  guardadoPendiente = setTimeout(escribirAhora, 800);
  guardadoPendiente.unref?.();
}

export function clave(jid = "") {
  const numero = String(jid || "").split("@")[0].split(":")[0].replace(/\D/g, "");
  return numero ? `${numero}@s.whatsapp.net` : String(jid || "");
}

export function getPersonaje(jid) {
  const id = clave(jid);
  if (!id) return null;
  const pj = cargar().personajes[id] || null;
  return pj ? normalizar(pj) : null;
}

export function estaRegistrado(jid) {
  return Boolean(getPersonaje(jid));
}

export function listaPersonajes() {
  return Object.values(cargar().personajes);
}

function nuevoPersonaje(jid, nombre, claseKey) {
  const clase = CLASES[claseKey];
  return {
    jid: clave(jid),
    nombre,
    clase: claseKey,
    nivel: 1,
    exp: 0,
    hp: clase.hp,
    hpMax: clase.hp,
    mana: clase.mana,
    manaMax: clase.mana,
    oro: clase.oro,
    banco: 0,
    creado: Date.now(),
    ultimoTrabajo: 0,
    ultimoCrimen: 0,
    trabajos: 0,
    crimenes: 0,
    exitos: 0,
    fallos: 0,
  };
}

export function crearPersonaje(jid, nombre, claseKey) {
  const base = cargar();
  const id = clave(jid);
  if (!id) throw new Error("No se pudo identificar tu número de WhatsApp.");
  if (base.personajes[id]) throw new Error("Ya tienes un personaje creado.");
  const pj = nuevoPersonaje(id, nombre, claseKey);
  base.personajes[id] = pj;
  guardarRpg();
  return pj;
}

export function borrarPersonaje(jid) {
  const base = cargar();
  const id = clave(jid);
  if (!base.personajes[id]) return false;
  delete base.personajes[id];
  guardarRpg();
  return true;
}

export function expAcumulada(nivel) {
  const n = Math.max(1, Math.floor(Number(nivel) || 1));
  return (n - 1) * 120 + (80 * (n - 1) * (n - 2)) / 2;
}

export function nivelDesdeExp(exp) {
  const total = Math.max(0, Number(exp) || 0);
  let nivel = 1;
  while (nivel < 999 && total >= expAcumulada(nivel + 1)) nivel++;
  return nivel;
}

export function datosNivel(pj) {
  const nivel = nivelDesdeExp(pj.exp);
  const base = expAcumulada(nivel);
  const siguiente = expAcumulada(nivel + 1);
  const requerida = Math.max(1, siguiente - base);
  const enNivel = Math.max(0, pj.exp - base);
  return {
    nivel,
    expEnNivel: enNivel,
    expRequerida: requerida,
    pct: Math.min(100, Math.round((enNivel / requerida) * 100)),
  };
}

/** Suma EXP y sube de nivel cuando corresponde. */
export function agregarExp(pj, cantidad) {
  const antes = nivelDesdeExp(pj.exp);
  pj.exp = Math.max(0, (Number(pj.exp) || 0) + Math.max(0, Math.floor(Number(cantidad) || 0)));
  const despues = nivelDesdeExp(pj.exp);
  pj.nivel = despues;
  if (despues > antes) {
    pj.hpMax = 100 + (despues - 1) * 12;
    pj.manaMax = 50 + (despues - 1) * 10;
    pj.hp = pj.hpMax;
    pj.mana = pj.manaMax;
  }
  guardarRpg();
  return { subio: despues > antes, nivelAnterior: antes, nivel: despues };
}

export function estadoRpg(chat) {
  const ajustes = cargar().ajustes || {};
  return ajustes[chat]?.activo !== false;
}

export function setEstadoRpg(chat, activo) {
  const base = cargar();
  base.ajustes ||= {};
  base.ajustes[chat] = {
    ...(base.ajustes[chat] || {}),
    activo: Boolean(activo),
    cambiado: Date.now(),
  };
  guardarRpg();
  return Boolean(activo);
}

export function numero(valor) {
  return (Number(valor) || 0).toLocaleString("es-AR");
}

export function esperaRestante(ultimaVez, espera) {
  const falta = Number(ultimaVez || 0) + espera - Date.now();
  if (falta <= 0) return null;
  const minutos = Math.floor(falta / 60000);
  const segundos = Math.floor((falta % 60000) / 1000);
  return minutos > 0 ? `${minutos} min ${segundos} s` : `${segundos} s`;
}

// ─────────────────────────────────────────────
// Catálogo de objetos del RPG
// ─────────────────────────────────────────────
export const OBJETOS = {
  pocion: { nombre: "Poción", emoji: "🧪", tipo: "consumible", precio: 60, cura: 40, descripcion: "Recupera 40 de vida." },
  pocion_grande: { nombre: "Poción grande", emoji: "⚗️", tipo: "consumible", precio: 150, cura: 120, descripcion: "Recupera 120 de vida." },
  elixir: { nombre: "Elixir", emoji: "🍶", tipo: "consumible", precio: 450, cura: 9999, descripcion: "Cura toda la vida." },
  daga: { nombre: "Daga", emoji: "🔪", tipo: "arma", precio: 120, ataque: 8 },
  espada_madera: { nombre: "Espada de madera", emoji: "🗡️", tipo: "arma", precio: 200, ataque: 14 },
  espada_acero: { nombre: "Espada de acero", emoji: "⚔️", tipo: "arma", precio: 700, ataque: 30 },
  arco: { nombre: "Arco largo", emoji: "🏹", tipo: "arma", precio: 900, ataque: 34 },
  baston: { nombre: "Bastón mágico", emoji: "🔮", tipo: "arma", precio: 1100, ataque: 40 },
  katana: { nombre: "Katana", emoji: "🗡️", tipo: "arma", precio: 1500, ataque: 48 },
  armadura_cuero: { nombre: "Armadura de cuero", emoji: "🥼", tipo: "armadura", precio: 250, defensa: 6 },
  armadura_hierro: { nombre: "Armadura de hierro", emoji: "🛡️", tipo: "armadura", precio: 900, defensa: 16 },
  armadura_dorada: { nombre: "Armadura dorada", emoji: "🏵️", tipo: "armadura", precio: 2200, defensa: 30 },
  piedra: { nombre: "Piedra", emoji: "🪨", tipo: "material", precio: 15 },
  hierro: { nombre: "Hierro", emoji: "⛓️", tipo: "material", precio: 40 },
  madera: { nombre: "Madera", emoji: "🪵", tipo: "material", precio: 12 },
  cuerda: { nombre: "Cuerda", emoji: "🪢", tipo: "material", precio: 18 },
  cuero: { nombre: "Cuero", emoji: "🟫", tipo: "material", precio: 35 },
  pescado: { nombre: "Pescado", emoji: "🐟", tipo: "material", precio: 25 },
  planta: { nombre: "Planta medicinal", emoji: "🌿", tipo: "material", precio: 30 },
  gema: { nombre: "Gema", emoji: "💎", tipo: "material", precio: 180 },
};

export const normalizarTexto = (texto = "") =>
  String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

export function objeto(id) {
  const claveObjeto = normalizarTexto(id).replace(/\s+/g, "_");
  const base = OBJETOS[claveObjeto];
  return base ? { id: claveObjeto, ...base } : null;
}

export function buscarObjeto(texto) {
  const t = normalizarTexto(texto).replace(/\s+/g, "_");
  if (!t) return null;
  if (OBJETOS[t]) return t;
  const porNombre = Object.keys(OBJETOS).find((id) => normalizarTexto(OBJETOS[id].nombre).replace(/\s+/g, "_") === t);
  if (porNombre) return porNombre;
  return Object.keys(OBJETOS).find((id) => normalizarTexto(OBJETOS[id].nombre).includes(normalizarTexto(texto))) || null;
}

// ─────────────────────────────────────────────
// Normalización y ayudantes de personaje
// ─────────────────────────────────────────────
export function normalizar(pj) {
  if (!pj) return pj;
  pj.nivel = Math.max(1, Number(pj.nivel) || 1);
  pj.exp = Math.max(0, Number(pj.exp) || 0);
  pj.hpMax = Math.max(1, Number(pj.hpMax) || 100 + (pj.nivel - 1) * 12);
  pj.manaMax = Math.max(1, Number(pj.manaMax) || 50 + (pj.nivel - 1) * 10);
  pj.hp = pj.hp === undefined ? pj.hpMax : Math.max(0, Math.min(pj.hpMax, Number(pj.hp) || 0));
  pj.mana = pj.mana === undefined ? pj.manaMax : Math.max(0, Math.min(pj.manaMax, Number(pj.mana) || 0));
  pj.oro = Math.max(0, Number(pj.oro) || 0);
  pj.banco = Math.max(0, Number(pj.banco) || 0);
  pj.inventario ||= {};
  pj.enfriamientos ||= {};
  pj.arma ||= null;
  pj.armadura ||= null;
  pj.duelos = Math.max(0, Number(pj.duelos) || 0);
  pj.robo = Math.max(0, Number(pj.robo) || 0);
  return pj;
}

export function ataqueTotal(pj) {
  const arma = pj?.arma ? OBJETOS[pj.arma] : null;
  return 10 + Math.max(1, Number(pj?.nivel) || 1) * 2 + (Number(arma?.ataque) || 0);
}

export function defensaTotal(pj) {
  const armadura = pj?.armadura ? OBJETOS[pj.armadura] : null;
  return 2 + Math.floor(Math.max(1, Number(pj?.nivel) || 1) / 2) + (Number(armadura?.defensa) || 0);
}

export function darObjeto(pj, id, cantidad = 1) {
  pj.inventario ||= {};
  pj.inventario[id] = (Number(pj.inventario[id]) || 0) + Math.max(1, Math.floor(Number(cantidad) || 1));
  guardarRpg();
  return pj.inventario[id];
}

export function quitarObjeto(pj, id, cantidad = 1) {
  pj.inventario ||= {};
  const tiene = Number(pj.inventario[id]) || 0;
  const quitar = Math.max(1, Math.floor(Number(cantidad) || 1));
  if (tiene < quitar) return false;
  if (tiene === quitar) delete pj.inventario[id];
  else pj.inventario[id] = tiene - quitar;
  guardarRpg();
  return true;
}

export function curar(pj, cantidad) {
  const antes = pj.hp;
  pj.hp = Math.min(pj.hpMax, pj.hp + Math.max(0, Math.floor(Number(cantidad) || 0)));
  guardarRpg();
  return pj.hp - antes;
}

export function esperaDe(pj, claveEnfriamiento, esperaMs) {
  const ultimo = Number(pj?.enfriamientos?.[claveEnfriamiento]) || 0;
  const falta = ultimo + esperaMs - Date.now();
  return falta > 0 ? falta : 0;
}

export function marcarUso(pj, claveEnfriamiento) {
  pj.enfriamientos ||= {};
  pj.enfriamientos[claveEnfriamiento] = Date.now();
  guardarRpg();
}

export function textoEspera(ms) {
  const total = Math.ceil(ms / 1000);
  const minutos = Math.floor(total / 60);
  const segundos = total % 60;
  return minutos > 0 ? `${minutos} min ${segundos} s` : `${segundos} s`;
}

export function rankingRpg(limite = 10) {
  return listaPersonajes()
    .filter((pj) => pj && !pj.baneado)
    .sort((a, b) => (Number(b.oro) + Number(b.banco) || 0) - (Number(a.oro) + Number(a.banco) || 0) || Number(b.nivel || 0) - Number(a.nivel || 0))
    .slice(0, limite);
}

export { ARCHIVO as ARCHIVO_RPG };
