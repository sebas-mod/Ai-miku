import { checkHostHealth, MikuHostApiError } from "../../src/lib/host/client.js";

const pluginConfig = {
  name: "hoststatus",
  alias: ["hostping", "mikuhoststatus"],
  category: "host",
  description: "Comprueba el estado público de la API de Miku Host",
  usage: ".hoststatus",
  example: ".hoststatus",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: true,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

async function handler(m) {
  if (m.isGroup) return m.reply("Este comando solo se permite en un chat privado con el bot.");
  try {
    const health = await checkHostHealth();
    const database = health.database === "connected" ? "conectada" : "no disponible";
    return m.reply(`Miku Host API: ${health.ok ? "respondió" : "no disponible"}\nBase de datos: ${database}\nServicio: ${health.service || "desconocido"}`);
  } catch (error) {
    const message = error instanceof MikuHostApiError ? error.message : "No se pudo consultar el estado de Miku Host.";
    return m.reply(`Miku Host no está verificado: ${message}`);
  }
}

export { pluginConfig as config, handler };
