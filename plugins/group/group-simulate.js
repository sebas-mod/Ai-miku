/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import config from "../../config.js";
import { sendWelcomeMessage } from "./group-welcome.js";
import { sendGoodbyeMessage } from "./group-goodbye.js";

const pluginConfig = {
  name: "simulate",
  alias: [
    "simular",
    "sim",
    "simwelcome",
    "simulwelcome",
    "simularbienvenida",
    "simularwelcome",
    "simbye",
    "simulbye",
    "simularbye",
    "simularsalida",
    "simulacion",
  ],
  category: "group",
  description: "Simula el mensaje de bienvenida o despedida de un miembro",
  usage: ".simulate welcome @user / .simulate bye @user",
  example: ".simulate bye @user",
  isOwner: false,
  isPremium: false,
  isGroup: true,
  isPrivate: false,
  isAdmin: false,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { sock, command }) {
  const prefix = m.prefix || config.command?.prefix || ".";
  const cmd = (command || "").toLowerCase();
  const arg = (m.args?.[0] || "").toLowerCase().trim();
  const byeWords = ["bye", "salida", "despedida", "goodbye", "adios"];
  const isBye =
    /bye|goodbye|salida|despedida/.test(cmd) || byeWords.includes(arg);

  const targets = [...(m.mentionedJid || [])];
  if (!targets.length && m.quoted?.sender) targets.push(m.quoted.sender);
  if (!targets.length) targets.push(m.sender);
  const target = targets[0];

  if (!m.isGroup) return m.reply("Este comando solo funciona en grupos.");

  let metadata = m.groupMetadata;
  if (!metadata) {
    try {
      metadata = await sock.groupMetadata(m.chat);
    } catch { }
  }
  if (!metadata) return m.reply("No pude leer los datos de este grupo.");

  const participants = Array.isArray(metadata.participants)
    ? metadata.participants
    : [];
  const isPresent = participants.some(
    (p) => (p.id || p.jid || "").split("@")[0] === target.split("@")[0],
  );
  const list = isBye
    ? participants.filter(
      (p) => (p.id || p.jid || "").split("@")[0] !== target.split("@")[0],
    )
    : isPresent
      ? participants
      : [...participants, { id: target }];

  const groupMeta = { ...metadata, participants: list };

  if (isBye) {
    await sendGoodbyeMessage(sock, m.chat, target, groupMeta, {
      simulate: true,
    });
  } else {
    await sendWelcomeMessage(sock, m.chat, target, groupMeta, {
      simulate: true,
    });
  }
}

handler.help = [
  "simulate welcome @user",
  "simulate bye @user",
  "simwelcome @user",
  "simbye @user",
];
handler.tags = ["group"];
handler.config = pluginConfig;
export { pluginConfig as config, handler };
