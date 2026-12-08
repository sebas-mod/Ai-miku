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

function nuevoPersonaje(jid, nombre, claseKey, edad = 0) {
  const clase = CLASES[claseKey];
  return {
    jid: clave(jid),
    nombre,
    edad: Math.max(0, Math.floor(Number(edad) || 0)),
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

export function crearPersonaje(jid, nombre, claseKey, edad = 0) {
  const base = cargar();
  const id = clave(jid);
  if (!id) throw new Error("No se pudo identificar tu número de WhatsApp.");
  if (base.personajes[id]) throw new Error("Ya tienes un personaje creado.");
  const pj = nuevoPersonaje(id, nombre, claseKey, edad);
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
  pj.edad = Math.max(0, Number(pj.edad) || 0);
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
  pj.mascota ||= null;
  pj.logros ||= {};
  pj.titulo ||= null;
  pj.casa ||= null;
  pj.granja ||= null;
  pj.deuda ||= null;
  pj.carcelHasta = Math.max(0, Number(pj.carcelHasta) || 0);
  pj.clan ||= null;
  pj.energiaMax = Math.max(50, Number(pj.energiaMax) || ENERGIA_MAX);
  pj.energia = pj.energia === undefined ? pj.energiaMax : Math.max(0, Math.min(pj.energiaMax, Number(pj.energia) || 0));
  pj.ultimaEnergia ||= Date.now();
  return pj;
}

export const ENERGIA_MAX = 200;
export const ENERGIA_REGEN_MS = 90 * 1000;

export function energiaActual(pj) {
  normalizar(pj);
  const ganada = Math.floor((Date.now() - (Number(pj.ultimaEnergia) || Date.now())) / ENERGIA_REGEN_MS);
  if (ganada > 0) {
    pj.energia = Math.min(pj.energiaMax, (Number(pj.energia) || 0) + ganada);
    pj.ultimaEnergia = (Number(pj.ultimaEnergia) || Date.now()) + ganada * ENERGIA_REGEN_MS;
  }
  return Number(pj.energia) || 0;
}

export function gastarEnergia(pj, cantidad) {
  const actual = energiaActual(pj);
  if (actual < cantidad) return false;
  pj.energia = actual - cantidad;
  pj.ultimaEnergia = Date.now();
  guardarRpg();
  return true;
}

// ─────────────────────────────────────────────
// Logros y títulos
// ─────────────────────────────────────────────
export const LOGROS = [
  { id: "primer_trabajo", nombre: "Primer sueldo", emoji: "💼", descripcion: "Trabaja 1 vez", premio: 200, listo: (pj) => (Number(pj.trabajos) || 0) >= 1 },
  { id: "trabajador", nombre: "Trabajador", emoji: "🛠️", descripcion: "Trabaja 10 veces", premio: 800, listo: (pj) => (Number(pj.trabajos) || 0) >= 10 },
  { id: "criminal", nombre: "Criminal", emoji: "🕶️", descripcion: "Comete 5 crímenes", premio: 700, listo: (pj) => (Number(pj.crimenes) || 0) >= 5 },
  { id: "duelista", nombre: "Duelista", emoji: "⚔️", descripcion: "Pelea 5 duelos", premio: 900, listo: (pj) => (Number(pj.duelos) || 0) >= 5 },
  { id: "ladron", nombre: "Ladrón", emoji: "🥷", descripcion: "Roba 5 veces", premio: 900, listo: (pj) => (Number(pj.robo) || 0) >= 5 },
  { id: "nivel5", nombre: "Aventurero", emoji: "⭐", descripcion: "Llega al nivel 5", premio: 1000, listo: (pj) => (Number(pj.nivel) || 1) >= 5 },
  { id: "nivel10", nombre: "Veterano", emoji: "🌟", descripcion: "Llega al nivel 10", premio: 3000, listo: (pj) => (Number(pj.nivel) || 1) >= 10 },
  { id: "rico", nombre: "Rico", emoji: "💰", descripcion: "Junta 50.000 de oro", premio: 2000, listo: (pj) => (Number(pj.oro) || 0) + (Number(pj.banco) || 0) >= 50000 },
  { id: "millonario", nombre: "Millonario", emoji: "🏦", descripcion: "Junta 250.000 de oro", premio: 10000, listo: (pj) => (Number(pj.oro) || 0) + (Number(pj.banco) || 0) >= 250000 },
  { id: "mascota", nombre: "Amigo fiel", emoji: "🐾", descripcion: "Adopta una mascota", premio: 500, listo: (pj) => Boolean(pj.mascota) },
  { id: "clanero", nombre: "Clanero", emoji: "🏰", descripcion: "Únete a un clan", premio: 500, listo: (pj) => Boolean(pj.clan) },
  { id: "propietario", nombre: "Propietario", emoji: "🏠", descripcion: "Compra una casa", premio: 1000, listo: (pj) => Boolean(pj.casa) },
  { id: "granjero", nombre: "Granjero", emoji: "🌾", descripcion: "Cosecha 3 veces", premio: 600, listo: (pj) => (Number(pj.cosechas) || 0) >= 3 },
];

export function revisarLogros(pj) {
  normalizar(pj);
  const nuevos = [];
  for (const logro of LOGROS) {
    if (pj.logros[logro.id]) continue;
    if (!logro.listo(pj)) continue;
    pj.logros[logro.id] = Date.now();
    pj.oro = (Number(pj.oro) || 0) + logro.premio;
    nuevos.push(logro);
  }
  if (nuevos.length) guardarRpg();
  return nuevos;
}

export const TITULOS = [
  { id: "novato", nombre: "Novato", emoji: "🌱", requisito: () => true },
  { id: "trabajador", nombre: "Trabajador", emoji: "🛠️", requisito: (pj) => (Number(pj.trabajos) || 0) >= 10 },
  { id: "duelista", nombre: "Duelista", emoji: "⚔️", requisito: (pj) => (Number(pj.duelos) || 0) >= 5 },
  { id: "ladron", nombre: "Sombra", emoji: "🥷", requisito: (pj) => (Number(pj.robo) || 0) >= 5 },
  { id: "rico", nombre: "Magnate", emoji: "💰", requisito: (pj) => (Number(pj.oro) || 0) + (Number(pj.banco) || 0) >= 50000 },
  { id: "veterano", nombre: "Veterano", emoji: "🌟", requisito: (pj) => (Number(pj.nivel) || 1) >= 10 },
  { id: "clanero", nombre: "Señor del clan", emoji: "🏰", requisito: (pj) => Boolean(pj.clan) },
  { id: "amigo", nombre: "Amigo de los animales", emoji: "🐾", requisito: (pj) => Boolean(pj.mascota) },
  { id: "granjero", nombre: "Granjero", emoji: "🌾", requisito: (pj) => (Number(pj.cosechas) || 0) >= 3 },
];

export function titulosDisponibles(pj) {
  return TITULOS.filter((t) => {
    try {
      return t.requisito(pj);
    } catch {
      return false;
    }
  });
}

// ─────────────────────────────────────────────
// Mascotas
// ─────────────────────────────────────────────
export const MASCOTAS = {
  gato: { nombre: "Gato", emoji: "🐱", precio: 1500, bono: 4 },
  zorro: { nombre: "Zorro", emoji: "🦊", precio: 3000, bono: 8 },
  lobo: { nombre: "Lobo", emoji: "🐺", precio: 6000, bono: 14 },
  dragon: { nombre: "Dragón", emoji: "🐉", precio: 15000, bono: 25 },
  fenix: { nombre: "Fénix", emoji: "🔥", precio: 30000, bono: 40 },
};

export function crearMascota(pj, tipo, nombre) {
  const base = MASCOTAS[tipo];
  if (!base) throw new Error("Esa mascota no existe.");
  if (pj.mascota) throw new Error("Ya tienes una mascota.");
  pj.mascota = { tipo, nombre: nombre || base.nombre, nivel: 1, exp: 0, hambre: 60, ultimaComida: 0 };
  guardarRpg();
  return pj.mascota;
}

export function alimentarMascota(pj, cantidad) {
  if (!pj.mascota) return null;
  pj.mascota.hambre = Math.min(100, (Number(pj.mascota.hambre) || 0) + cantidad);
  pj.mascota.ultimaComida = Date.now();
  pj.mascota.exp = (Number(pj.mascota.exp) || 0) + Math.round(cantidad / 4);
  if (pj.mascota.exp >= 100) {
    pj.mascota.exp -= 100;
    pj.mascota.nivel = (Number(pj.mascota.nivel) || 1) + 1;
  }
  guardarRpg();
  return pj.mascota;
}

// ─────────────────────────────────────────────
// Crafteo
// ─────────────────────────────────────────────
export const RECETAS = [
  { id: "daga", resultado: "daga", cantidad: 1, oro: 40, necesarios: { hierro: 1, madera: 1, cuerda: 1 } },
  { id: "espada_madera", resultado: "espada_madera", cantidad: 1, oro: 50, necesarios: { madera: 2, cuerda: 1 } },
  { id: "espada_acero", resultado: "espada_acero", cantidad: 1, oro: 150, necesarios: { hierro: 3, madera: 1 } },
  { id: "armadura_cuero", resultado: "armadura_cuero", cantidad: 1, oro: 120, necesarios: { cuero: 3, cuerda: 2 } },
  { id: "armadura_hierro", resultado: "armadura_hierro", cantidad: 1, oro: 300, necesarios: { hierro: 4, cuero: 1 } },
  { id: "pocion", resultado: "pocion", cantidad: 2, oro: 20, necesarios: { planta: 2 } },
  { id: "pocion_grande", resultado: "pocion_grande", cantidad: 1, oro: 60, necesarios: { planta: 3, pescado: 1 } },
  { id: "elixir", resultado: "elixir", cantidad: 1, oro: 200, necesarios: { planta: 4, gema: 1 } },
];

// ─────────────────────────────────────────────
// Clanes
// ─────────────────────────────────────────────
export const COSTO_CLAN = 10000;
export const MAX_CLAN = 20;

export function clanes() {
  const base = cargar();
  base.clanes ||= {};
  return base.clanes;
}

export function clanDe(pj) {
  if (!pj?.clan) return null;
  return clanes()[pj.clan] || null;
}

export function crearClan(pj, nombre) {
  const base = clanes();
  if (pj.clan) throw new Error("Ya estás en un clan.");
  if ((Number(pj.oro) || 0) < COSTO_CLAN) throw new Error(`Crear un clan cuesta ${COSTO_CLAN.toLocaleString("es-AR")} oro.`);
  const id = normalizarTexto(nombre).replace(/[^a-z0-9]/g, "").slice(0, 16) || `clan${Object.keys(base).length + 1}`;
  if (base[id]) throw new Error("Ese nombre de clan ya existe.");
  base[id] = { id, nombre: String(nombre).slice(0, 20), lider: pj.jid, miembros: [pj.jid], creado: Date.now(), guerras: 0, victorias: 0, ultimaGuerra: 0 };
  pj.clan = id;
  pj.oro -= COSTO_CLAN;
  guardarRpg();
  return base[id];
}

export function unirClan(pj, id) {
  const base = clanes();
  const clan = base[id];
  if (!clan) throw new Error("Ese clan no existe.");
  if (pj.clan) throw new Error("Ya estás en un clan.");
  if (clan.miembros.length >= MAX_CLAN) throw new Error("El clan está lleno.");
  clan.miembros.push(pj.jid);
  pj.clan = id;
  guardarRpg();
  return clan;
}

export function salirClan(pj) {
  const clan = clanDe(pj);
  if (!clan) throw new Error("No estás en ningún clan.");
  clan.miembros = clan.miembros.filter((m) => m !== pj.jid);
  pj.clan = null;
  if (clan.lider === pj.jid) {
    clan.lider = clan.miembros[0] || null;
    if (!clan.miembros.length) delete clanes()[clan.id];
  }
  guardarRpg();
  return true;
}

export function poderClan(clan) {
  const personajes = cargar().personajes;
  return (clan?.miembros || []).reduce((total, jid) => {
    const pj = personajes[jid] || {};
    return total + (Number(pj.nivel) || 1) * 10 + (Number(pj.oro) || 0) / 100;
  }, 0);
}

export function rankingClanes(limite = 10) {
  return Object.values(clanes())
    .map((clan) => ({ ...clan, poder: poderClan(clan), total: clan.miembros.length }))
    .sort((a, b) => b.poder - a.poder)
    .slice(0, limite);
}

// ─────────────────────────────────────────────
// Mercado entre jugadores
// ─────────────────────────────────────────────
export function mercado() {
  const base = cargar();
  base.mercado ||= [];
  return base.mercado;
}

export function publicarVenta(pj, objetoId, cantidad, precio) {
  const o = OBJETOS[objetoId];
  if (!o) throw new Error("Ese objeto no existe.");
  const tiene = Number(pj.inventario?.[objetoId]) || 0;
  if (tiene < cantidad) throw new Error("No tienes suficientes objetos.");
  quitarObjeto(pj, objetoId, cantidad);
  const publicacion = {
    id: `${Date.now().toString(36)}${Math.floor(Math.random() * 99)}`,
    vendedor: pj.jid,
    vendedorNombre: pj.nombre,
    objeto: objetoId,
    cantidad,
    precio: Math.max(1, Math.floor(precio)),
    fecha: Date.now(),
  };
  mercado().push(publicacion);
  guardarRpg();
  return publicacion;
}

export function comprarPublicacion(comprador, id) {
  const lista = mercado();
  const pub = lista.find((p) => p.id === id);
  if (!pub) return { ok: false, error: "Esa publicación ya no existe." };
  if (pub.vendedor === comprador.jid) return { ok: false, error: "No puedes comprar tu propia publicación." };
  if ((Number(comprador.oro) || 0) < pub.precio) return { ok: false, error: "No tienes suficiente oro." };
  const vendedor = cargar().personajes[pub.vendedor];
  comprador.oro = (Number(comprador.oro) || 0) - pub.precio;
  darObjeto(comprador, pub.objeto, pub.cantidad);
  if (vendedor) {
    vendedor.oro = (Number(vendedor.oro) || 0) + pub.precio;
  }
  const indice = lista.indexOf(pub);
  lista.splice(indice, 1);
  guardarRpg();
  return { ok: true, publicacion: pub };
}

// ─────────────────────────────────────────────
// Jefe mundial
// ─────────────────────────────────────────────
export const JEFES = [
  { nombre: "Hidra de sakura", emoji: "🐍", hp: 4000, premio: 4000 },
  { nombre: "Titán de obsidiana", emoji: "🗿", hp: 6000, premio: 6000 },
  { nombre: "Dragón milenario", emoji: "🐉", hp: 9000, premio: 9000 },
];

export function jefeActual() {
  const base = cargar();
  const ahora = Date.now();
  if (!base.jefe || base.jefe.hp <= 0 || ahora > base.jefe.hasta) {
    const modelo = JEFES[Math.floor(Math.random() * JEFES.length)];
    base.jefe = {
      ...modelo,
      hpMax: modelo.hp,
      hasta: ahora + 2 * 60 * 60 * 1000,
      participantes: {},
      creado: ahora,
    };
    guardarRpg();
  }
  return base.jefe;
}

export function atacarJefe(pj, dano) {
  const jefe = jefeActual();
  pj.jefeGolpes ||= 0;
  pj.jefeGolpes += 1;
  jefe.hp = Math.max(0, jefe.hp - dano);
  jefe.participantes[pj.jid] = (Number(jefe.participantes[pj.jid]) || 0) + dano;
  let premio = null;
  if (jefe.hp <= 0) {
    const orden = Object.entries(jefe.participantes).sort((a, b) => b[1] - a[1]);
    const personajes = cargar().personajes;
    orden.forEach(([jid, puntos], i) => {
      const quien = personajes[jid];
      if (!quien) return;
      const oro = i === 0 ? jefe.premio : Math.max(200, Math.round(jefe.premio * 0.15));
      quien.oro = (Number(quien.oro) || 0) + oro;
      if (i === 0) darObjeto(quien, "gema", 3);
    });
    premio = { ganador: orden[0]?.[0] || null, reparto: orden.slice(0, 3) };
    const base = cargar();
    base.jefe = null;
  }
  guardarRpg();
  return { jefe, premio, puntos: dano };
}

// ─────────────────────────────────────────────
// Torneo PvP
// ─────────────────────────────────────────────
export const COSTO_TORNEO = 1000;

export function torneo() {
  const base = cargar();
  base.torneo ||= { inscritos: [], premio: 0, abierto: true };
  return base.torneo;
}

export function inscribirTorneo(pj) {
  const t = torneo();
  if (!t.abierto) throw new Error("El torneo está cerrado, espera al próximo.");
  if (t.inscritos.some((i) => i.jid === pj.jid)) throw new Error("Ya estás inscrito.");
  if ((Number(pj.oro) || 0) < COSTO_TORNEO) throw new Error(`La inscripción cuesta ${COSTO_TORNEO} oro.`);
  pj.oro -= COSTO_TORNEO;
  t.inscritos.push({ jid: pj.jid, nombre: pj.nombre, nivel: pj.nivel });
  t.premio += COSTO_TORNEO;
  guardarRpg();
  return t;
}

// ─────────────────────────────────────────────
// Casa y granja
// ─────────────────────────────────────────────
export const CASA_NIVELES = [
  { nivel: 1, nombre: "Cabaña", emoji: "🏡", costo: 5000, renta: 250, horas: 8 },
  { nivel: 2, nombre: "Casa", emoji: "🏠", costo: 15000, renta: 700, horas: 8 },
  { nivel: 3, nombre: "Mansión", emoji: "🏰", costo: 40000, renta: 1500, horas: 8 },
];

export function comprarCasa(pj) {
  const siguiente = pj.casa ? (Number(pj.casa.nivel) || 1) + 1 : 1;
  const modelo = CASA_NIVELES.find((c) => c.nivel === siguiente);
  if (!modelo) throw new Error("Ya tienes la casa más grande.");
  if ((Number(pj.oro) || 0) < modelo.costo) throw new Error(`Necesitas ${modelo.costo.toLocaleString("es-AR")} oro.`);
  pj.oro -= modelo.costo;
  pj.casa = { nivel: modelo.nivel, ultimaCobranza: Date.now() };
  guardarRpg();
  return modelo;
}

export function cobrarCasa(pj) {
  if (!pj.casa) throw new Error("No tienes casa. Compra una con .rpgcasa comprar");
  const modelo = CASA_NIVELES.find((c) => c.nivel === Number(pj.casa.nivel)) || CASA_NIVELES[0];
  const espera = modelo.horas * 60 * 60 * 1000;
  const falta = (Number(pj.casa.ultimaCobranza) || 0) + espera - Date.now();
  if (falta > 0) return { falta, modelo };
  pj.casa.ultimaCobranza = Date.now();
  pj.oro = (Number(pj.oro) || 0) + modelo.renta;
  guardarRpg();
  return { renta: modelo.renta, modelo };
}

export const CULTIVOS = [
  { id: "planta", nombre: "Plantas medicinales", emoji: "🌿", costo: 80, minutos: 10, cantidad: 3 },
  { id: "madera", nombre: "Árboles de madera", emoji: "🌳", costo: 120, minutos: 15, cantidad: 3 },
  { id: "gema", nombre: "Cristal de gema", emoji: "💎", costo: 400, minutos: 30, cantidad: 1 },
];

export function sembrar(pj, cultivoId) {
  const cultivo = CULTIVOS.find((c) => c.id === cultivoId);
  if (!cultivo) throw new Error("Ese cultivo no existe.");
  if (pj.granja?.plantado) throw new Error("Tu parcela ya está ocupada. Cosecha primero.");
  if ((Number(pj.oro) || 0) < cultivo.costo) throw new Error(`Sembrar cuesta ${cultivo.costo} oro.`);
  pj.oro -= cultivo.costo;
  pj.granja = { cultivo: cultivo.id, plantado: Date.now(), listoEn: Date.now() + cultivo.minutos * 60 * 1000 };
  guardarRpg();
  return cultivo;
}

export function cosechar(pj) {
  if (!pj.granja?.plantado) throw new Error("No has sembrado nada.");
  const cultivo = CULTIVOS.find((c) => c.id === pj.granja.cultivo) || CULTIVOS[0];
  if (Date.now() < pj.granja.listoEn) return { falta: pj.granja.listoEn - Date.now(), cultivo };
  darObjeto(pj, cultivo.id, cultivo.cantidad);
  pj.cosechas = (Number(pj.cosechas) || 0) + 1;
  agregarExp(pj, 25);
  pj.granja = null;
  guardarRpg();
  return { cultivo };
}

// ─────────────────────────────────────────────
// Préstamos y cárcel
// ─────────────────────────────────────────────
export const PRESTAMO_MAX = 5000;
export const INTERES_PRESTAMO = 1.25;

export function pedirPrestamo(pj, monto) {
  const cantidad = Math.max(100, Math.min(PRESTAMO_MAX, Math.floor(Number(monto) || 0)));
  if (pj.deuda && pj.deuda.monto > 0) throw new Error("Ya tienes una deuda pendiente.");
  pj.oro = (Number(pj.oro) || 0) + cantidad;
  pj.deuda = { monto: Math.round(cantidad * INTERES_PRESTAMO), creada: Date.now() };
  guardarRpg();
  return pj.deuda;
}

export function pagarPrestamo(pj) {
  if (!pj.deuda || pj.deuda.monto <= 0) throw new Error("No tienes deudas.");
  const debe = Math.round(pj.deuda.monto);
  if ((Number(pj.oro) || 0) < debe) throw new Error(`Debes ${debe} oro y tienes ${pj.oro}.`);
  pj.oro -= debe;
  pj.deuda = null;
  guardarRpg();
  return debe;
}

export function carcelRestante(pj) {
  const falta = (Number(pj?.carcelHasta) || 0) - Date.now();
  return falta > 0 ? falta : 0;
}

export function encarcelar(pj, minutos) {
  pj.carcelHasta = Date.now() + minutos * 60 * 1000;
  guardarRpg();
  return pj.carcelHasta;
}

export function pagarFianza(pj) {
  const falta = carcelRestante(pj);
  if (!falta) throw new Error("No estás en la cárcel.");
  const costo = Math.max(100, Math.ceil(falta / 60000) * 40);
  if ((Number(pj.oro) || 0) < costo) throw new Error(`La fianza cuesta ${costo} oro.`);
  pj.oro -= costo;
  pj.carcelHasta = 0;
  guardarRpg();
  return costo;
}

// ─────────────────────────────────────────────
// Eventos de temporada
// ─────────────────────────────────────────────
export function eventoActual(fecha = new Date()) {
  const mes = fecha.getMonth();
  if (mes === 2 || mes === 3) return { id: "sakura", nombre: "Festival de Sakura", emoji: "🌸", objetos: ["planta", "gema"] };
  if (mes === 5 || mes === 6) return { id: "verano", nombre: "Verano en el puerto", emoji: "🌊", objetos: ["pescado", "cuerda"] };
  if (mes === 9) return { id: "halloween", nombre: "Noche de brujas", emoji: "🎃", objetos: ["pocion", "gema"] };
  if (mes === 11) return { id: "navidad", nombre: "Navidad de Miku", emoji: "🎄", objetos: ["pocion_grande", "gema"] };
  return { id: "comun", nombre: "Días tranquilos", emoji: "🍃", objetos: ["planta", "piedra"] };
}

export function reclamarEvento(pj) {
  const evento = eventoActual();
  pj.eventoReclamado ||= 0;
  if (Date.now() - Number(pj.eventoReclamado) < 24 * 60 * 60 * 1000) {
    return { falta: 24 * 60 * 60 * 1000 - (Date.now() - Number(pj.eventoReclamado)) };
  }
  pj.eventoReclamado = Date.now();
  const oro = 400 + (Number(pj.nivel) || 1) * 30;
  pj.oro = (Number(pj.oro) || 0) + oro;
  const regalo = evento.objetos[Math.floor(Math.random() * evento.objetos.length)];
  darObjeto(pj, regalo, 1);
  guardarRpg();
  return { evento, oro, regalo };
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
