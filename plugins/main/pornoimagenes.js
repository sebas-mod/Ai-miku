/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import axios from "axios";
import {
  GH_JSON,
  imagenes18,
  categoriaImagen,
  packs18,
} from "../../src/settings/nsfwImages.js";
import { isMenu18Enabled } from "../../src/settings/menu18.js";

const pluginConfig = {
  name: "pornoimagenes",
  alias: [
    "pornololi",
    "nsfwloli",
    "pornopies",
    "nsfwfoot",
    "pornoass",
    "nsfwass",
    "pornobdsm",
    "nsfwbdsm",
    "pornocum",
    "nsfwcum",
    "pornoero",
    "nsfwero",
    "pornodominar",
    "nsfwfemdom",
    "pornoglass",
    "nsfwglass",
    "pornochica",
    "nsfwgirl",
    "pornohentai",
    "nsfwhentai",
    "pornorgia",
    "nsfworgy",
    "pornotetas",
    "nsfwboobs",
    "pornobooty",
    "nsfwbooty",
    "pornoecchi",
    "nsfwecchi",
    "pornofurro",
    "nsfwfurry",
    "pornotrapito",
    "nsfwtrap",
    "pornolesbiana",
    "nsfwlesbian",
    "pornobragas",
    "nsfwpanties",
    "pornopene",
    "nsfwpenis",
    "porno",
    "porn",
    "pornorandom",
    "pornrandom",
    "pornopechos",
    "nsfwbreasts",
    "pornoyaoi",
    "nsfwyaoi",
    "pornoyaoi2",
    "nsfwyaoi2",
    "pornoyuri",
    "nsfwyuri",
    "pornoyuri2",
    "nsfwyuri2",
    "pornodarling",
    "nsfwdarling",
    "pornodragonmaid",
    "nsfwdragonmaid",
    "pornokonosuba",
    "nsfwkonosuba",
    "pornopokemon",
    "nsfwpokemon",
    "pornotoloveru",
    "nsfwtoloveru",
    "pornouzaki",
    "nsfwuzaki",
    "pornopack",
    "nsfwpack",
    "pornopackchica",
    "nsfwpackgirl",
    "pornopackchico",
    "nsfwpackmen",
  ],
  category: "nsfw",
  description: "Envía una imagen +18 al azar de la categoría pedida",
  usage: ".pornotetas",
  example: ".pornotetas",
  isOwner: false,
  isPremium: true,
  isRegistered: true,
  isGroup: false,
  isPrivate: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

// La lista de yaoi de GataBot está vacía; se usa la de Takagisan, que trae { image }
const URLS_ESPECIALES = {
  yaoi: "https://raw.githubusercontent.com/HasamiAini/wabot_takagisan/main/whatsapp%20bot%20takagisan/whatsapp%20bot%20takagisan/lib/Yaoi.json",
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)];

async function listarJson(nombre) {
  const url = URLS_ESPECIALES[nombre] || GH_JSON + nombre + ".json";
  const { data } = await axios.get(url, {
    timeout: 25000,
    headers: { "user-agent": UA },
  });
  return Array.isArray(data) ? data : [];
}

function enlaceDe(item) {
  if (typeof item === "string") return item.trim() || null;
  if (item && typeof item === "object") {
    return item.image || item.url || item.link || null;
  }
  return null;
}

async function elegirImagen(cat) {
  if (cat.pack) {
    const lista = packs18[cat.pack] || [];
    if (lista.length) return { url: alAzar(lista) };
  }

  if (cat.random) {
    const claves = Object.keys(imagenes18).filter((k) => imagenes18[k].json);
    return elegirImagen(imagenes18[alAzar(claves)]);
  }

  if (cat.api === "nekosapi") {
    const { data } = await axios.get(
      "https://api.nekosapi.com/v4/images/random?rating=explicit&limit=1",
      { timeout: 25000, headers: { "user-agent": UA } },
    );
    const url = data?.[0]?.url;
    if (url) return { url };
    throw new Error("La API no devolvió ninguna imagen.");
  }

  if (cat.api === "yaoi" || cat.api === "yuri") {
    const { data } = await axios.get(
      `https://api.purrbot.site/v2/img/nsfw/${cat.api}/gif`,
      { timeout: 25000, headers: { "user-agent": UA } },
    );
    if (data?.link) return { url: data.link, gif: true };
    throw new Error("La API no devolvió ningún gif.");
  }

  if (cat.json) {
    const lista = await listarJson(cat.json);
    const enlaces = lista.map(enlaceDe).filter(Boolean);
    if (enlaces.length) return { url: alAzar(enlaces) };
  }

  throw new Error("No encontré imágenes para esta categoría.");
}

async function handler(m, { sock, command, prefix, db }) {
  if (!isMenu18Enabled(db)) {
    return m.reply(
      "🔒 *MENÚ +18 DESACTIVADO*\n\n" +
        "> El dueño todavía no habilitó este menú.",
    );
  }

  const clave = categoriaImagen(command);
  const cat = clave ? imagenes18[clave] : null;
  if (!cat) {
    return m.reply("❌ Esa categoría no existe. Mirá el menú con `" + prefix + "+18`.");
  }

  await m.react("🔞");

  try {
    const { url, gif } = await elegirImagen(cat);
    const caption =
      "🔞 *CONTENIDO +18* · " + cat.desc + "\n\n" +
      "> Comando: `" + prefix + clave + "`";

    if (gif) {
      return await sock.sendMessage(
        m.chat,
        { video: { url }, gifPlayback: true, caption },
        { quoted: m },
      );
    }

    try {
      await sock.sendMessage(
        m.chat,
        { image: { url }, caption, viewOnce: true },
        { quoted: m },
      );
    } catch {
      // Si WhatsApp rechaza el modo "ver una vez", se manda normal
      await sock.sendMessage(
        m.chat,
        { image: { url }, caption },
        { quoted: m },
      );
    }
  } catch (e) {
    return m.reply("❌ No se pudo enviar la imagen. Probá de nuevo en un rato.");
  }
}

export { pluginConfig as config, handler };
