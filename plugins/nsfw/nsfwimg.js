import axios from "axios";
import moment from "moment-timezone";

const pluginConfig = {
  name: "nsfwimg",
  alias: [
    "pornololi","nsfwloli","pornopies","nsfwfoot","pies","pornoass","nsfwass","culo","pornobdsm","nsfwbdsm",
    "pornocum","nsfwcum","pornoero","nsfwero","pornodominar","nsfwfemdom","pornoglass","nsfwglass",
    "pornochica","nsfwgirl","pornohentai","nsfwhentai","hentai","pornorgia","nsfworgy","pornotetas","nsfwboobs","tetas",
    "pornobooty","nsfwbooty","booty","pornoecchi","nsfwecchi","ecchi","pornofurro","nsfwfurry","furro","pornotrapito","nsfwtrap","trapito",
    "pornolesbiana","nsfwlesbian","pornobragas","nsfwpanties","bragas","pornopene","nsfwpenis","pene","porno","porn",
    "pornorandom","pornrandom","pornoaleatorio","pornopechos","nsfwbreasts","pechos","pornoyaoi","nsfwyaoi","yaoi","pornoyaoi2","nsfwyaoi2","yaoi2",
    "pornoyuri","nsfwyuri","yuri","pornoyuri2","nsfwyuri2","yuri2","pornodarling","nsfwdarling","pornodragonmaid","nsfwdragonmaid",
    "pornokonosuba","nsfwkonosuba","pornopokemon","nsfwpokemon","pornotoloveru","nsfwtoloveru","pornouzaki","nsfwuzaki",
    "pornopack","nsfwpack","pornopackchica","nsfwpackgirl","packchica","pornopackchico","nsfwpackmen","packchico",
  ],
  category: "nsfw",
  description: "Envía imágenes NSFW aleatorias (solo premium)",
  usage: ".porno",
  example: ".porno",
  isOwner: false,
  isPremium: true,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

function nowWita() { return moment.tz("Asia/Makassar"); }
function isWithinSchedule(horario) {
  if (!horario?.inicio || !horario?.fin) return true;
  const now = nowWita();
  const current = now.clone();
  const start = moment.tz(horario.inicio, "HH:mm", "Asia/Makassar");
  const end = moment.tz(horario.fin, "HH:mm", "Asia/Makassar");
  current.year(start.year()).month(start.month()).date(start.date());
  if (start.isAfter(end)) {
    const endNext = end.clone().add(1, "day");
    const nowAdj = current.isBefore(start) ? current.clone().add(1, "day") : current;
    return nowAdj.isBetween(start, endNext) || nowAdj.isSame(start) || nowAdj.isSame(endNext);
  }
  return current.isBetween(start, end) || current.isSame(start) || current.isSame(end);
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

async function fetchJson(url, timeout = 15000) {
  const res = await axios.get(url, { timeout, headers: { "user-agent": "Mozilla/5.0" } });
  return res.data;
}
async function fetchBuffer(url, timeout = 20000) {
  const res = await axios.get(url, { responseType: "arraybuffer", timeout, headers: { "user-agent": "Mozilla/5.0" }, maxRedirects: 5 });
  return Buffer.from(res.data);
}

async function waifuPics(type) {
  const data = await fetchJson(`https://api.waifu.pics/nsfw/${type}`);
  return data?.url;
}
async function nekobot(type) {
  const data = await fetchJson(`https://nekobot.xyz/api/image?type=${encodeURIComponent(type)}`);
  if (!data?.success || !data?.message) throw new Error("nekobot sin resultado");
  return data.message;
}
async function purrbot(path) {
  const data = await fetchJson(`https://purrbot.site/api/img/nsfw/${path}`);
  return data?.link;
}
async function jsonPick(url) {
  const data = await fetchJson(url);
  const arr = Array.isArray(data) ? data : [];
  if (!arr.length) throw new Error("lista vacía");
  const v = pick(arr);
  if (typeof v === "string") return v;
  return v?.url || v?.link || v?.image || v?.src || v?.img;
}

const JSON_SRC = {
  ecchi: "https://raw.githubusercontent.com/GataNina-Li/GataBot-MD/master/src/JSON/ecchi.json",
  furro: "https://raw.githubusercontent.com/GataNina-Li/GataBot-MD/master/src/JSON/furro.json",
  panties: "https://raw.githubusercontent.com/GataNina-Li/GataBot-MD/master/src/JSON/panties.json",
  porno: "https://raw.githubusercontent.com/GataNina-Li/GataBot-MD/master/src/JSON/porno.json",
  pechos: "https://raw.githubusercontent.com/GataNina-Li/GataBot-MD/master/src/JSON/pechos.json",
  yaoi: "https://raw.githubusercontent.com/HasamiAini/wabot_takagisan/main/whatsapp%20bot%20takagisan/whatsapp%20bot%20takagisan/lib/Yaoi.json",
  yuri: "https://raw.githubusercontent.com/GataNina-Li/GataBot-MD/master/src/JSON/yuri.json",
  tetas: "https://raw.githubusercontent.com/GataNina-Li/GataBot-MD/master/src/JSON/tetas.json",
  booty: "https://raw.githubusercontent.com/GataNina-Li/GataBot-MD/master/src/JSON/booty.json",
  lesbians: "https://raw.githubusercontent.com/GataNina-Li/GataBot-MD/master/src/JSON/imagenlesbians.json",
  pene: "https://raw.githubusercontent.com/GataNina-Li/GataBot-MD/master/src/JSON/pene.json",
};

async function resolveUrl(cmd) {
  // waifu.pics direct
  if (cmd === "nsfwtrap" || cmd === "pornotrapito") return waifuPics("trap");
  if (cmd === "nsfwneko") return waifuPics("neko");
  if (cmd === "nsfwblowjob") return waifuPics("blowjob");
  // nekobot mappings
  if (cmd === "nsfwass" || cmd === "pornoass") return nekobot("ass");
  if (cmd === "nsfwboobs" || cmd === "pornotetas") {
    try { return await nekobot("boobs"); } catch { return jsonPick(JSON_SRC.tetas); }
  }
  if (cmd === "nsfwbooty" || cmd === "pornobooty") {
    try { return await nekobot("ass"); } catch { return jsonPick(JSON_SRC.booty); }
  }
  if (cmd === "nsfwhentai" || cmd === "pornohentai") return nekobot("hentai");
  if (cmd === "nsfwgirl" || cmd === "pornochica") return nekobot("hneko");
  if (cmd === "nsfwpussy") return nekobot("pussy");
  if (cmd === "nsfwthigh" || cmd === "pornomuslo") return nekobot("thigh");
  // json lists
  if (cmd === "nsfwecchi" || cmd === "pornoecchi") return jsonPick(JSON_SRC.ecchi);
  if (cmd === "nsfwfurry" || cmd === "pornofurro") return jsonPick(JSON_SRC.furro);
  if (cmd === "nsfwpanties" || cmd === "pornobragas") return jsonPick(JSON_SRC.panties);
  if (cmd === "porn" || cmd === "porno") return jsonPick(JSON_SRC.porno);
  if (cmd === "nsfwbreasts" || cmd === "pornopechos") return jsonPick(JSON_SRC.pechos);
  if (cmd === "nsfwlesbian" || cmd === "pornolesbiana") {
    try { return await nekobot("gone"); } catch { return jsonPick(JSON_SRC.lesbians); }
  }
  if (cmd === "nsfwpenis" || cmd === "pornopene") return jsonPick(JSON_SRC.pene);
  if (cmd === "nsfwyaoi" || cmd === "pornoyaoi") return jsonPick(JSON_SRC.yaoi);
  if (cmd === "nsfwyaoi2" || cmd === "pornoyaoi2") return purrbot("yaoi/gif");
  if (cmd === "nsfwyuri" || cmd === "pornoyuri") return jsonPick(JSON_SRC.yuri);
  if (cmd === "nsfwyuri2" || cmd === "pornoyuri2") return purrbot("yuri/gif");
  // random json
  if (cmd === "pornorandom" || cmd === "pornrandom") {
    const raw = [JSON_SRC.tetas, JSON_SRC.booty, JSON_SRC.lesbians, JSON_SRC.panties, JSON_SRC.porno];
    return jsonPick(pick(raw));
  }
  // local packs
  if (cmd === "nsfwpack" || cmd === "pornopack") return pick(PACKS.pack);
  if (cmd === "nsfwpackgirl" || cmd === "pornopackchica") return pick(PACKS.packgirl);
  if (cmd === "nsfwpackmen" || cmd === "pornopackchico") return pick(PACKS.packmen);
  // named character lists
  if (cmd === "nsfwdarling" || cmd === "pornodarling") return pick(PACKS.darling);
  if (cmd === "nsfwdragonmaid" || cmd === "pornodragonmaid") return pick(PACKS.dragonmaid);
  if (cmd === "nsfwkonosuba" || cmd === "pornokonosuba") return pick(PACKS.konosuba);
  if (cmd === "nsfwpokemon" || cmd === "pornopokemon") return pick(PACKS.pokemon);
  if (cmd === "nsfwtoloveru" || cmd === "pornotoloveru") return pick(PACKS.toloveru);
  if (cmd === "nsfwuzaki" || cmd === "pornouzaki") return pick(PACKS.uzaki);

  // generic fallbacks for commands that originally used module-gatadios
  const generic = {
    nsfwloli: "hneko", pornololi: "hneko",
    nsfwfoot: "feet", pornopies: "feet",
    nsfwbdsm: "hentai", pornobdsm: "hentai",
    nsfwcum: "gone", pornocum: "gone",
    nsfwero: "paizuri", pornoero: "paizuri",
    nsfwfemdom: "hentai", pornodominar: "hentai",
    nsfwglass: "hentai", pornoglass: "hentai",
    nsfworgy: "hentai", pornorgia: "hentai",
  };
  const t = generic[cmd];
  if (t) {
    if (["feet"].includes(t)) {
      // nekobot has no feet; try waifu.pics neko as safe fallback
      return waifuPics("neko");
    }
    return nekobot(t);
  }
  return null;
}

async function handler(m, { sock, db, command }) {
  if (!m.isGroup) return m.reply("❌ Este comando solo funciona en grupos.");
  const group = (await db.getGroup(m.chat)) || {};
  if (!group.nsfw && !group.modohorny) {
    return m.reply("🔞 El modo NSFW/+18 está desactivado en este grupo.\nUn admin puede activarlo con: *.activar nsfw*");
  }
  if (!isWithinSchedule(group.horarioNsfw)) {
    const { inicio, fin } = group.horarioNsfw;
    return m.reply(`⚠️ Este comando solo funciona en el horario habilitado en este grupo: ${inicio} a ${fin}`);
  }

  const cmd = String(command || "").toLowerCase();
  await m.react?.("⏳");
  try {
    const url = await resolveUrl(cmd);
    if (!url) return m.reply(`❌ No se encontró fuente para: ${cmd}`);
    const caption = `🔞 Contenido +18\nPremium: ${m.isPremium ? "✅" : "❌"}`;
    const isGif = /\.gif(\?|$)/i.test(url);
    if (isGif) {
      await sock.sendMessage(m.chat, { video: { url }, gifPlayback: true, caption }, { quoted: m });
    } else {
      await sock.sendMessage(m.chat, { image: { url }, caption }, { quoted: m });
    }
    await m.react?.("✅");
  } catch (e) {
    await m.react?.("❌");
    await m.reply(`❌ Error al obtener contenido +18.\n\n${e?.message || e}`);
  }
}

const PACKS = {
  pack: [
    "https://i.imgur.com/XbW7FO2.jpg","https://i.imgur.com/ciuzM98.jpg","https://i.imgur.com/uHsrrrx.jpg","https://i.imgur.com/PVi8YDi.jpg",
    "https://i.imgur.com/FLC3ZXE.jpg","https://i.imgur.com/54m52tX.jpg","https://i.imgur.com/OsxYPgQ.jpg","https://i.imgur.com/vpw6Xnr.jpg",
    "https://i.imgur.com/aAyPrZx.jpg","https://i.imgur.com/Gh3ORCd.jpg","https://i.imgur.com/rjGhygM.jpg","https://i.imgur.com/zdHVFEI.jpg",
    "https://i.imgur.com/kAplnSG.jpg","https://i.imgur.com/15UiO8o.jpg","https://i.imgur.com/qjjyr6G.jpg","https://i.imgur.com/bQZRhBU.jpg",
    "https://i.imgur.com/0MhmmF4.jpg","https://i.imgur.com/2MX4wvq.jpg","https://i.imgur.com/HYL5ggu.jpg","https://i.imgur.com/7ZjOD2a.jpg",
    "https://i.imgur.com/zbEUy3m.jpg","https://i.imgur.com/tZ6vlg6.jpg","https://i.imgur.com/jdPns8O.jpg","https://i.imgur.com/VyjBQHT.jpg",
    "https://i.imgur.com/ozAGqBD.jpg","https://i.imgur.com/DsSj9S1.jpg","https://i.imgur.com/KYHpjNc.jpg",
  ],
  packgirl: [
    "https://i.imgur.com/mwLJaxU.jpg","https://i.imgur.com/9ptmlPl.jpg","https://i.imgur.com/38tVliz.jpg","https://i.imgur.com/2NqCKE3.jpg",
    "https://i.imgur.com/pveviMG.jpg","https://i.imgur.com/d71dnkv.jpg","https://i.imgur.com/cr7Ypj1.jpg","https://i.imgur.com/jAxzCj4.jpg",
    "https://i.imgur.com/xokuFLf.jpg","https://i.imgur.com/Hi4zLaf.jpg","https://i.imgur.com/OlaQtwW.jpg","https://i.imgur.com/Dm4GLuF.jpg",
    "https://i.imgur.com/k6Y2E9b.jpg","https://i.imgur.com/1rk7jdu.jpg","https://i.imgur.com/TFmEVPc.jpg","https://i.imgur.com/0XefLlJ.jpg",
    "https://i.imgur.com/bwa9LYZ.jpg","https://i.imgur.com/WgrpTmg.jpg","https://i.imgur.com/Z5f5YAw.jpg","https://i.imgur.com/xEuBtPO.jpg",
    "https://i.imgur.com/NA0fHxn.jpg","https://i.imgur.com/InueCKQ.jpg","https://i.imgur.com/3syOcHe.jpg","https://i.imgur.com/N1dgels.jpg",
    "https://i.imgur.com/IxKAJaV.jpg","https://i.imgur.com/8VrxL1d.jpg","https://i.imgur.com/8B4Y0bG.jpg","https://i.imgur.com/wgkGOjF.jpg",
    "https://i.imgur.com/765Wi6q.jpg","https://i.imgur.com/5joeWnm.jpg","https://i.imgur.com/71fjmmM.jpg","https://i.imgur.com/cAuKeyZ.jpg",
    "https://i.imgur.com/SDZ2Hs5.jpg","https://i.imgur.com/skkEyqI.jpg","https://i.imgur.com/6dXFsBW.jpg","https://i.imgur.com/6CeG9ZX.jpg",
  ],
  packmen: [
    "https://i.imgur.com/TK0qLAu.jpg","https://i.imgur.com/q8lKT40.jpg","https://i.imgur.com/OwWdL9u.jpg","https://i.imgur.com/Er7WiQo.jpg",
    "https://i.imgur.com/u4y0q4P.jpg","https://i.imgur.com/y8y4PPr.jpg","https://i.imgur.com/qgfLlRY.jpg","https://i.imgur.com/irgyUTD.jpg",
    "https://i.imgur.com/uXrqfBl.jpg","https://i.imgur.com/lgXjetf.jpg","https://i.imgur.com/81QLh8s.jpg","https://i.imgur.com/R3AlYe1.jpg",
    "https://i.imgur.com/a2Myr3F.jpg","https://i.imgur.com/Wp9cgGw.jpg","https://i.imgur.com/ggKUnxt.jpg","https://i.imgur.com/eCJNWBl.jpg",
    "https://i.imgur.com/6lcrBQB.jpg","https://i.imgur.com/eSSbXJ1.jpg","https://i.imgur.com/tNyvzyO.jpg",
  ],
  // small curated lists (original referenced global.*; kept minimal/local)
  darling: ["https://i.imgur.com/6CeG9ZX.jpg"],
  dragonmaid: ["https://i.imgur.com/6dXFsBW.jpg"],
  konosuba: ["https://i.imgur.com/skkEyqI.jpg"],
  pokemon: ["https://i.imgur.com/SDZ2Hs5.jpg"],
  toloveru: ["https://i.imgur.com/cAuKeyZ.jpg"],
  uzaki: ["https://i.imgur.com/71fjmmM.jpg"],
};

export default { config: pluginConfig, handler };
