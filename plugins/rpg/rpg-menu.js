/**
 * Menú principal del sistema RPG de Ai Miku.
 * Imagen de cabecera + explicación y accesos rápidos.
 */
import { fetchThumb } from "../../src/lib/core/media.js";
import {
  prepareWAMessageMedia,
  generateWAMessageFromContent,
} from "@rexxhayanasi/elaina-baileys";
import { estadoRpg, getPersonaje, datosNivel } from "../../src/lib/rpg/store.js";
import { marcaDeTiempo } from "../../src/lib/rpg/ui.js";

const pluginConfig = {
  name: "rpg",
  alias: ["menurpg", "rpgmenu", "aventura"],
  category: "rpg",
  description: "Menú del sistema RPG: presenta el mundo, tu personaje y todas las acciones",
  usage: ".rpg",
  example: ".rpg",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 4,
  energi: 0,
  isEnabled: true,
};

let cacheImagen = { clave: null, media: null, hora: 0 };

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const prefix = ctx.prefix || m.prefix || ".";
  const persona = m.pushName || "Aventurero";
  const activo = estadoRpg(m.chat);
  const pj = getPersonaje(m.sender);
  const nivel = pj ? datosNivel(pj).nivel : null;
  const esAdmin = Boolean(ctx.isAdmin || m.isAdmin || ctx.isOwner || m.isOwner);

  let imagen = null;
  try {
    imagen = await fetchThumb("menu", false);
  } catch {
    imagen = null;
  }

  const { hora, fecha, saludo, animo } = marcaDeTiempo();

  const frases = [
    "El oro no se gana solo, aventurero 🌸",
    "Cada nivel cuenta una historia ✦",
    "La suerte favorece a los valientes 🍀",
    "Tu leyenda empieza con un paso 👣",
    "Hoy puede ser el día de tu gran golpe 🕶️",
    "Los ricos también empezaron de cero 💰",
  ];
  const frase = frases[Math.floor(Math.random() * frases.length)];

  const estadoPersonaje = pj
    ? `│ 🍥 ˚.⁺︶ Personaje : ${pj.nombre} (Nv.${nivel})`
    : "│ 🍥 ˚.⁺︶ Personaje : sin crear todavía";

  const cuerpo = [
    "⋆.ೃ࿔*:･⋆✴︎˚｡⋆",
    `╭ ✦ : *MUNDO RPG* ﹒‹𝟹`,
    `│ 🕘 ${hora} · 📅 ${fecha} · ${animo} · ✅ Online`,
    `│ 🧼 ᐧ ¡${saludo}, ${persona}! ´ˎ˗`,
    "│ : 🌸 Aventuras por turnos dentro de WhatsApp ㇌",
    "╰ ✦ • ⺌ Tu historia empieza aquí .❀",
    "",
    "✦ ────────────── ✦",
    "✿﹕ 01 › 🌸 TU PERSONAJE",
    estadoPersonaje,
    `│ 🍥 ˚.⁺︶ Estado del RPG : ${activo ? "✅ Activado" : "⛔ Desactivado"}`,
    "· · · · · · ✦ · · · · · ·",
    "✿﹕ 02 › 🚀 ¿CÓMO FUNCIONA?",
    "│ 01 › Crea tu personaje con *" + prefix + "rpgregistro Nombre Edad*",
    "│ 02 › Trabaja con *" + prefix + "rpgtrabajar* para ganar oro y EXP",
    "│ 03 › Guarda tu oro con *" + prefix + "rpgbanco depositar 500*",
    "│ 04 › Arriesga en *" + prefix + "rpgcrimen* (puedes ganar o perder)",
    "│ 05 › Regala oro con *" + prefix + "rpgtransferir @usuario 200*",
    "│ 06 › Mira todo con *" + prefix + "rpgperfil*",
    "│ ✦ Subes de nivel juntando EXP: más vida, más maná y mejores pagos",
    "· · · · · · ✿ · · · · · ·",
    "✿﹕ 03 › 🎭 CLASES",
    "│ 🛡️ Guerrero · 🔮 Mago · 🏹 Arquero · 💚 Sanador",
    "│ ✦ Cada clase tiene su estilo de juego",
    "─ ⋆ ─ ⋆ ─ ⋆ ─ ⋆ ─",
    "✿﹕ 04 › 🎁 ABRE EL MENÚ DE ABAJO ♡",
    `│ ✦ ${frase}`,
    "╰ ✦ • ⺌ Ai Miku • v2 .❀",
  ].join("\n");

  const filasPersonaje = [
    { title: "🪪 Crear personaje", description: "Registro con nombre y edad", id: `${prefix}rpgregistro` },
    { title: "👤 Ver mi personaje", description: "Nivel, vida, maná, oro y banco", id: `${prefix}rpgperfil` },
  ];

  const filasAcciones = [
    { title: "🛠️ Trabajar", description: "Gana oro y EXP (cada 5 minutos)", id: `${prefix}rpgtrabajar` },
    { title: "🏦 Banco", description: "Depositar o retirar oro", id: `${prefix}rpgbanco` },
    { title: "🕶️ Crimen", description: "Gana mucho o pierde todo (cada 10 minutos)", id: `${prefix}rpgcrimen` },
    { title: "💸 Transferir", description: "Enviar oro a otro jugador", id: `${prefix}rpgtransferir` },
  ];

  const filasAventura = [
    { title: "⛏️ Minar", description: "Mina de cristal animada", id: `${prefix}rpgminar` },
    { title: "🎣 Pescar", description: "Peces y objetos raros", id: `${prefix}rpgpescar` },
    { title: "🏹 Cazar", description: "Cuero y EXP en el bosque", id: `${prefix}rpgcazar` },
    { title: "🏚️ Mazmorra", description: "Pelea contra monstruos", id: `${prefix}rpgmazmorra` },
    { title: "📜 Misión", description: "Encargos con recompensa", id: `${prefix}rpgmision` },
    { title: "🎁 Cofre diario", description: "Gratis cada 24 horas", id: `${prefix}rpgdiario` },
  ];

  const filasMundo = [
    { title: "🐾 Mascota", description: "Adopta y entrena una mascota", id: `${prefix}rpgmascota` },
    { title: "🏰 Clan", description: "Crea o únete a un clan", id: `${prefix}rpgclan` },
    { title: "🐉 Jefe mundial", description: "Ataca al jefe con todos", id: `${prefix}rpgjefe` },
    { title: "🏟️ Torneo PvP", description: "Compite por el pozo de oro", id: `${prefix}rpgtorneo` },
    { title: "🏪 Mercado", description: "Compra a otros jugadores", id: `${prefix}rpgmercado` },
    { title: "🌾 Granja", description: "Siembra y cosecha", id: `${prefix}rpggranja` },
  ];

  const filasExtra = [
    { title: "🛒 Tienda", description: "Armas, armaduras y pociones", id: `${prefix}rpgtie` },
    { title: "🎒 Mochila", description: "Tus objetos y equipo", id: `${prefix}rpginventario` },
    { title: "🏠 Casa", description: "Renta pasiva cada 8 horas", id: `${prefix}rpgcasa` },
    { title: "🏅 Logros", description: "Premios por objetivos", id: `${prefix}rpglogros` },
    { title: "🏆 Ranking", description: "Los jugadores más ricos", id: `${prefix}rpgtop` },
    { title: "📖 Todos los comandos", description: "Lista completa del RPG", id: `${prefix}rpgayuda` },
  ];

  const secciones = [
    { title: "👤 TU PERSONAJE", rows: filasPersonaje },
    { title: "⚔️ ACCIONES RPG", rows: filasAcciones },
    { title: "⛏️ AVENTURA", rows: filasAventura },
    { title: "🌍 MUNDO", rows: filasMundo },
    { title: "🎒 MÁS ACCIONES", rows: filasExtra },
  ];

  if (esAdmin) {
    secciones.push({
      title: "🛡️ SOLO ADMINISTRADORES",
      rows: [
        { title: "✅ Activar RPG", description: "Permitir el RPG en este chat", id: `${prefix}rpgon` },
        { title: "⛔ Desactivar RPG", description: "Bloquear el RPG en este chat", id: `${prefix}rpgoff` },
      ],
    });
  }

  const botones = [
    { name: "" },
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({ title: "Mundo RPG", sections: secciones, icon: "DEFAULT" }),
    },
    { name: "" },
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "Ayuda",
        sections: [
          {
            title: "GUÍA RÁPIDA",
            rows: [
              { title: "📖 Volver a leer la explicación", description: "Abrir este menú otra vez", id: `${prefix}rpg` },
              { title: "🏠 Menú principal", description: "Todas las funciones del bot", id: `${prefix}menu` },
            ],
          },
        ],
        icon: "REVIEW",
      }),
    },
  ];

  try {
    let media = null;
    if (imagen && imagen.length) {
      const claveCache = `${imagen.length}:${imagen.subarray(0, 24).toString("hex")}`;
      if (cacheImagen.clave === claveCache && Date.now() - cacheImagen.hora < 15 * 60 * 1000) {
        media = cacheImagen.media;
      } else {
        try {
          media = await prepareWAMessageMedia({ image: imagen }, { upload: sock.waUploadToServer });
          cacheImagen = { clave: claveCache, media, hora: Date.now() };
        } catch (e) {
          console.warn("[RPG Menu] imagen no disponible:", e.message);
        }
      }
    }

    const mensaje = generateWAMessageFromContent(
      m.chat,
      {
        interactiveMessage: {
          header: {
            hasMediaAttachment: Boolean(media),
            ...(media ? { imageMessage: media.imageMessage } : {}),
          },
          body: { text: cuerpo },
          footer: { text: "✦ Ai Miku • Mundo RPG ✦" },
          nativeFlowMessage: { buttons: botones },
          contextInfo: {
            mentionedJid: [m.sender],
            forwardingScore: 1,
            isForwarded: true,
          },
        },
      },
      { quoted: m, userJid: sock.user?.jid }
    );

    await sock.relayMessage(m.chat, mensaje.message, { messageId: mensaje.key.id });
    try {
      await m.react?.("🎮");
    } catch {}
  } catch (e) {
    console.error("[RPG Menu] no se pudo enviar el menú:", e.message);
    await m.reply(cuerpo);
  }
}

export { pluginConfig as config, handler };
