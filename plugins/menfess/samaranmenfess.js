/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { cfg, userData, menfessIsi } from "../../src/lib/features/menfess.js";
import { getDatabase } from "../../src/lib/data/database.js";

const pluginConfig = {
  name: "samaranmenfess",
  alias: ["setsamaran", "samaranmenfecaptura"],
  category: "menfess",
  description: "Configura el seudónimo que aparece en tus menfess",
  usage: ".samaranmenfess nombre",
  example: ".samaranmenfess Estrella de la Noche",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isAdmin: false,
  cooldown: 3,
  energi: 0,
  isEnabled: true,
};

async function handler(m, { text, prefix }) {
  const user = userData(m.sender);
  if (!user) return m.reply("No se encontraron los datos del usuario, inténtalo de nuevo en un momento.");
  const nama = String(text || "").trim();
  if (!nama) {
    return m.reply(
      `Seudónimo actual: *${user.menfessNama || "Alguien"}*\n\nCambiar: *${prefix}samaranmenfess Estrella Nocturna*\nBorrar: *${prefix}samaranmenfess eliminar*`,
    );
  }
  if (/^(hapus|eliminar|reset|off)$/i.test(nama)) {
    delete user.menfessNama;
    getDatabase().markDirty("users");
    return m.reply("Se eliminó el anonimato; tu menfess aparece como *Alguien*.");
  }
  if (nama.length > 20) return m.reply("El seudónimo debe tener como máximo 20 caracteres.");
  if (/[*_~`\n]/.test(nama)) return m.reply("El seudónimo no puede usar caracteres de formato (* _ ~ `).");
  const salah = menfessIsi(nama, { ...cfg(), maxPanjang: 20 });
  if (salah) return m.reply(salah);
  user.menfessNama = nama;
  getDatabase().markDirty("users");
  return m.reply(`✅ Seudónimo configurado: *${nama}*\nLos próximos menfess aparecerán como *${nama}* (tu identidad real sigue oculta).`);
}

export { pluginConfig as config, handler };
