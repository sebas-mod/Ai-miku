import config from "../../config.js";

const pluginConfig = {
  name: "miku",
  alias: ["mikuai", "asistente"],
  category: "ai",
  description: "Habla con Miku usando Groq; también responde si escribes Miku al inicio del mensaje",
  usage: ".miku <pregunta>",
  example: ".miku explícame cómo funciona un agujero negro",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

const API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
const MAX_INPUT_CHARS = 6000;
const MAX_OUTPUT_CHARS = 3500;
const MAX_HISTORY_MESSAGES = 10;
const COOLDOWN_MS = 1500;
const histories = new Map();
const lastRequestAt = new Map();

const SYSTEM_PROMPT = [
  "Tu nombre es Miku y eres la asistente amable y útil del bot Ai Miku.",
  "Responde siempre en español claro, con tono cálido y directo; evita respuestas demasiado largas si no hacen falta.",
  "Ayuda con preguntas generales y explica cómo usar el bot cuando conozcas el comando.",
  "No inventes comandos ni afirmes haber ejecutado acciones que no puedes realizar.",
  "Si no sabes un comando exacto, recomienda .menu o .help <comando>.",
].join(" ");

function getApiKey() {
  return String(process.env.GROQ_API_KEY || config.APIkey?.groq || "").trim();
}

function getConversationKey(m) {
  return `${m.chat || "chat"}:${m.sender || "user"}`;
}

async function react(m, emoji) {
  if (typeof m.react !== "function") return;
  try {
    await m.react(emoji);
  } catch {}
}

function normalizeForWhatsApp(text) {
  return String(text || "")
    .replace(/^#{1,6}\s*(.+)$/gm, (_, title) => `*${title.trim()}*`)
    .replace(/\*\*(.+?)\*\*/g, "*$1*")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function rememberHistory(key, history) {
  histories.set(key, history.slice(-MAX_HISTORY_MESSAGES));
  if (histories.size > 500) {
    const oldestKey = histories.keys().next().value;
    if (oldestKey) histories.delete(oldestKey);
  }
}

async function answerWithGroq(m, prompt) {
  const apiKey = getApiKey();
  if (!apiKey) {
    await m.reply(
      "Miku todavía no está conectada: configura la variable segura GROQ_API_KEY en el entorno donde se ejecuta el bot y vuelve a intentarlo.",
    );
    return;
  }

  const key = getConversationKey(m);
  const now = Date.now();
  const previousRequest = lastRequestAt.get(key) || 0;
  if (now - previousRequest < COOLDOWN_MS) {
    await m.reply("Dame un segundo y te respondo.");
    return;
  }
  lastRequestAt.set(key, now);

  const history = histories.get(key) || [];
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history,
    { role: "user", content: prompt.slice(0, MAX_INPUT_CHARS) },
  ];

  await react(m, "⏳");

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        max_completion_tokens: 600,
        reasoning_effort: "low",
        stream: false,
      }),
      signal: AbortSignal.timeout(35000),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data?.error?.message || "Groq rechazó la solicitud.";
      if (response.status === 401 || response.status === 403) {
        throw new Error("La clave de Groq no es válida o no tiene acceso al modelo.");
      }
      if (response.status === 429) {
        throw new Error("Se alcanzó el límite temporal de Groq; espera un momento e inténtalo otra vez.");
      }
      throw new Error(`${message} (HTTP ${response.status})`);
    }

    const rawAnswer = data?.choices?.[0]?.message?.content;
    const answer = normalizeForWhatsApp(rawAnswer);
    if (!answer) throw new Error("Groq devolvió una respuesta vacía.");

    rememberHistory(key, [
      ...history,
      { role: "user", content: prompt.slice(0, MAX_INPUT_CHARS) },
      { role: "assistant", content: answer },
    ]);

    const clipped = answer.length > MAX_OUTPUT_CHARS
      ? `${answer.slice(0, MAX_OUTPUT_CHARS)}\n\n[Respuesta recortada]`
      : answer;
    await m.reply(clipped);
    await react(m, "✅");
  } catch (error) {
    const message = error.name === "TimeoutError" || error.name === "AbortError"
      ? "Groq tardó demasiado en responder. Inténtalo de nuevo en unos segundos."
      : error.message || "No pude conectarme con la IA.";
    console.error("[MIKU AI]", message);
    await react(m, "❌");
    await m.reply(`No pude responder esta vez. ${message}`);
  }
}

function showHelp(m, prefix = ".") {
  return m.reply(
    `¡Hola! Soy Miku, tu asistente.\n\n` +
      `• Escribe *${prefix}miku* seguido de tu pregunta.\n` +
      `• También puedes empezar el mensaje con *Miku* o *Hola Miku*.\n` +
      `• Usa *${prefix}miku reset* para borrar el contexto de esta conversación.`,
  );
}

async function handler(m) {
  const prefix = m.prefix || ".";
  const prompt = (m.args || []).join(" ").trim() || (m.quoted?.text || "").trim();
  if (!prompt) return showHelp(m, prefix);

  if (/^(?:reset|reiniciar|olvida(?:r)?)(?:\s+chat)?$/i.test(prompt)) {
    histories.delete(getConversationKey(m));
    return m.reply("Listo, olvidé el contexto de esta conversación.");
  }

  await answerWithGroq(m, prompt);
}

async function handleNaturalTrigger(m, { prompt = "" } = {}) {
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) {
    await m.reply("¡Hola! Soy Miku. Puedes preguntarme algo o escribirme *Miku* seguido de tu pregunta.");
    return true;
  }

  if (/^(?:reset|reiniciar|olvida(?:r)?)(?:\s+chat)?$/i.test(cleanPrompt)) {
    histories.delete(getConversationKey(m));
    await m.reply("Listo, olvidé el contexto de esta conversación.");
    return true;
  }

  await answerWithGroq(m, cleanPrompt);
  return true;
}

export { pluginConfig as config, handler, handleNaturalTrigger };
