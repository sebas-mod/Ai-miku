/**
 * Registro del sistema RPG: imagen, nombre, edad y bienvenida con etiqueta.
 * Uso: .rpgregistro Nombre Edad [clase]
 */
import { fetchThumb } from "../../src/lib/core/media.js";
import {
  prepareWAMessageMedia,
  generateWAMessageFromContent,
} from "@rexxhayanasi/elaina-baileys";
import {
  CLASES,
  crearPersonaje,
  datosNivel,
  estadoRpg,
  getPersonaje,
  numero,
} from "../../src/lib/rpg/store.js";

const pluginConfig = {
  name: "rpgregistro",
  alias: ["registrarrpg", "crearpersonaje"],
  category: "rpg",
  description: "Crea tu personaje del RPG con nombre, edad y clase",
  usage: ".rpgregistro <nombre> <edad> [clase]",
  example: ".rpgregistro Miku 18 mago",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

let cacheImagen = { clave: null, buf: null, media: null, hora: 0 };

const normalizar = (texto = "") =>
  String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

const nombresClases = () => Object.keys(CLASES).join(", ");

function textoAyuda(prefix, nota = "") {
  const lista = Object.values(CLASES)
    .map((c) => `│ ${c.emoji} *${c.nombre}:* ${c.descripcion}`)
    .join("\n");
  return (
    `╭─── ❖ 『 🪪 *REGISTRO RPG* 』 ❖\n` +
    `│ ✦ Para entrar al mundo RPG necesito tu nombre y tu edad.\n` +
    `│ ✦ Formato: *${prefix}rpgregistro Nombre Edad*\n` +
    `│ ✦ Ejemplo: *${prefix}rpgregistro Miku 18*\n` +
    `│ ✦ Con clase: *${prefix}rpgregistro Miku 18 mago*\n` +
    (nota ? `│ ⚠️ ${nota}\n` : "") +
    `├─── ❖ 『 🎭 *CLASES DISPONIBLES* 』 ❖\n` +
    `${lista}\n` +
    `╰──────────────────────────❖\n` +
    `_✦ Clases: ${nombresClases()}_`
  );
}

async function obtenerImagen(sock) {
  try {
    const imagen = await fetchThumb("menu", false);
    if (!imagen || !imagen.length) return { buf: null, media: null };
    const clave = `${imagen.length}:${imagen.subarray(0, 24).toString("hex")}`;
    if (cacheImagen.clave === clave && Date.now() - cacheImagen.hora < 15 * 60 * 1000) {
      return { buf: cacheImagen.buf, media: cacheImagen.media };
    }
    const media = await prepareWAMessageMedia({ image: imagen }, { upload: sock.waUploadToServer });
    cacheImagen = { clave, buf: imagen, media, hora: Date.now() };
    return { buf: imagen, media };
  } catch (e) {
    console.warn("[RPG Registro] imagen no disponible:", e.message);
    return { buf: null, media: null };
  }
}

async function enviarAyuda(conImagen) {
  const { sock, m, texto } = conImagen;
  const { buf } = await obtenerImagen(sock);
  if (buf && buf.length) {
    try {
      return await sock.sendMessage(m.chat, { image: buf, caption: texto, mimetype: "image/jpeg" }, { quoted: m });
    } catch {}
  }
  return m.reply(texto);
}

async function enviarBienvenida(m, ctx, pj, clase, prefix) {
  const sock = ctx.sock || ctx.conn;
  const etiqueta = `@${String(m.sender).split("@")[0]}`;
  const n = datosNivel(pj);

  const cuerpo =
    `╭─── ❖ 『 🎉 *¡BIENVENIDO AL MUNDO RPG!* 』 ❖\n` +
    `│ ✦ ${etiqueta} acabas de entrar al mundo RPG.\n` +
    `│\n` +
    `│ 👤 *Nombre:* ${pj.nombre}\n` +
    `│ 🎂 *Edad:* ${pj.edad} años\n` +
    `│ 🎭 *Clase:* ${clase.emoji} ${clase.nombre}\n` +
    `│ ⭐ *Nivel:* ${n.nivel}\n` +
    `│ ❤️ *Vida:* ${pj.hp}/${pj.hpMax}\n` +
    `│ 💙 *Maná:* ${pj.mana}/${pj.manaMax}\n` +
    `│ 💰 *Oro inicial:* ${numero(pj.oro)}\n` +
    `├─── ❖ 『 🚀 *TUS OPCIONES* 』 ❖\n` +
    `│ ◦ *${prefix}rpg* — menú con todas las opciones\n` +
    `│ ◦ *${prefix}rpgdiario* — abrir el cofre diario\n` +
    `│ ◦ *${prefix}rpgtrabajar* — ganar oro y EXP\n` +
    `│ ◦ *${prefix}rpgperfil* — ver tu ficha\n` +
    `╰──────────────────────────❖\n` +
    `_✨ ${clase.descripcion}_`;

  const botones = [
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "¿Qué quieres hacer?",
        sections: [
          {
            title: "MUNDO RPG",
            rows: [
              { title: "🎮 Ver menú RPG", description: "Todas las opciones del juego", id: `${prefix}rpg` },
              { title: "🎁 Cofre diario", description: "Recompensa gratis cada 24 horas", id: `${prefix}rpgdiario` },
              { title: "💼 Trabajar", description: "Ganar oro y experiencia", id: `${prefix}rpgtrabajar` },
              { title: "👤 Mi perfil", description: "Ver tu personaje completo", id: `${prefix}rpgperfil` },
            ],
          },
        ],
        icon: "REVIEW",
      }),
    },
  ];

  try {
    const { media } = await obtenerImagen(sock);
    const mensaje = generateWAMessageFromContent(
      m.chat,
      {
        interactiveMessage: {
          header: {
            hasMediaAttachment: Boolean(media?.imageMessage),
            ...(media?.imageMessage ? { imageMessage: media.imageMessage } : {}),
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
    return true;
  } catch (e) {
    console.error("[RPG Registro] no se pudo enviar la bienvenida:", e.message);
    await m.reply(cuerpo, { mentions: [m.sender] });
    return false;
  }
}

async function handler(m, ctx) {
  const sock = ctx.sock || ctx.conn;
  const prefix = ctx.prefix || m.prefix || ".";

  if (!estadoRpg(m.chat)) {
    return m.reply(
      `⛔ El RPG está desactivado en este chat.\n> Un administrador debe activarlo con *${prefix}rpgon*.`
    );
  }

  const existente = getPersonaje(m.sender);
  if (existente) {
    const n = datosNivel(existente);
    return m.reply(
      `⚠️ Ya tienes un personaje.\n\n` +
        `│ 👤 *Nombre:* ${existente.nombre}\n` +
        `│ ⭐ *Nivel:* ${n.nivel}\n` +
        `│ 💰 *Oro:* ${numero(existente.oro)}\n\n` +
        `> Escribe *${prefix}rpg* para ver todas las opciones.`
    );
  }

  const args = (m.args || []).map((a) => String(a).trim()).filter(Boolean);
  if (!args.length) {
    return enviarAyuda({ sock, m, texto: textoAyuda(prefix) });
  }

  // Edad: cualquier número entre 5 y 99
  let tokens = [...args];
  const iEdad = tokens.findIndex((t) => /^[0-9]{1,2}$/.test(t) && Number(t) >= 5 && Number(t) <= 99);
  const edad = iEdad >= 0 ? Number(tokens.splice(iEdad, 1)[0]) : 0;

  // Clase (opcional, al final)
  let claseKey = "guerrero";
  if (tokens.length > 1) {
    const posible = normalizar(tokens[tokens.length - 1]);
    const alias = {
      guerrera: "guerrero",
      maga: "mago",
      hechicero: "mago",
      curandero: "sanador",
      sanadora: "sanador",
    };
    if (CLASES[posible]) {
      claseKey = posible;
      tokens = tokens.slice(0, -1);
    } else if (alias[posible]) {
      claseKey = alias[posible];
      tokens = tokens.slice(0, -1);
    }
  }

  const nombre = tokens.join(" ").trim();

  if (!edad) {
    return enviarAyuda({
      sock,
      m,
      texto: textoAyuda(prefix, "Me falta tu edad. Escríbela en números, por ejemplo: Miku 18"),
    });
  }

  if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]{3,20}$/.test(nombre)) {
    return enviarAyuda({
      sock,
      m,
      texto: textoAyuda(
        prefix,
        "Usa un nombre de 3 a 20 letras, sin números ni símbolos. Ejemplo: Miku 18 mago"
      ),
    });
  }

  try {
    const pj = crearPersonaje(m.sender, nombre, claseKey, edad);
    const clase = CLASES[claseKey];
    try {
      await m.react?.("🎉");
    } catch {}
    await enviarBienvenida(m, ctx, pj, clase, prefix);
  } catch (e) {
    return m.reply(`❌ ${e.message}`);
  }
}

export { pluginConfig as config, handler };
