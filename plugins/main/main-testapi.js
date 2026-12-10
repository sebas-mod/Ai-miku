/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import axios from "axios";
import config from "../../config.js";

const API_URL = "https://api-gura-test.onrender.com/api/test";

const pluginConfig = {
  name: "testapi",
  alias: ["testendpoint", "testgura", "gura", "apigura", "estadoapi"],
  category: "main",
  description: "Prueba el endpoint de la API Gura y muestra su estado",
  usage: ".testapi",
  example: ".testapi",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

function formatList(items, max = 15) {
  const list = items.slice(0, max).map((item) => {
    const motivo = item.motivo ? ` (${item.motivo})` : "";
    return `> ◦ *${item.nombre}* — ${item.categoria}${motivo}`;
  });
  if (items.length > max) list.push(`> ◦ _…y ${items.length - max} más_`);
  return list.join("\n");
}

async function handler(m) {
  const started = Date.now();
  let res;
  try {
    res = await axios.get(API_URL, { timeout: 30000 });
  } catch (err) {
    const status = err?.response?.status || "sin respuesta";
    const ms = Date.now() - started;
    return m.reply(
      `🔌 *TEST DE ENDPOINT*\n\n` +
        `🌐 ${API_URL}\n` +
        `📡 Estado: ❌ *${status}*\n` +
        `⏱️ Tiempo: *${ms} ms*\n\n` +
        `> No se pudo conectar con la API. Revisa si el servicio está activo.`,
    );
  }

  const ms = Date.now() - started;
  const data = res.data || {};
  const result = data.result || {};
  const resumen = result.resumen || {};
  const operativos = Array.isArray(result.operativos) ? result.operativos : [];
  const noOperativos = Array.isArray(result.noOperativos)
    ? result.noOperativos
    : [];

  let msg = `🔌 *TEST DE ENDPOINT*\n\n`;
  msg += `🌐 ${API_URL}\n`;
  msg += `📡 Estado: ✅ *${res.status} OK*\n`;
  msg += `⏱️ Tiempo: *${ms} ms*\n`;
  msg += `🚀 Respuesta: *${data.status ? "activa" : "inactiva"}*\n\n`;

  msg += `📊 *RESUMEN*\n`;
  msg += `> ◦ Total: *${resumen.total ?? "?"}*\n`;
  msg += `> ◦ Operativos: *${resumen.operativos ?? operativos.length}* ✅\n`;
  msg += `> ◦ No operativos: *${resumen.noOperativos ?? noOperativos.length}* ❌\n`;

  if (noOperativos.length) {
    msg += `\n❌ *NO OPERATIVOS*\n${formatList(noOperativos)}\n`;
  }

  msg += `\n> ${config.bot?.name || "Ai Miku"} • ${new Date().toLocaleString("es-AR")}`;

  await m.reply(msg);
}

handler.help = ["testapi"];
handler.tags = ["main"];
handler.config = pluginConfig;
export { pluginConfig as config, handler };
