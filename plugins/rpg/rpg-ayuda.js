/**
 * Ayuda del sistema RPG: lista todos los comandos.
 * Uso: .rpgayuda
 */
import { prefijoDe } from "../../src/lib/rpg/comun.js";
import { marcaDeTiempo } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpgayuda",
  alias: ["rpga", "ayudarpg", "comandosrpg"],
  category: "rpg",
  description: "Muestra todos los comandos del sistema RPG",
  usage: ".rpgayuda",
  example: ".rpgayuda",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const GRUPOS = [
  {
    titulo: "👤 PERFIL",
    filas: [
      ["rpg", "menú del RPG"],
      ["rpgregistro Nombre Edad", "crear personaje"],
      ["rpgperfil", "ficha del personaje"],
      ["rpgstats", "ataque, defensa y equipo"],
      ["rpglogros", "logros y premios"],
      ["rpgtitulo", "elegir título"],
      ["rpgtop", "ranking de ricos"],
    ],
  },
  {
    titulo: "⚔️ AVENTURA",
    filas: [
      ["rpgtrabajar", "ganar oro y EXP"],
      ["rpgenergia", "ver energía"],
      ["rpgminar", "minero en la mina"],
      ["rpgpescar", "pescar en el puerto"],
      ["rpgcazar", "cazar en el bosque"],
      ["rpgexplorar", "cofres y trampas"],
      ["rpgmazmorra", "pelear contra monstruos"],
      ["rpgmision", "misiones con premio"],
      ["rpgdiario", "cofre cada 24 horas"],
    ],
  },
  {
    titulo: "🎒 OBJETOS",
    filas: [
      ["rpginventario", "tu mochila"],
      ["rpgtie", "tienda y precios"],
      ["rpgcomprar objeto", "comprar"],
      ["rpgvender objeto", "vender"],
      ["rpgequipar objeto", "equipar arma o armadura"],
      ["rpgcraftear", "fabricar con materiales"],
      ["rpgcurar", "recuperar vida"],
    ],
  },
  {
    titulo: "💰 DINERO Y AZAR",
    filas: [
      ["rpgbanco depositar|retirar", "usar el banco"],
      ["rpgtransferir @user monto", "enviar oro"],
      ["rpgprestamo monto|pagar", "préstamos"],
      ["rpgapostar monto", "cara o cruz"],
      ["rpgruleta rojo|negro", "ruleta"],
      ["rpgtraga monto", "tragamonedas"],
      ["rpgblackjack monto", "blackjack"],
      ["rpgcarreras 1-4 monto", "carreras"],
    ],
  },
  {
    titulo: "🌍 MUNDO",
    filas: [
      ["rpgmascota", "adoptar mascota"],
      ["rpgalimentar", "alimentar mascota"],
      ["rpgbatalla @user", "batalla de mascotas"],
      ["rpgclan crear|unirse", "clanes"],
      ["rpgguerra id", "guerra de clanes"],
      ["rpgjefe atacar", "jefe mundial"],
      ["rpgtorneo entrar", "torneo PvP"],
      ["rpgmercado", "mercado entre jugadores"],
      ["rpgcasa comprar|cobrar", "casa con renta"],
      ["rpggranja sembrar|cosechar", "granja"],
      ["rpgevento reclamar", "regalo del evento"],
    ],
  },
  {
    titulo: "🕶️ SOCIAL Y SISTEMA",
    filas: [
      ["rpgcrimen", "atraco al banco"],
      ["rpgrobar @user", "robar oro"],
      ["rpgduelo @user monto", "duelo"],
      ["rpgcarcel fianza", "salir de la cárcel"],
      ["rpgon", "activar RPG (admin)"],
      ["rpgoff", "desactivar RPG (admin)"],
    ],
  },
];

async function handler(m, ctx) {
  const p = prefijoDe(m, ctx);
  const { hora, fecha, animo } = marcaDeTiempo();
  const bloques = GRUPOS.map(
    (g, i) =>
      `${String(i + 1).padStart(2, "0")} › 『 ${g.titulo} 』 ❖\n` +
      g.filas.map(([cmd, desc]) => `│ ◦ *${p}${cmd}*\n│    ↳ ${desc}`).join("\n") +
      "\n· · · · · · ✦ · · · · · ·"
  ).join("\n");

  return m.reply(
    `✦ ────────────── ✦\n` +
      `╭ ✦ : *COMANDOS DEL RPG* ﹒‹𝟹\n` +
      `│ 🕘 ${hora} · 📅 ${fecha} · ${animo} · ✅ Online\n` +
      `│ ✦ Todos los comandos del mundo RPG.\n` +
      `╰ ✦ • ⺌ Usa *${p}rpg* para volver al menú .❀\n` +
      `\n${bloques}\n` +
      `╰ ✦ • ⺌ Ai Miku • v2 .❀\n` +
      `_✦ Ai Miku • Mundo RPG ✦ · 🕘 ${hora}_`
  );
}

export { pluginConfig as config, handler };
