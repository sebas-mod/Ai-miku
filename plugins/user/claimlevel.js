/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../../src/lib/data/database.js";
import { calculateLevel, getRankInfo } from "../../src/lib/data/level.js";

const pluginConfig = {
  name: "claimlevel",
  alias: ["recompensanivel", "premionivel", "nivelmascota", "claimnivel"],
  category: "user",
  description: "Reclama el cofre de recompensa cada 5 niveles",
  usage: ".claimlevel",
  example: ".claimlevel",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  isRegistered: true,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

async function handler(m) {
  const db = getDatabase();
  const user = db.getUser(m.sender) || db.setUser(m.sender);
  const rpgGlobal = global.db?.data?.users?.[m.sender] || {};
  const exp = Math.max(Number(user.exp) || 0, Number(rpgGlobal.exp) || 0);
  const level = calculateLevel(exp);

  if (!Array.isArray(user.claimedLevelMilestones)) {
    user.claimedLevelMilestones = [];
  }

  const unlockedMilestones = [];
  for (let lv = 5; lv <= level; lv += 5) {
    if (!user.claimedLevelMilestones.includes(lv)) {
      unlockedMilestones.push(lv);
    }
  }

  if (!unlockedMilestones.length) {
    const nextMilestone = (Math.floor(level / 5) + 1) * 5;
    return m.reply(
      `╭─── ❖ 『 📦 *COFRE DE HITO DE NIVEL* 』 ❖\n` +
      `│ ✦ Tu nivel: *Nv.${level}*\n` +
      `│ ✦ ¡Has reclamado todos los cofres de hitos disponibles!\n` +
      `│ 🎯 *Próximo objetivo de cofre:* *Nv.${nextMilestone}* (Te faltan ${nextMilestone - level} niveles)\n` +
      `╰──────────────────────────❖`
    );
  }

  let totalKoin = 0;
  let totalEnergi = 0;
  let totalCrate = 0;

  for (const ms of unlockedMilestones) {
    totalKoin += ms * 3500;
    totalEnergi += Math.max(3, Math.floor(ms / 5) * 2);
    totalCrate += 1;
    user.claimedLevelMilestones.push(ms);
  }

  user.koin = (Number(user.koin) || 0) + totalKoin;
  if (user.energi !== -1) user.energi = (Number(user.energi) || 0) + totalEnergi;
  if (!user.inventory) user.inventory = {};
  user.inventory.mythic = (Number(user.inventory.mythic) || 0) + totalCrate;

  if (global.db?.data?.users?.[m.sender]) {
    global.db.data.users[m.sender].money = (Number(global.db.data.users[m.sender].money) || 0) + totalKoin;
    global.db.data.users[m.sender].mythic = (Number(global.db.data.users[m.sender].mythic) || 0) + totalCrate;
  }

  await db.save();
  const rank = getRankInfo(level);

  await m.react("🎁");
  return m.reply(
    `╭─── ❖ 『 🎁 *¡HITO RECLAMADO!* 』 ❖\n` +
    `│ 👤 *Aventurero:* *${user.regName || user.name || m.pushName}*\n` +
    `│ 🎖️ *Rango:* ${rank.title} (Nv.${level})\n` +
    `│ 🔓 *Hitos reclamados:* Nv.${unlockedMilestones.join(", Nv.")}\n` +
    `├─── ❖ 『 💎 *COFRE ASTRAL LLENO* 』 ❖\n` +
    `│ 💰 *Monedas:* +Rp ${totalKoin.toLocaleString("es-ES")}\n` +
    `│ ⚡ *Energía:* +${totalEnergi} Energía\n` +
    `│ 📦 *Cofre mítico:* +${totalCrate} Cofre\n` +
    `╰──────────────────────────❖\n` +
    `_✦ Sigue aumentando tu nivel para abrir cofres en el Nv.${(Math.floor(level / 5) + 1) * 5}!_`
  );
}

export { pluginConfig as config, handler };
