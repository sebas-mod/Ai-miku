/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import settings from "./src/settings/index.js";
import thumbnailSettings from "./src/settings/thumbnail.js";
const { thumbUrl, thumbSize } = thumbnailSettings;
import {
  attachHelpers,
  isOwner,
  isPartner,
  isPremium,
  isBanned,
  setBotNumber,
  isSelf,
  getOwnerName,
} from "./src/helper.js";

//  lee el objeto config completo hasta el final
const config = {
  owner: {
    name: "SebasMD", // Nombre del dueño
    number: ["5491138403093"], // Formato: 628xxx (sin + ni 0)
  },

  session: {
    pairingNumber: "5491140951814", // Déjalo vacío para que la terminal pida el número de WhatsApp al arrancar
    usePairingCode: true, // true = código de emparejamiento, false = código QR
    folderName: "session", // Carpeta de sesión dentro de ./storage
    compact: true, // true = las claves de sesión se agrupan por tipo (la carpeta de sesión tiene pocos archivos)
    autoClear: {
      enabled: true, // true = la caché de sesión que se puede borrar se limpia sola (el inicio de sesión y los chats siguen seguros)
      intervalMinutes: 60, // Intervalo de limpieza, en MINUTOS
    },
    backup: {
      keep: 3, // Copia MANUAL (.backupsession): cuántas copias recientes se guardan
    },
  },

  bot: {
    name: "𝘼𝙄-𝙈𝙄𝙆𝙐👑", // Nombre del bot
    version: "1.0", // Versión del bot
    developer: "𝙎𝙀𝘽𝘼𝙎-𝙈𝘿👑", // Nombre del desarrollador
  },

  // Textos de las tarjetas HTML de los juegos y del RPG
  tarjetas: {
    titulo: "Ai Miku", // Nombre que sale ARRIBA de cada juego/tarjeta (el de la línea chiquita)
    pieRpg: "✦ Ai Miku • Sistema RPG ✦", // Pie de las tarjetas del RPG (abajo, antes de la hora)
  },

  info: {
    website: "https://arthazyspace.my.id",
    grupwa: "https://chat.whatsapp.com/xxxx",
  },

  // La configuración de miniaturas está en ./src/settings/thumbnail.js (conectada aquí)
  thumbUrl,
  thumbSize,

  mode: "public",

  // Para cambiar el prefijo de comandos
  command: {
    prefix: ".",
  },

  vercel: {
    // consigue el token de Vercel aquí: https://vercel.com/account/tokens
    token: "", // Token de Vercel para la función de deploy (obligatorio si quieres que .deploy funcione)
  },

  energi: {
    enabled: true, // Si es true, el sistema de energía/límite funciona
    default: 99999,
    premium: -1,
    owner: -1,
  },

  // Ajustes de la función menfess (mensajes anónimos, solo por chat privado del bot)
  menfess: {
    on: true, // false = la función menfess se desactiva por completo
    maxPanjang: 800, // Máximo de caracteres por mensaje
    maxPerHari: 30, // Máximo de menfess que puede enviar un usuario al día (hora de Indonesia)
    maxBalasPerHari: 30, // Máximo de respuestas por usuario al día
    maxPerTujuan: 10, // Máximo de menfess al mismo número al día
    jedaDetik: 15, // Espera entre envíos/respuestas (segundos)
    biayaEnergi: 1, // Energía que cuesta cada menfess nuevo (0 = gratis). Premium/dueño sin costo
    kedaluwarsaJam: 72, // Un menfess ya no se puede responder si pasa este tiempo sin actividad
    simpanHari: 14, // Los menfess viejos se borran solos de la base de datos tras estos días
    laporBan: 3, // El remitente se banea de menfess tras ser reportado estas veces
    blokirLink: true, // Rechazar mensajes que contengan enlaces
    blokirNomor: true, // Rechazar mensajes que contengan números de teléfono
    kataTerlarang: [], // Lista de palabras rechazadas, ejemplo: ["palabra1", "palabra2"]
  },

  sticker: {
    packname: "Ai Miku || SebasMD", // Nombre del paquete de stickers
    author: "SebasMD", // Autor del sticker
  },

  saluran: {
    id: "120363348355703366@newsletter", // ID del canal principal de Ai Miku
    name: "⟬㋠⟭ 𝚱 𝐖𝚯𝐑𝐋𝐃 - 𝐃𝚵 𝐋𝐔 𝐗𝚵 ↦ 𝚻𝚵公𝕸『🔆』", // Nombre del canal
    link: "https://whatsapp.com/channel/0029VarbyoN2ZjCkcPW7q33F", // Enlace del canal
    autoFollow: [
      "",
      "",
    ],
  },

  features: {
    antiCall: false, // Si es true, el bot rechaza las llamadas entrantes
    blockIfCall: false, // Si es true, el bot bloquea el número que lo llame
    autoTyping: true,
    autoRead: false,
    logMessage: true,
    dailyLimitReset: true,
    smartTriggers: false,
  },

  registration: {
    enabled: false, // Por defecto: el usuario no tiene que registrarse antes de usar el bot
    rewards: {
      energi: 300,
      exp: 3000,
    },
  },

  welcome: { defaultEnabled: false },
  goodbye: { defaultEnabled: false },

  ui: {
  },

  database: {
    path: "./database/main",
    autoClearCache: {
      enabled: true, // true = la carpeta database/cache se limpia sola cada intervalo (la base de datos principal sigue segura)
      intervalMinutes: 60, // Intervalo de limpieza automática, en MINUTOS (igual que session.autoClear)
    },
  },
  backup: { enabled: false, intervalHours: 24, retainDays: 7 },
  scheduler: { resetHour: 0, resetMinute: 0 },
  errorTemplate: `uy, parece que el comando \`{prefix}{command}\` tiene un problema`,

  // Ajustes de modo desarrollo (se activan solos si NODE_ENV=development)
  dev: {
    enabled: process.env.NODE_ENV === "development",
    watchPlugins: true, // Recarga en caliente de plugins (SEGURO)
    watchSrc: false, // DESACTIVADO - recargar src provoca el conflicto de conexión 440
    debugLog: false, // Mostrar trazas de error
  },

  // Partes separadas en src/settings (apikey, messages, payment, pterodactyl, etc.)
  ...settings,
};

// Formato de las respuestas dirigidas a usuarios (editable desde este archivo).
config.responseStyle = {
  enabled: true,
  forceDocumentReplies: true, // Evita variantes de documento antiguas que enviaban archivos de prueba.
  routeOwnPrivateRepliesToOwner: true, // Si un comando llega por el chat propio del bot, responder al owner configurado.
  document: {
    fileName: "AI MIKU.txt",
    mimetype: "text/plain",
    captionMaxLength: 1000,
  },
  preview: {
    enabled: true,
    title: config.bot?.name || "AI MIKU",
    body: `Respuesta de ${config.bot?.name || "AI MIKU"}`,
    sourceUrl: config.saluran?.link || "",
    thumbnailUrls: [config.thumbUrl?.reply].filter(Boolean),
    mediaType: 1,
    renderLargerThumbnail: true,
  },
  newsletter: {
    enabled: false, // false: no falsificar reenvío de canal (WhatsApp lo oculta al destinatario)
    id: config.saluran?.id || "",
    name: config.saluran?.name || config.bot?.name || "Ai Miku",
  },
};

// Nuevo formato de respuesta: adjunta la imagen de esta URL como documento.
// El caption será el texto que entregue cada comando a m.reply().
config.replyImageDocument = {
  enabled: true,
  routeOwnPrivateRepliesToOwner: true,
  fileName: "GAWR GURA OFC 🦈",
  captionFallback: "Searching for WhatsApp account in given range...",
  imageUrl: "https://mmg.whatsapp.net/m1/v/t24/AQOHkKvj49znQ2BwbJqjw-3Lj5dvNGmt80PQILdQbWnppoKBE7qZ8bHFNVRYlQ9m3C3w7_LABaaPnAWBaauUyQ9NWJ4RDufdLuYgPWeo-IY-bFBoo5h1p-E-wOzZVqHvTB0rQTDwRFkFJGK_1TlVHkPfhkZiV7k?stp=dst-jpg_s192x192_tt6&ccb=10-5&oh=01_Q5Aa6QE6SS76cWLTXQKD-u_61qbfJzv8ZObN2X-hQEfBW-zUJw&oe=6B341FF1&_nc_sid=5e03e0&_nc_cat=106",
  mimetype: "image/jpeg",
  maxImageBytes: 5 * 1024 * 1024,
  newsletterJid: "120363399729727124@newsletter",
  newsletterName: "GAWR GURA OFC 🦈",
  forwardingScore: 999,
  serverMessageId: -1,
};

attachHelpers(config);

const getConfig = () => config;

export default config;
export {
  config,
  getConfig,
  isOwner,
  isPartner,
  isPremium,
  isBanned,
  setBotNumber,
  isSelf,
  getOwnerName,
};
