/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { store, numOf } from "../../src/lib/features/menfess.js";

const pluginConfig = {
  name: "cekmenfess",
  alias: ['verificarmenfess'],
  category: "menfess",
  description: "(Dueño) ve el remitente y el contenido de la conversación de menfess",
  usage: ".cekmenfess ID",
  example: ".cekmenfess AB12C",
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  cooldown: 0,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { text }) {
  const k = store();
  const id = String(text || "").trim().toUpperCase();
  const d = k.menfess[id];
  if (!d) return m.reply("ID menfess no encontrado.");
  const w = (t) => new Date(t).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });
  const log = (d.log || [{ by: "a", t: d.t, pesan: d.pesan }])
    .map((x) => `[${w(x.t)}] ${x.by === "a" ? "Remitente" : "Destinatario"}: ${x.pesan}`)
    .join("\n");
  return m.reply(
    `🍰 *MENFESS ${id}*\n\nDe: ${numOf(d.from)}\nA: ${numOf(d.to)}\nTiempo: ${w(d.t)}\nEstado: ${d.tutup ? "retirado" : "activo"}${d.dilapor ? " · reportado" : ""}${d.terungkap ? " · identidad revelada" : ""}\n\n${log}`,
  );
}

export { pluginConfig as config, handler };
