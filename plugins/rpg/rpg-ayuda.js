/**
 * Ayuda del sistema RPG: lista todos los comandos.
 * Uso: .rpgayuda
 */
import { prefijoDe } from "../../src/lib/rpg/comun.js";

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
      ["rpg", "menú principal del RPG"],
      ["rpgregistro Nombre clase", "crear tu personaje"],
      ["rpgperfil [@user]", "ficha del personaje"],
      ["rpgstats", "ataque, defensa y equipo"],
      ["rpgtop", "ranking de los más ricos"],
    ],
  },
  {
    titulo: "🎒 OBJETOS",
    filas: [
      ["rpginventario", "ver tu mochila"],
      ["rpgtie", "ver la tienda y los precios"],
      ["rpgcomprar objeto [cant]", "comprar objetos"],
      ["rpgvender objeto [cant]", "vender objetos"],
      ["rpgequipar objeto", "equipar arma o armadura"],
      ["rpgcurar [pocion|oro]", "recuperar vida"],
    ],
  },
  {
    titulo: "💰 DINERO",
    filas: [
      ["rpgbanco [depositar|retirar] monto", "usar el banco"],
      ["rpgtransferir @user monto", "enviar oro"],
      ["rpgapostar monto", "apostar al 50%"],
      ["rpgruleta rojo|negro|numero", "jugar a la ruleta"],
    ],
  },
  {
    titulo: "⚔️ AVENTURA",
    filas: [
      ["rpgtrabajar", "ganar oro y EXP"],
      ["rpgminar", "piedras, hierro y gemas"],
      ["rpgpescar", "pescados y objetos raros"],
      ["rpgcazar", "cuero y EXP"],
      ["rpgexplorar", "cofres y sorpresas"],
      ["rpgmazmorra", "pelear contra un monstruo"],
      ["rpgmision", "misión con buena recompensa"],
      ["rpgdiario", "recompensa cada 24 horas"],
    ],
  },
  {
    titulo: "🕶️ SOCIAL",
    filas: [
      ["rpgduelo @user monto", "duelo con apuesta"],
      ["rpgrobar @user", "intentar robar oro"],
      ["rpgcrimen", "delito arriesgado"],
    ],
  },
  {
    titulo: "👮 ADMIN",
    filas: [
      ["rpgon", "activar el RPG (solo admin)"],
      ["rpgoff", "desactivar el RPG (solo admin)"],
    ],
  },
];

async function handler(m, ctx) {
  const p = prefijoDe(m, ctx);
  const bloques = GRUPOS.map(
    (g) =>
      `├─── ❖ 『 ${g.titulo} 』 ❖\n` +
      g.filas.map(([cmd, desc]) => `│ ◦ *${p}${cmd}*\n│    ↳ ${desc}`).join("\n")
  ).join("\n");

  return m.reply(
    `╭─── ❖ 『 📖 *COMANDOS DEL RPG* 』 ❖\n` +
      `│ ✦ Todos los comandos del mundo RPG.\n` +
      `${bloques}\n` +
      `╰──────────────────────────❖\n` +
      `_✦ Ai Miku • Mundo RPG_`
  );
}

export { pluginConfig as config, handler };
