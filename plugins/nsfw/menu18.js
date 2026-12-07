import moment from "moment-timezone";
import { fetchThumb } from "../../src/lib/core/media.js";
import { prepareWAMessageMedia, generateWAMessageFromContent } from "@rexxhayanasi/elaina-baileys";
import { getDatabase } from "../../src/lib/data/database.js";

const pluginConfig = {
  name: "menu18",
  alias: [
    "menu+18","menu18",
    "pornovid","nsfwvid","videoxxx",
    "pornovid2","nsfwvid2","videoxxx2",
    "pornovidlesbi","nsfwvidlesbi","videolesbi",
    "pornovidgay","nsfwvidgay","videogay",
    "pornovidbisexual","nsfwvidbisexual","videobisexual",
    "pornovidrandom","nsfwvidrandom","videorandom",
    "tetas","pornotetas","nsfwboobs","pornpechos","pornopechos","nsfwbreasts",
    "trasero","pornoass","nsfwass","pornobooty","nsfwbooty",
    "pene","pornopene","nsfwpenis",
    "porno","porn","pornorandom","porngorandom","pornoaleatorio",
    "pussy","pornopussy","nsfwpussy",
    "hentai","pornohentai","nsfwhentai",
    "pies","pornopies","nsfwfoot",
    "anal","pornoanal","nsfwanal",
    "trapito","pornotrapito","nsfwtrap",
    "yaoi","pornoyaoi","nsfwyaoi",
    "ecchi","pornoecchi","nsfwecchi",
    "lesbiana","pornolesbiana","nsfwlesbian",
    "pack","pornopack","nsfwpack",
    "packchica","pornopackchica","nsfwpackgirl",
    "packchico","pornopackchico","nsfwpackmen",
    "bragas","pornobragas","nsfwpanties",
    "yuri","pornoyuri","nsfwyuri",
    "furro","pornofurro","nsfwfurry",
    "pornoorgy","nsfworgy","orgia",
    "pornoneko","nsfwneko"
  ],
  category: "nsfw",
  description: "Muestra el menú +18 (solo owner puede activar/desactivar)",
  usage: ".menu18",
  example: ".menu18",
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

const VIDEOS = {
  pornovid: [
    "https://l.top4top.io/m_2235dduf01.mp4","https://a.top4top.io/m_2235268m61.mp4","https://b.top4top.io/m_2235k7hze2.mp4",
    "https://c.top4top.io/m_2235lxohb3.mp4","https://d.top4top.io/m_2235jwd2e4.mp4","https://e.top4top.io/m_2235h5b1z5.mp4",
    "https://f.top4top.io/m_2235gihcu6.mp4","https://l.top4top.io/m_2235dp7m41.mp4","https://a.top4top.io/m_2235zxue82.mp4",
    "https://b.top4top.io/m_2235m3bhf3.mp4","https://c.top4top.io/m_2235vjyio4.mp4","https://d.top4top.io/m_2235m9tdu5.mp4",
    "https://e.top4top.io/m_2235y2kon6.mp4","https://f.top4top.io/m_2235rhid57.mp4","https://g.top4top.io/m_2235zgsqf8.mp4",
    "https://i.top4top.io/m_2235drxxg10.mp4","https://d.top4top.io/m_2235fzynm1.mp4","https://e.top4top.io/m_22354t3zk2.mp4",
    "https://f.top4top.io/m_2235gyxgh3.mp4","https://g.top4top.io/m_22357cmft4.mp4","https://i.top4top.io/m_2235mcizm6.mp4",
    "https://j.top4top.io/m_2235gwsn17.mp4","https://k.top4top.io/m_2235gzzjc8.mp4","https://a.top4top.io/m_2235l9y1310.mp4",
    "https://l.top4top.io/m_2235r1opz1.mp4","https://a.top4top.io/m_22358cuuu2.mp4","https://b.top4top.io/m_22350c9br3.mp4",
    "https://c.top4top.io/m_22355p2js4.mp4","https://d.top4top.io/m_2235lv7415.mp4","https://e.top4top.io/m_2235q8z3f6.mp4",
    "https://b.top4top.io/m_22358oas31.mp4","https://c.top4top.io/m_2235xg7o62.mp4","https://d.top4top.io/m_2235ut91p3.mp4",
    "https://e.top4top.io/m_22352ktoj4.mp4","https://f.top4top.io/m_2235hcqj65.mp4","https://g.top4top.io/m_2235j81s76.mp4",
  ],
  pornovid2: [
    "https://l.top4top.io/m_22572kvnt0.mp4","https://a.top4top.io/m_22741bntt0.mp4","https://g.top4top.io/m_2274ss8270.mp4",
    "https://h.top4top.io/m_22746h8370.mp4","https://c.top4top.io/m_2274k1olx1.mp4","https://k.top4top.io/m_2274iu8ph1.mp4",
    "https://c.top4top.io/m_2274813w23.mp4","https://g.top4top.io/m_2274qzr5b5.mp4","https://k.top4top.io/m_2274znr525.mp4",
    "https://j.top4top.io/m_22744mccx0.mp4","https://g.top4top.io/m_2274dkhny3.mp4","https://i.top4top.io/m_2257a87ov0.mp4",
    "https://k.top4top.io/m_2257xoco60.mp4","https://i.top4top.io/m_2257uqopw1.mp4","https://b.top4top.io/m_2257p8fdg0.mp4",
    "https://c.top4top.io/m_2257ju33j0.mp4","https://a.top4top.io/m_2257showp0.mp4","https://b.top4top.io/m_22578syiy0.mp4",
    "https://a.top4top.io/m_22576ni620.mp4","https://f.top4top.io/m_2257f9mcv1.mp4","https://e.top4top.io/m_2257efy1t0.mp4",
    "https://b.top4top.io/m_2257kc2960.mp4","https://b.top4top.io/m_2257oe6hv0.mp4","https://h.top4top.io/m_2257zsfo91.mp4",
    "https://b.top4top.io/m_2257pugx00.mp4","https://i.top4top.io/m_225756xso0.mp4","https://h.top4top.io/m_22573rdw80.mp4",
    "https://f.top4top.io/m_2235sxi5y1.mp4","https://f.top4top.io/m_2257ofv9s0.mp4","https://e.top4top.io/m_2257scyvl1.mp4",
    "https://e.top4top.io/m_2257di15t0.mp4","https://d.top4top.io/m_225754y5s0.mp4","https://j.top4top.io/m_22573jxk20.mp4",
    "https://d.top4top.io/m_2257puxyo0.mp4","https://e.top4top.io/m_2257bb1an0.mp4","https://a.top4top.io/m_2257utyrp0.mp4",
    "https://b.top4top.io/m_22571xiss0.mp4","https://a.top4top.io/m_2257tgfkz0.mp4","https://a.top4top.io/m_2263r7okf0.mp4",
    "https://g.top4top.io/m_2263l67d60.mp4","https://c.top4top.io/m_2263l4udc0.mp4","https://c.top4top.io/m_2263ap0rg0.mp4",
    "https://a.top4top.io/m_2263lhkvu0.mp4","https://l.top4top.io/m_2263hwu9e0.mp4","https://g.top4top.io/m_22632ofax0.mp4",
    "https://e.top4top.io/m_22636mlov3.mp4","https://l.top4top.io/m_22633xw4r0.mp4","https://f.top4top.io/m_2263chaub0.mp4",
    "https://f.top4top.io/m_2263pljyx0.mp4","https://h.top4top.io/m_2263u512n0.mp4","https://k.top4top.io/m_22633kkj80.mp4",
    "https://e.top4top.io/m_226380tpe0.mp4","https://g.top4top.io/m_2263bmdi20.mp4","https://j.top4top.io/m_2263ry6570.mp4",
    "https://i.top4top.io/m_2263hkobr0.mp4",
  ],
  pornovidlesbi: [
    "https://l.top4top.io/m_2257y4pyl0.mp4","https://c.top4top.io/m_2274woesg0.mp4","https://k.top4top.io/m_2257pdwjy0.mp4",
    "https://a.top4top.io/m_2257qulmx0.mp4","https://a.top4top.io/m_2257vxzr62.mp4","https://b.top4top.io/m_2257wjmbh3.mp4",
    "https://b.top4top.io/m_2257sen2a1.mp4","https://c.top4top.io/m_2257hpo9v3.mp4","https://e.top4top.io/m_2257pye7u1.mp4",
    "https://c.top4top.io/m_2257p7xg14.mp4","https://c.top4top.io/m_2257p4v9i3.mp4","https://l.top4top.io/m_2257jvkrv3.mp4",
    "https://b.top4top.io/m_2257pl7wh1.mp4","https://e.top4top.io/m_2257fiwnp2.mp4","https://b.top4top.io/m_22578b1nk1.mp4",
    "https://k.top4top.io/m_22572gv7q1.mp4","https://i.top4top.io/m_2257pu90l2.mp4","https://d.top4top.io/m_2257vcwiw3.mp4",
    "https://j.top4top.io/m_2258joebc2.mp4","https://g.top4top.io/m_2258kvnba4.mp4","https://f.top4top.io/m_2258nm8pe1.mp4",
    "https://g.top4top.io/m_2258af7bc2.mp4","https://l.top4top.io/m_2258f0ci92.mp4","https://j.top4top.io/m_2258ehqpb2.mp4",
    "https://h.top4top.io/m_2258pckkf3.mp4","https://e.top4top.io/m_225857rs20.mp4","https://k.top4top.io/m_225863kpa0.mp4",
    "https://j.top4top.io/m_2258s6we62.mp4","https://i.top4top.io/m_2258if6l13.mp4","https://b.top4top.io/m_2258lmd2h1.mp4",
    "https://j.top4top.io/m_2258a9oah2.mp4","https://i.top4top.io/m_22588w3xh0.mp4","https://g.top4top.io/m_225885lm14.mp4",
    "https://e.top4top.io/m_2258buxc30.mp4","https://e.top4top.io/m_2258fvra62.mp4","https://l.top4top.io/m_22588mx7k4.mp4",
    "https://g.top4top.io/m_2258zhldg1.mp4",
  ],
  pornovidgay: [
    "https://g.top4top.io/m_2257kulna0.mp4","https://k.top4top.io/m_22748dfb90.mp4","https://i.top4top.io/m_2274688ut3.mp4",
    "https://e.top4top.io/m_2274g8pb05.mp4","https://k.top4top.io/m_2274lmhea5.mp4","https://e.top4top.io/m_2274h6rw62.mp4",
    "https://g.top4top.io/m_2274mouou0.mp4","https://l.top4top.io/m_22740lsb50.mp4","https://h.top4top.io/m_2274wpa5s4.mp4",
    "https://d.top4top.io/m_2274feoh61.mp4","https://a.top4top.io/m_2274h40n40.mp4","https://b.top4top.io/m_2274twfxf0.mp4",
    "https://e.top4top.io/m_2274jjjnz6.mp4","https://g.top4top.io/m_2274ibf4k8.mp4","https://i.top4top.io/m_22740m5ov0.mp4",
    "https://j.top4top.io/m_2274qjlbt1.mp4","https://k.top4top.io/m_2274jkgqf4.mp4","https://f.top4top.io/m_2274cskme7.mp4",
    "https://e.top4top.io/m_2274zh7nx7.mp4","https://b.top4top.io/m_2274lwduw0.mp4","https://k.top4top.io/m_2274x95hi4.mp4",
    "https://j.top4top.io/m_2274smzui0.mp4","https://b.top4top.io/m_2257l6p450.mp4","https://h.top4top.io/m_2257pvfm60.mp4",
    "https://l.top4top.io/m_2257dwqiz4.mp4","https://l.top4top.io/m_22570gq4r0.mp4","https://e.top4top.io/m_22575tzit0.mp4",
    "https://j.top4top.io/m_2257pf8mh0.mp4","https://b.top4top.io/m_22573zdwj3.mp4","https://h.top4top.io/m_22572j8n84.mp4",
    "https://f.top4top.io/m_2257hturm2.mp4","https://c.top4top.io/m_2257ler770.mp4","https://l.top4top.io/m_2257p6e4y3.mp4",
    "https://d.top4top.io/m_2257j8tk80.mp4","https://k.top4top.io/m_2257sam501.mp4","https://a.top4top.io/m_2258fe4qh0.mp4",
    "https://g.top4top.io/m_2258jd95g0.mp4","https://b.top4top.io/m_2258o58vk3.mp4","https://f.top4top.io/m_2258ovrol3.mp4",
    "https://l.top4top.io/m_2258hiid23.mp4","https://l.top4top.io/m_2258wcrfr4.mp4","https://i.top4top.io/m_2258xvx9e3.mp4",
    "https://d.top4top.io/m_2258bhb2y3.mp4","https://d.top4top.io/m_2258rmcgc2.mp4","https://l.top4top.io/m_22586l94p5.mp4",
    "https://b.top4top.io/m_22581acoi3.mp4","https://j.top4top.io/m_2258ktw1f2.mp4","https://h.top4top.io/m_2258ltxke2.mp4",
    "https://f.top4top.io/m_2258gt7351.mp4","https://k.top4top.io/m_2258w87zn5.mp4",
  ],
  pornovidbisexual: [
    "https://k.top4top.io/m_2263d17nb0.mp4","https://l.top4top.io/m_2263rs1410.mp4","https://g.top4top.io/m_2263qat3w0.mp4",
    "https://e.top4top.io/m_2263reat85.mp4","https://d.top4top.io/m_2263bdzwa0.mp4","https://k.top4top.io/m_22636swzc0.mp4",
    "https://l.top4top.io/m_2263h1jc03.mp4","https://k.top4top.io/m_2263mh8u04.mp4","https://l.top4top.io/m_2263wonsx1.mp4",
    "https://f.top4top.io/m_22631d63o0.mp4","https://e.top4top.io/m_22630da3s0.mp4","https://j.top4top.io/m_2263e0tg90.mp4",
    "https://e.top4top.io/m_226338lts5.mp4","https://e.top4top.io/m_226307zk80.mp4","https://h.top4top.io/m_2263q60k60.mp4",
    "https://a.top4top.io/m_2263xdx270.mp4",
  ],
  pornovidrandom: [
    "https://k.top4top.io/m_2277tg6m70.mp4","https://d.top4top.io/m_2277t2jeh0.mp4","https://c.top4top.io/m_2277wxhle0.mp4",
    "https://g.top4top.io/m_22776umn92.mp4","https://e.top4top.io/m_22776amjl4.mp4","https://h.top4top.io/m_2277ksf281.mp4",
    "https://f.top4top.io/m_2277iliie1.mp4","https://c.top4top.io/m_2277axzz01.mp4","https://c.top4top.io/m_22777p6uz0.mp4",
    "https://e.top4top.io/m_22774k28n2.mp4","https://l.top4top.io/m_2277dz2zw2.mp4","https://b.top4top.io/m_2277uaciz3.mp4",
    "https://j.top4top.io/m_2277conhn3.mp4","https://k.top4top.io/m_2277dgyml1.mp4","https://k.top4top.io/m_2277on1gg2.mp4",
    "https://h.top4top.io/m_22774jf141.mp4","https://b.top4top.io/m_22774wjs32.mp4","https://f.top4top.io/m_2277k9gw00.mp4",
  ],
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function caption(name) { return `🔞 *${name}*`; }
function isEnabled(group) { return group?.modohorny === true || group?.nsfw === true || group?.menu18 === true; }

function videoList(prefix) {
  return [
    "╭━━━〔 *MENU +18* 〕━━━⬣",
    "┃ 📺 *VIDEOS*",
    `┃ ✨ ${prefix}pornovid`,
    `┃ ✨ ${prefix}pornovid2`,
    `┃ ✨ ${prefix}pornovidgay`,
    `┃ ✨ ${prefix}pornovidlesbi`,
    `┃ ✨ ${prefix}pornovidbisexual`,
    `┃ ✨ ${prefix}pornovidrandom`,
    "╰━━━━━━━━━━━━━━━━⬣",
  ].join("\n");
}
function imageList(prefix) {
  return [
    "╭━━━〔 *MENU +18* 〕━━━⬣",
    "┃ 🖼️ *IMAGENES / GIF*",
    `┃ ✨ ${prefix}tetas`, `┃ ✨ ${prefix}pechos`, `┃ ✨ ${prefix}trasero`, `┃ ✨ ${prefix}pene`,
    `┃ ✨ ${prefix}pussy`, `┃ ✨ ${prefix}porno`, `┃ ✨ ${prefix}pack`, `┃ ✨ ${prefix}packchica`,
    `┃ ✨ ${prefix}packchico`, `┃ ✨ ${prefix}pies`, `┃ ✨ ${prefix}hentai`, `┃ ✨ ${prefix}ecchi`,
    `┃ ✨ ${prefix}furro`, `┃ ✨ ${prefix}trapito`, `┃ ✨ ${prefix}lesbiana`, `┃ ✨ ${prefix}bragas`,
    `┃ ✨ ${prefix}anal`, `┃ ✨ ${prefix}yaoi`, `┃ ✨ ${prefix}yuri`, `┃ ✨ ${prefix}porngorandom`,
    "╰━━━━━━━━━━━━━━━━⬣",
  ].join("\n");
}
function xnxxList(prefix) {
  return [
    "╭━━━〔 *MENU +18* 〕━━━⬣",
    "┃ 💾 *DESCARGAR DE XNXX*",
    `┃ ✨ ${prefix}xnxxdl <url>`,
    `┃ ✨ ${prefix}xnxxsearch <texto>`,
    "╰━━━━━━━━━━━━━━━━⬣",
  ].join("\n");
}

async function fetchJson(url, timeout = 15000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
async function fetchBuffer(url, timeout = 20000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}
async function sendUrlMedia(m, sock, url, name, opts = {}) {
  try { await sock.sendMessage(m.chat, { [opts.type || "video"]: { url }, caption: caption(name), ...opts.extra }, { quoted: m }); }
  catch { const buf = await fetchBuffer(url); await sock.sendMessage(m.chat, { [opts.type || "video"]: buf, caption: caption(name), ...opts.extra }, { quoted: m }); }
}

async function buildMenu18Message(m, sock, db, prefix, section = "videos") {
  const group = m.isGroup ? (db.getGroup(m.chat) || {}) : {};
  const custom = group.menu18Image || group.menu18Img || null;
  let imageBuffer = null;
  try {
    if (custom) {
      const r = await fetch(custom, { signal: AbortSignal.timeout(15000) });
      if (r.ok) imageBuffer = Buffer.from(await r.arrayBuffer());
    }
    if (!imageBuffer) imageBuffer = await fetchThumb("menu18", false);
  } catch { imageBuffer = null; }

  const body = section === "imagenes" ? imageList(prefix) : section === "xnxx" ? xnxxList(prefix) : videoList(prefix);
  const footer = "« Solo para mayores de 18 años. Usalo con responsabilidad. »";

  const rows = [
    { title: "📺 Comandos de videos", description: "Ver lista de comandos de videos +18", id: `${prefix}menu18 videos` },
    { title: "🖼️ Comandos de imágenes", description: "Ver lista de comandos de imágenes +18", id: `${prefix}menu18 imagenes` },
    { title: "💾 Descargar de xnxx", description: "Descargar videos desde un enlace", id: `${prefix}menu18 xnxx` },
  ];

  const buttons = [
    {
      name: "single_select",
      buttonParamsJson: JSON.stringify({
        title: "MENÚ +18 😈",
        sections: [{ title: "CONTENIDO +18", rows }],
      }),
    },
  ];

  const header = { hasMediaAttachment: !!imageBuffer, title: "MENÚ +18 😈" };
  if (imageBuffer) {
    const media = await prepareWAMessageMedia({ image: imageBuffer }, { upload: sock.waUploadToServer });
    Object.assign(header, media);
  }

  const msg = generateWAMessageFromContent(
    m.chat,
    {
      viewOnceMessage: {
        message: {
          messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
          interactiveMessage: {
            body: { text: `${body}\n\n${footer}` },
            footer: { text: "Selecciona una categoría" },
            header,
            nativeFlowMessage: { buttons, messageParamsJson: "" },
            contextInfo: { mentionedJid: [m.sender], forwardingScore: 999, isForwarded: true },
          },
        },
      },
    },
    { userJid: m.sender, quoted: m }
  );
  return msg;
}

async function sendMenu(m, sock, db, prefix, section = "videos") {
  try {
    const msg = await buildMenu18Message(m, sock, db, prefix, section);
    await sock.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
  } catch {
    // fallback texto
    const body = section === "imagenes" ? imageList(prefix) : section === "xnxx" ? xnxxList(prefix) : videoList(prefix);
    return m.reply(`${body}\n\n« Solo para mayores de 18 años. Usalo con responsabilidad. »`);
  }
}

async function notifyDisabled(m, prefix) {
  return m.reply(
    `🔞 *MENU +18 DESACTIVADO*\n\n` +
    `☕ Este comando está desactivado en este chat.\n` +
    `> Un *owner* debe activarlo con:\n` +
    `> *${prefix}activar menu18*`
  );
}

function checkNsfwAllowed(m, db) {
  if (!m.isGroup) {
    if (!m.isOwner) return { ok: false, msg: "🔞 Los comandos +18 solo están disponibles en grupos." };
    return { ok: true };
  }
  const group = db.getGroup(m.chat) || {};
  const enabled = isEnabled(group);
  if (!enabled) return { ok: false, disabled: true, msg: "" };
  const horario = group.horarioNsfw;
  if (horario && horario.inicio && horario.fin) {
    const now = moment.tz("America/Argentina/Buenos_Aires");
    const cur = now.format("HH:mm");
    const ini = horario.inicio; const fin = horario.fin;
    let within = ini <= fin ? (cur >= ini && cur <= fin) : (cur >= ini || cur <= fin);
    if (!within) return { ok: false, msg: `⚠️ Los comandos +18 solo funcionan en el horario habilitado: ${ini} a ${fin}` };
  }
  return { ok: true };
}

async function handler(m, { sock, db, command, args }) {
  const cmd = (command || "").toLowerCase();
  const prefix = m.prefix || ".";
  const database = db || getDatabase();
  const arg = (args[0] || "").toLowerCase().trim();

  if (["menu18", "menu+18"].includes(cmd)) {
    if (["on", "off", "activar", "desactivar", "enable", "disable", "1", "0"].includes(arg)) {
      if (!m.isOwner) return m.reply("❌ Solo el *owner* puede activar o desactivar el menú +18.");
      if (!m.isGroup) return m.reply("❌ Este comando solo funciona en grupos.");
      const group = database.getGroup(m.chat) || {};
      const next = ["on", "activar", "enable", "1"].includes(arg);
      database.setGroup(m.chat, { ...group, modohorny: next, nsfw: next, menu18: next });
      return m.reply(next
        ? "☕ La opción *menu18* se activó para este chat.\n\n🚩 *MENÚ +18 ACTIVADO*\n> Los usuarios ya pueden abrirlo con *.menu18*"
        : "☕ La opción *menu18* se desactivó para este chat.");
    }
    const section = ["imagenes", "imagen", "img", "fotos"].includes(arg) ? "imagenes" : ["xnxx", "descargar"].includes(arg) ? "xnxx" : "videos";
    return sendMenu(m, sock, database, prefix, section);
  }

  const gate = checkNsfwAllowed(m, database);
  if (!gate.ok) {
    if (gate.disabled) return notifyDisabled(m, prefix);
    return m.reply(gate.msg);
  }

  const videoMap = {
    pornovid: "pornovid", nsfwvid: "pornovid", videoxxx: "pornovid",
    pornovid2: "pornovid2", nsfwvid2: "pornovid2", videoxxx2: "pornovid2",
    pornovidlesbi: "pornovidlesbi", nsfwvidlesbi: "pornovidlesbi", videolesbi: "pornovidlesbi",
    pornovidgay: "pornovidgay", nsfwvidgay: "pornovidgay", videogay: "pornovidgay",
    pornovidbisexual: "pornovidbisexual", nsfwvidbisexual: "pornovidbisexual", videobisexual: "pornovidbisexual",
    pornovidrandom: "pornovidrandom", nsfwvidrandom: "pornovidrandom", videorandom: "pornovidrandom",
  };
  if (videoMap[cmd]) { try { await m.react?.("🔞"); } catch {} return sendUrlMedia(m, sock, pick(VIDEOS[videoMap[cmd]]), videoMap[cmd]); }

  const apiMap = {
    tetas: ["https://nekobot.xyz/api/image?type=boobs", "message"], pornpechos: ["https://nekobot.xyz/api/image?type=boobs", "message"],
    trasero: ["https://nekobot.xyz/api/image?type=ass", "message"], pornoass: ["https://nekobot.xyz/api/image?type=ass", "message"],
    pussy: ["https://nekobot.xyz/api/image?type=pussy", "message"], pornopussy: ["https://nekobot.xyz/api/image?type=pussy", "message"],
    hentai: ["https://nekobot.xyz/api/image?type=hentai", "message"], pornohentai: ["https://nekobot.xyz/api/image?type=hentai", "message"],
    pies: ["https://nekobot.xyz/api/image?type=feet", "message"], pornopies: ["https://nekobot.xyz/api/image?type=feet", "message"],
    anal: ["https://nekobot.xyz/api/image?type=anal", "message"], pornoanal: ["https://nekobot.xyz/api/image?type=anal", "message"],
    trapito: ["https://api.waifu.pics/nsfw/trap", "url"], pornotrapito: ["https://api.waifu.pics/nsfw/trap", "url"],
    yaoi: ["https://api.waifu.pics/nsfw/yaoi", "url"], pornoyaoi: ["https://api.waifu.pics/nsfw/yaoi", "url"],
    ecchi: ["https://api.waifu.pics/nsfw/waifu", "url"], pornoecchi: ["https://api.waifu.pics/nsfw/waifu", "url"],
    lesbiana: ["https://api.waifu.pics/nsfw/waifu", "url"], pornolesbiana: ["https://api.waifu.pics/nsfw/waifu", "url"],
    yuri: ["https://api.waifu.pics/nsfw/waifu", "url"], pornoyuri: ["https://api.waifu.pics/nsfw/waifu", "url"], nsfwyuri: ["https://api.waifu.pics/nsfw/waifu", "url"],
    bragas: ["https://nekobot.xyz/api/image?type=paizuri", "message"], pornobragas: ["https://nekobot.xyz/api/image?type=paizuri", "message"], nsfwpanties: ["https://nekobot.xyz/api/image?type=paizuri", "message"],
    furro: ["https://api.waifu.pics/nsfw/neko", "url"], pornofurro: ["https://api.waifu.pics/nsfw/neko", "url"], nsfwfurry: ["https://api.waifu.pics/nsfw/neko", "url"],
    neko: ["https://api.waifu.pics/nsfw/neko", "url"], pornoneko: ["https://api.waifu.pics/nsfw/neko", "url"], nsfwneko: ["https://api.waifu.pics/nsfw/neko", "url"],
  };
  if (cmd in apiMap || cmd === "pene" || cmd === "pornopene") {
    try { await m.react?.("🔞"); } catch {}
    if (cmd === "pene" || cmd === "pornopene") {
      try { const json = await fetchJson("https://api.waifu.pics/nsfw/blowjob"); if (json.url) return sendUrlMedia(m, sock, json.url, "nsfw", { type: "image" }); } catch {}
      return m.reply("❌ No pude obtener contenido ahora, intenta de nuevo.");
    }
    const entry = apiMap[cmd];
    try {
      const json = await fetchJson(entry[0]); const url = json[entry[1]]; if (!url) throw new Error("sin url");
      const isGif = String(url).endsWith(".gif");
      return sendUrlMedia(m, sock, url, cmd, { type: isGif ? "video" : "image", extra: isGif ? { gifPlayback: true } : {} });
    } catch (e) { return m.reply(`❌ No pude obtener contenido ahora. Intenta de nuevo.\n_${e.message}_`); }
  }

  const listMap = {
    pack: ["https://i.imgur.com/XbW7FO2.jpg","https://i.imgur.com/ciuzM98.jpg","https://i.imgur.com/uHsrrrx.jpg","https://i.imgur.com/PVi8YDi.jpg","https://i.imgur.com/FLC3ZXE.jpg","https://i.imgur.com/54m52tX.jpg","https://i.imgur.com/OsxYPgQ.jpg","https://i.imgur.com/vpw6Xnr.jpg","https://i.imgur.com/aAyPrZx.jpg","https://i.imgur.com/Gh3ORCd.jpg","https://i.imgur.com/rjGhygM.jpg","https://i.imgur.com/zdHVFEI.jpg","https://i.imgur.com/kAplnSG.jpg","https://i.imgur.com/15UiO8o.jpg","https://i.imgur.com/qjjyr6G.jpg","https://i.imgur.com/bQZRhBU.jpg","https://i.imgur.com/0MhmmF4.jpg","https://i.imgur.com/2MX4wvq.jpg","https://i.imgur.com/HYL5ggu.jpg","https://i.imgur.com/7ZjOD2a.jpg","https://i.imgur.com/zbEUy3m.jpg","https://i.imgur.com/tZ6vlg6.jpg","https://i.imgur.com/jdPns8O.jpg","https://i.imgur.com/VyjBQHT.jpg","https://i.imgur.com/ozAGqBD.jpg","https://i.imgur.com/DsSj9S1.jpg","https://i.imgur.com/KYHpjNc.jpg"],
    packchica: ["https://i.imgur.com/mwLJaxU.jpg","https://i.imgur.com/9ptmlPl.jpg","https://i.imgur.com/38tVliz.jpg","https://i.imgur.com/2NqCKE3.jpg","https://i.imgur.com/pveviMG.jpg","https://i.imgur.com/d71dnkv.jpg","https://i.imgur.com/cr7Ypj1.jpg","https://i.imgur.com/jAxzCj4.jpg","https://i.imgur.com/xokuFLf.jpg","https://i.imgur.com/Hi4zLaf.jpg","https://i.imgur.com/OlaQtwW.jpg","https://i.imgur.com/Dm4GLuF.jpg","https://i.imgur.com/k6Y2E9b.jpg","https://i.imgur.com/1rk7jdu.jpg","https://i.imgur.com/TFmEVPc.jpg","https://i.imgur.com/0XefLlJ.jpg","https://i.imgur.com/bwa9LYZ.jpg","https://i.imgur.com/WgrpTmg.jpg","https://i.imgur.com/Z5f5YAw.jpg","https://i.imgur.com/xEuBtPO.jpg","https://i.imgur.com/NA0fHxn.jpg","https://i.imgur.com/InueCKQ.jpg","https://i.imgur.com/3syOcHe.jpg","https://i.imgur.com/N1dgels.jpg","https://i.imgur.com/IxKAJaV.jpg","https://i.imgur.com/8VrxL1d.jpg","https://i.imgur.com/8B4Y0bG.jpg","https://i.imgur.com/wgkGOjF.jpg","https://i.imgur.com/765Wi6q.jpg","https://i.imgur.com/5joeWnm.jpg","https://i.imgur.com/71fjmmM.jpg","https://i.imgur.com/cAuKeyZ.jpg","https://i.imgur.com/SDZ2Hs5.jpg","https://i.imgur.com/skkEyqI.jpg","https://i.imgur.com/6dXFsBW.jpg","https://i.imgur.com/6CeG9ZX.jpg"],
    packchico: ["https://i.imgur.com/TK0qLAu.jpg","https://i.imgur.com/q8lKT40.jpg","https://i.imgur.com/OwWdL9u.jpg","https://i.imgur.com/Er7WiQo.jpg","https://i.imgur.com/u4y0q4P.jpg","https://i.imgur.com/y8y4PPr.jpg","https://i.imgur.com/qgfLlRY.jpg","https://i.imgur.com/irgyUTD.jpg","https://i.imgur.com/uXrqfBl.jpg","https://i.imgur.com/lgXjetf.jpg","https://i.imgur.com/81QLh8s.jpg","https://i.imgur.com/R3AlYe1.jpg","https://i.imgur.com/a2Myr3F.jpg","https://i.imgur.com/Wp9cgGw.jpg","https://i.imgur.com/ggKUnxt.jpg","https://i.imgur.com/eCJNWBl.jpg","https://i.imgur.com/6lcrBQB.jpg","https://i.imgur.com/eSSbXJ1.jpg","https://i.imgur.com/tNyvzyO.jpg"],
  };
  const listAlias = { pack: "pack", pornopack: "pack", nsfwpack: "pack", packchica: "packchica", pornopackchica: "packchica", nsfwpackgirl: "packchica", packchico: "packchico", pornopackchico: "packchico", nsfwpackmen: "packchico" };
  if (listAlias[cmd]) { try { await m.react?.("🔞"); } catch {} return sendUrlMedia(m, sock, pick(listMap[listAlias[cmd]]), listAlias[cmd], { type: "image" }); }
  if (["porngorandom", "pornrandom", "pornoaleatorio"].includes(cmd)) { try { await m.react?.("🔞"); } catch {} return sendUrlMedia(m, sock, pick([...listMap.pack, ...listMap.packchica]), "porno random", { type: "image" }); }

  return sendMenu(m, sock, database, prefix, "videos");
}

export default { config: pluginConfig, handler };
