import config from "../../config.js";

const pluginConfig = {
  name: "reactchv5",
  alias: ["rchv5", "reactcanalv5", "reaccionarcanalv5"],
  category: "tools",
  description: "Reacciona a una publicación de un canal de WhatsApp usando React Channel V5",
  usage: ".reactchv5 <enlace de la publicación> [reacción]",
  example: ".reactchv5 https://whatsapp.com/channel/0029.../123 ❤️",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 1,
  isEnabled: true,
};

const API_URL = "https://api-cloud.my.id/tools/reactchv5";
const DEFAULT_REACTION = "👍";
const REQUEST_TIMEOUT_MS = 25000;

function getApiKey() {
  return String(process.env.API_CLOUD_KEY || config.APIkey?.apiCloud || "").trim();
}

function errorMessage(data, fallback) {
  const message = data?.message || data?.msg || data?.error || fallback;
  return String(message).replaceAll(getApiKey(), "[clave oculta]");
}

async function handler(m, { text = "", prefix, command } = {}) {
  const p = prefix || m.prefix || ".";
  const cmd = command || m.command || pluginConfig.name;
  const parts = String(text || m.text || "").trim().split(/\s+/).filter(Boolean);
  const rawUrl = parts.shift();
  const reaction = parts.join(" ").trim() || DEFAULT_REACTION;

  if (!rawUrl) {
    return m.reply(
      `Uso: ${p}${cmd} <enlace de la publicación> [reacción]\n` +
        `Ejemplo: ${p}${cmd} https://whatsapp.com/channel/0029.../123 ❤️`,
    );
  }

  let postUrl;
  try {
    postUrl = new URL(rawUrl);
  } catch {
    return m.reply("Ese enlace no parece una URL válida. Copia el enlace directo de la publicación del canal.");
  }

  const host = postUrl.hostname.toLowerCase();
  if (!(["whatsapp.com", "www.whatsapp.com"].includes(host) && postUrl.pathname.includes("/channel/"))) {
    return m.reply("El enlace debe ser una publicación de un canal de WhatsApp, por ejemplo: https://whatsapp.com/channel/ID/POST_ID");
  }
  if (postUrl.protocol !== "https:") {
    return m.reply("Por seguridad, usa un enlace HTTPS de WhatsApp.");
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    return m.reply(
      "Falta configurar la clave de api-cloud.my.id. Añádela como `APIkey.apiCloud` en `src/settings/apikey.js` " +
        "o como variable de entorno `API_CLOUD_KEY` y vuelve a intentarlo.",
    );
  }

  const apiUrl = new URL(API_URL);
  apiUrl.searchParams.set("url", postUrl.toString());
  apiUrl.searchParams.set("reaction", reaction);
  apiUrl.searchParams.set("apikey", apiKey);

  await m.react?.("⏳").catch?.(() => {});
  try {
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const raw = await response.text();
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      data = { message: raw };
    }

    const apiRejected = data?.success === false || data?.status === false ||
      ["error", "failed", "fail"].includes(String(data?.status || "").toLowerCase()) || Boolean(data?.error);
    if (!response.ok || apiRejected) {
      throw new Error(errorMessage(data, `El servicio respondió HTTP ${response.status}.`));
    }

    await m.react?.("✅").catch?.(() => {});
    return m.reply(
      `✅ Reacción enviada al canal.\n` +
        `• Reacción: ${reaction}\n` +
        `• Publicación: ${postUrl.toString()}`,
    );
  } catch (error) {
    console.error("[REACTCHV5]", error?.message || error);
    await m.react?.("❌").catch?.(() => {});
    const message = error?.name === "TimeoutError" || error?.name === "AbortError"
      ? "El servicio tardó demasiado en responder. Inténtalo de nuevo más tarde."
      : error?.message || "No se pudo enviar la reacción.";
    return m.reply(`❌ No se pudo reaccionar a la publicación. ${message}`);
  }
}

export { pluginConfig as config, handler };
export default { config: pluginConfig, handler };
