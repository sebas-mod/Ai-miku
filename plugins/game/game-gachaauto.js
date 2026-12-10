/**
 * Gacha de autos para Ai Miku.
 * Uso: .gachaauto            -> tira un auto aleatorio
 *      .gachaauto garage     -> mira los autos que ya tienes
 */
import fs from "node:fs";
import path from "node:path";

const pluginConfig = {
  name: "gachaauto",
  alias: ["gachacarro", "autogacha", "carrogacha"],
  category: "game",
  description: "Gacha de autos: tira y gana un carro de colección según su rareza",
  usage: ".gachaauto [garage]",
  example: ".gachaauto",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 1,
  isEnabled: true,
};

const RAREZAS = {
  comun: { nombre: "Común", emoji: "⚪", probabilidad: 50 },
  raro: { nombre: "Raro", emoji: "🔵", probabilidad: 27 },
  epico: { nombre: "Épico", emoji: "🟣", probabilidad: 15 },
  legendario: { nombre: "Legendario", emoji: "🟡", probabilidad: 6 },
  mitico: { nombre: "Mítico", emoji: "🔴", probabilidad: 2 },
};

const AUTOS = [
  // Comunes
  { id: "corolla", marca: "Toyota", modelo: "Corolla", rareza: "comun", potencia: 140, velocidad: 195, precio: 22000 },
  { id: "civic", marca: "Honda", modelo: "Civic", rareza: "comun", potencia: 158, velocidad: 200, precio: 24000 },
  { id: "sentra", marca: "Nissan", modelo: "Sentra", rareza: "comun", potencia: 149, velocidad: 190, precio: 21000 },
  { id: "aveo", marca: "Chevrolet", modelo: "Aveo", rareza: "comun", potencia: 98, velocidad: 170, precio: 14000 },
  { id: "rio", marca: "Kia", modelo: "Rio", rareza: "comun", potencia: 120, velocidad: 185, precio: 16000 },
  { id: "fiesta", marca: "Ford", modelo: "Fiesta", rareza: "comun", potencia: 123, velocidad: 180, precio: 17000 },
  { id: "gol", marca: "Volkswagen", modelo: "Gol", rareza: "comun", potencia: 101, velocidad: 175, precio: 15000 },
  { id: "logan", marca: "Renault", modelo: "Logan", rareza: "comun", potencia: 110, velocidad: 180, precio: 13000 },
  { id: "accent", marca: "Hyundai", modelo: "Accent", rareza: "comun", potencia: 120, velocidad: 185, precio: 16500 },
  { id: "uno", marca: "Fiat", modelo: "Uno", rareza: "comun", potencia: 88, velocidad: 165, precio: 12000 },

  // Raros
  { id: "mazda3", marca: "Mazda", modelo: "3", rareza: "raro", potencia: 186, velocidad: 210, precio: 28000 },
  { id: "wrx", marca: "Subaru", modelo: "Impreza WRX", rareza: "raro", potencia: 271, velocidad: 240, precio: 38000 },
  { id: "hilux", marca: "Toyota", modelo: "Hilux", rareza: "raro", potencia: 204, velocidad: 190, precio: 40000 },
  { id: "ranger", marca: "Ford", modelo: "Ranger", rareza: "raro", potencia: 210, velocidad: 185, precio: 42000 },
  { id: "cooper", marca: "Mini", modelo: "Cooper S", rareza: "raro", potencia: 192, velocidad: 235, precio: 35000 },
  { id: "gti", marca: "Volkswagen", modelo: "Golf GTI", rareza: "raro", potencia: 245, velocidad: 250, precio: 36000 },
  { id: "accord", marca: "Honda", modelo: "Accord", rareza: "raro", potencia: 192, velocidad: 210, precio: 32000 },
  { id: "wrangler", marca: "Jeep", modelo: "Wrangler", rareza: "raro", potencia: 285, velocidad: 180, precio: 45000 },

  // Épicos
  { id: "gtr", marca: "Nissan", modelo: "GT-R", rareza: "epico", potencia: 565, velocidad: 315, precio: 120000 },
  { id: "supra", marca: "Toyota", modelo: "Supra MK4", rareza: "epico", potencia: 320, velocidad: 285, precio: 90000 },
  { id: "m3", marca: "BMW", modelo: "M3", rareza: "epico", potencia: 510, velocidad: 290, precio: 105000 },
  { id: "rs6", marca: "Audi", modelo: "RS6", rareza: "epico", potencia: 600, velocidad: 305, precio: 130000 },
  { id: "c63", marca: "Mercedes-AMG", modelo: "C63", rareza: "epico", potencia: 510, velocidad: 300, precio: 115000 },
  { id: "carrera", marca: "Porsche", modelo: "911 Carrera", rareza: "epico", potencia: 385, velocidad: 293, precio: 140000 },

  // Legendarios
  { id: "huracan", marca: "Lamborghini", modelo: "Huracán", rareza: "legendario", potencia: 640, velocidad: 325, precio: 260000 },
  { id: "488", marca: "Ferrari", modelo: "488 GTB", rareza: "legendario", potencia: 670, velocidad: 330, precio: 280000 },
  { id: "720s", marca: "McLaren", modelo: "720S", rareza: "legendario", potencia: 720, velocidad: 341, precio: 320000 },
  { id: "chiron", marca: "Bugatti", modelo: "Chiron", rareza: "legendario", potencia: 1500, velocidad: 420, precio: 3000000 },

  // Míticos
  { id: "jesko", marca: "Koenigsegg", modelo: "Jesko", rareza: "mitico", potencia: 1600, velocidad: 480, precio: 3400000 },
  { id: "huayra", marca: "Pagani", modelo: "Huayra", rareza: "mitico", potencia: 730, velocidad: 370, precio: 2600000 },
  { id: "laferrari", marca: "Ferrari", modelo: "LaFerrari", rareza: "mitico", potencia: 963, velocidad: 350, precio: 1500000 },
  { id: "p1", marca: "McLaren", modelo: "P1", rareza: "mitico", potencia: 916, velocidad: 350, precio: 1400000 },
];

const CARPETA = path.join(process.cwd(), "database");
const ARCHIVO = path.join(CARPETA, "gacha_autos.json");

let estado = null;
let guardadoPendiente = null;

function cargar() {
  if (estado) return estado;
  try {
    if (fs.existsSync(ARCHIVO)) {
      const leido = JSON.parse(fs.readFileSync(ARCHIVO, "utf8"));
      estado = { usuarios: leido.usuarios || {} };
    } else {
      estado = { usuarios: {} };
    }
  } catch {
    estado = { usuarios: {} };
  }
  return estado;
}

function guardar() {
  if (guardadoPendiente) return;
  guardadoPendiente = setTimeout(() => {
    guardadoPendiente = null;
    try {
      fs.mkdirSync(CARPETA, { recursive: true });
      fs.writeFileSync(ARCHIVO, JSON.stringify(cargar(), null, 2));
    } catch (e) {
      console.error("[GachaAuto] No se pudo guardar el archivo:", e.message);
    }
  }, 800);
  guardadoPendiente.unref?.();
}

function clave(jid = "") {
  const numero = String(jid || "").split("@")[0].split(":")[0].replace(/\D/g, "");
  return numero ? `${numero}@s.whatsapp.net` : String(jid || "");
}

function perfil(jid) {
  const id = clave(jid);
  const db = cargar();
  if (!db.usuarios[id]) {
    db.usuarios[id] = { tiros: 0, garage: {} };
  }
  return db.usuarios[id];
}

function autoPorId(id) {
  return AUTOS.find((a) => a.id === id) || null;
}

function elegirRareza() {
  const total = Object.values(RAREZAS).reduce((s, r) => s + r.probabilidad, 0);
  let sorteo = Math.random() * total;
  for (const [claveRareza, datos] of Object.entries(RAREZAS)) {
    sorteo -= datos.probabilidad;
    if (sorteo <= 0) return claveRareza;
  }
  return "comun";
}

function elegirAuto() {
  const rareza = elegirRareza();
  const lista = AUTOS.filter((a) => a.rareza === rareza);
  return lista[Math.floor(Math.random() * lista.length)];
}

function textoPremio(auto, repeticiones, datos) {
  const rareza = RAREZAS[auto.rareza];
  const total = auto.potencia + auto.velocidad;
  const unicos = Object.keys(datos.garage).length;
  return (
    `🏎️ *ɢᴀᴄʜᴀ ᴅᴇ ᴀᴜᴛᴏs* 🏎️\n\n` +
    `╭━━━━━━━━━━━━━━━━━━━━━⬣\n` +
    `┃ ${rareza.emoji} *${rareza.nombre.toUpperCase()}*\n` +
    `┃ 🚗 *${auto.marca} ${auto.modelo}*\n` +
    `┃ ⚡ Potencia: ${auto.potencia} hp\n` +
    `┃ 🏁 Velocidad: ${auto.velocidad} km/h\n` +
    `┃ 🎯 Puntaje: ${total}\n` +
    `┃ 💰 Valor: $${auto.precio.toLocaleString("es-AR")}\n` +
    `┃ 📦 En tu garage: ${repeticiones}\n` +
    `╰━━━━━━━━━━━━━━━━━━━━━⬣\n\n` +
    `> Tiros: ${datos.tiros} | Autos únicos: ${unicos}/${AUTOS.length}`
  );
}

function textoGarage(datos) {
  const ids = Object.keys(datos.garage);
  if (!ids.length) {
    return (
      `📦 *ᴛᴜ ɢᴀʀᴀɢᴇ ᴇsᴛᴀ́ ᴠᴀᴄɪ́ᴏ*\n\n` +
      `> Todavía no tienes autos. Prueba con *${pluginConfig.usage.replace("[garage]", "").trim()}*`
    );
  }
  const orden = Object.keys(RAREZAS);
  const autos = ids
    .map(autoPorId)
    .filter(Boolean)
    .sort((a, b) => orden.indexOf(b.rareza) - orden.indexOf(a.rareza));

  const lineas = autos.map((auto) => {
    const rareza = RAREZAS[auto.rareza];
    return `┃ ${rareza.emoji} ${auto.marca} ${auto.modelo} x${datos.garage[auto.id]}`;
  });

  return (
    `🏆 *ᴛᴜ ɢᴀʀᴀɢᴇ* 🏆\n\n` +
    `╭━━━━━━━━━━━━━━━━━━━━━⬣\n` +
    lineas.join("\n") +
    `\n╰━━━━━━━━━━━━━━━━━━━━━⬣\n\n` +
    `> Tiros: ${datos.tiros} | Autos únicos: ${autos.length}/${AUTOS.length}`
  );
}

async function handler(m, ctx = {}) {
  const prefix = ctx.prefix || m.prefix || ".";
  const args = m.args || ctx.args || [];
  const datos = perfil(m.sender);

  if (["garage", "coleccion", "inv", "lista"].includes(String(args[0] || "").toLowerCase())) {
    return m.reply(textoGarage(datos));
  }

  const auto = elegirAuto();
  datos.tiros += 1;
  datos.garage[auto.id] = (datos.garage[auto.id] || 0) + 1;
  guardar();

  await m.react?.("🏎️").catch?.(() => {});

  const mensaje = textoPremio(auto, datos.garage[auto.id], datos);
  const nuevo = datos.garage[auto.id] === 1;
  const extra = nuevo
    ? "\n\n✨ *¡Auto nuevo para tu colección!*"
    : "\n\n♻️ Repetido: suma para tu garage.";

  const salida = await m.reply(mensaje + extra).catch(() => null);
  if (!salida) {
    return m.reply(`No pude enviar el resultado. Escribe *${prefix}gachaauto* otra vez.`);
  }
}

export { pluginConfig as config, handler, AUTOS, RAREZAS };
