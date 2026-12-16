import { createHostUser, MikuHostApiError } from "../../src/lib/host/client.js";

const pluginConfig = {
  name: "hostuser",
  alias: ["hostcrearusuario", "hostalta"],
  category: "host",
  description: "Crea una cuenta de usuario en Miku Host",
  usage: ".hostuser <usuario> <nombre visible> CONFIRMAR",
  example: ".hostuser luna Luna Bot CONFIRMAR",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: true,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m) {
  if (m.isGroup) return m.reply("Por seguridad, la contraseña solo puede generarse desde un chat privado con el bot.");
  const args = Array.isArray(m.args) ? m.args : [];
  const confirm = String(args.at(-1) || "").trim();
  const username = String(args[0] || "").trim();
  const displayName = args.slice(1, -1).join(" ").trim();
  if (!username || !displayName || confirm !== "CONFIRMAR") {
    return m.reply(
      `Revisa los datos antes de crear la cuenta.\n` +
      `Para confirmar exactamente usuario y nombre, ejecuta:\n` +
      `${m.prefix || "."}hostuser <usuario> <nombre visible> CONFIRMAR\n` +
      `Ejemplo: ${m.prefix || "."}hostuser luna Luna Bot CONFIRMAR\n` +
      `La contraseña temporal se enviará a este chat privado y puede quedar en su historial.`
    );
  }
  if (username.length < 3 || username.length > 32 || !/^[A-Za-z0-9_.-]+$/.test(username)) {
    return m.reply("El nombre de usuario debe tener entre 3 y 32 caracteres y usar solo letras, números, punto, guion o guion bajo.");
  }
  if (displayName.length > 80) return m.reply("El nombre visible no puede superar 80 caracteres.");

  try {
    const created = await createHostUser({ username, displayName });
    return m.reply(
      `✅ Cuenta Miku Host creada\n` +
      `Usuario: ${created.username}\n` +
      `Contraseña temporal: ${created.temporaryPassword}\n` +
      `Debe cambiarla en el primer inicio de sesión. Este mensaje puede quedar en el historial del chat: no lo reenvíes ni lo compartas; elimina el mensaje cuando ya no lo necesites.`
    );
  } catch (error) {
    const message = error instanceof MikuHostApiError ? error.message : "No se pudo crear la cuenta en Miku Host.";
    return m.reply(`❌ ${message}`);
  }
}

export { pluginConfig as config, handler };
