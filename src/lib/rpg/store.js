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
  return cargar().personajes[id] || null;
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

export { ARCHIVO as ARCHIVO_RPG };
