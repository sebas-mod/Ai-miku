import { createHash } from "node:crypto";
import { grantHostCredits, MikuHostApiError } from "../../src/lib/host/client.js";

const pluginConfig = {
  name: "hostcredit",
  alias: ["hostmk", "hostcredito"],
  category: "host",
  description: "Concede MK de Miku Host a una cuenta",
  usage: ".hostcredit <usuario> <cantidad> <motivo>",
  example: ".hostcredit luna 50 bono de bienvenida",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: true,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

function stableIdempotencyKey(m) {
  const messageId = String(m.id || m.key?.id || "");
  const chatId = String(m.chat || m.key?.remoteJid || "");
  if (!messageId || !chatId) return null;
  return createHash("sha256").update(`ai-miku:${chatId}:${messageId}`).digest("hex");
}

async function handler(m) {
  if (m.isGroup) return m.reply("Este comando solo se permite en un chat privado con el bot.");
  const args = Array.isArray(m.args) ? m.args : [];
  const username = String(args[0] || "").trim();
  const amount = Number(args[1]);
  const reason = args.slice(2).join(" ").trim();
  if (!username || !Number.isSafeInteger(amount) || amount < 1 || amount > 10_000 || reason.length < 3 || reason.length > 280) {
    return m.reply(`Uso: ${m.prefix || "."}hostcredit <usuario> <cantidad> <motivo>\nEjemplo: ${m.prefix || "."}hostcredit luna 50 bono de bienvenida`);
  }
  const idempotencyKey = stableIdempotencyKey(m);
  if (!idempotencyKey) {
    return m.reply("No se pudo verificar el ID del mensaje; no ejecuté la transferencia para evitar duplicados.");
  }

  try {
    const result = await grantHostCredits({ username, amount, reason }, idempotencyKey);
    const duplicate = result.duplicate ? " (ya estaba registrada)" : "";
    return m.reply(`✅ ${result.amountMk} MK ${duplicate} para ${result.username}.\nSaldo actual: ${result.balanceMk} MK\nTransacción: ${result.transactionId}`);
  } catch (error) {
    const message = error instanceof MikuHostApiError ? error.message : "No se pudo conceder MK en Miku Host.";
    return m.reply(`❌ ${message}`);
  }
}

export { pluginConfig as config, handler };
