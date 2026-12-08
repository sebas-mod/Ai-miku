let removeBackground = null;
try {
  ({ removeBackground } = await import("@imgly/background-removal-node"));
} catch {}

const pluginConfig = {
  name: "sinfondo",
  alias: ["quitarfondoimagen", "rgb"],
  category: "tools",
  description: "Quita el fondo de una imagen",
  usage: ".sinfondo (responde a una imagen o envia una con el comando)",
  example: ".sinfondo",
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

const MAX_BYTES = 10 * 1024 * 1024;
let busy = false;

async function downloadFromMsg(m, sock) {
  const q = m.quoted || m;
  const mime = q.mimetype || q.msg?.mimetype || q.message?.[q.type]?.mimetype || "";
  if (typeof q.download === "function") {
    const buf = await q.download().catch(() => null);
    if (buf && buf.length) return { buffer: buf, mime };
  }
  if (typeof m.download === "function" && q === m) {
    const buf = await m.download().catch(() => null);
    if (buf && buf.length) return { buffer: buf, mime };
  }
  if (sock?.downloadMediaMessage) {
    const target = q.msg ? q : m;
    const buf = await sock.downloadMediaMessage(target).catch(() => null);
    if (buf && buf.length) return { buffer: buf, mime };
  }
  return null;
}

async function uploadTempBuffer(buffer, filename = "image.jpg", mime = "image/jpeg") {
  try {
    const fd = new FormData();
    fd.append("file", new Blob([buffer], { type: mime }), filename);
    const r = await fetch("https://cdn.zass.in/upload", { method: "POST", body: fd });
    const j = await r.json().catch(() => null);
    if (j?.url) return j.url;
  } catch {}
  try {
    const fd = new FormData();
    fd.append("reqtype", "fileupload");
    fd.append("fileToUpload", new Blob([buffer], { type: mime }), filename);
    const r = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: fd });
    const t = (await r.text()).trim();
    if (/^https?:\/\//i.test(t)) return t;
  } catch {}
  throw new Error("No se pudo subir la imagen temporalmente.");
}

async function removeBgFallback(buffer, mime) {
  const url = await uploadTempBuffer(buffer, "input.jpg", mime || "image/jpeg");
  const endpoints = [
    `https://api.nexray.eu.cc/tools/removebg?url=${encodeURIComponent(url)}`,
    `https://apiii-xrina.vercel.app/ai-image/removebg?url=${encodeURIComponent(url)}`,
  ];
  for (const ep of endpoints) {
    try {
      const r = await fetch(ep);
      if (!r.ok) continue;
      const ct = r.headers.get("content-type") || "";
      if (ct.includes("image/")) return Buffer.from(await r.arrayBuffer());
      const j = await r.json().catch(() => null);
      const imgUrl = j?.result?.url || j?.result || j?.data?.url || j?.url;
      if (typeof imgUrl === "string" && /^https?:\/\//i.test(imgUrl)) {
        const ir = await fetch(imgUrl);
        if (ir.ok) return Buffer.from(await ir.arrayBuffer());
      }
    } catch {}
  }
  throw new Error("El servidor de eliminacion de fondo esta ocupado.");
}

async function removeBgLocal(buffer, mime) {
  if (!removeBackground) throw new Error("LOCAL_NO_DISPONIBLE");
  const blob = await removeBackground(new Blob([buffer], { type: mime || "image/jpeg" }), {
    output: { format: "image/png" },
  });
  return Buffer.from(await blob.arrayBuffer());
}

async function handler(m, { sock, usedPrefix = ".", command = "sinfondo", args = [] }) {
  const q = m.quoted || m;
  const mime = q.mimetype || q.msg?.mimetype || q.message?.[q.type]?.mimetype || "";
  if (!/image\/(jpe?g|png|webp)/.test(mime)) {
    return m.reply(`✨ Envia una imagen con *${usedPrefix + command}* en el pie de foto, o responde a una imagen con el comando.\n\nFormatos: JPG, PNG o WEBP.`);
  }

  if (busy) return m.reply("⏳ Estoy procesando otra imagen, intenta de nuevo en unos segundos.");
  busy = true;

  try {
    await m.react?.("⏳").catch(() => {});
    await m.reply("⏳ Quitando el fondo, espera un momento...");

    const media = await downloadFromMsg(m, sock);
    if (!media?.buffer?.length) throw new Error("No se pudo descargar la imagen");
    if (media.buffer.length > MAX_BYTES) return m.reply("❌ La imagen es muy pesada (maximo 10 MB).");

    let result = null;
    try { result = await removeBgLocal(media.buffer, media.mime || mime); } catch { result = null; }
    if (!result) result = await removeBgFallback(media.buffer, media.mime || mime);

    const asImg = (args[0] || "").toLowerCase() === "img";
    const now = new Date().toLocaleString("es-EC", { timeZone: "America/Argentina/Buenos_Aires", hour12: true });
    const caption = [
      "╭━━━〔 ✨ *SIN FONDO* 〕━━━⬣",
      "┃",
      `┃ 👤 *Pedido por:* ${m.pushName || "Usuario"}`,
      "┃ ✅ *Estado:* Completado",
      "┃ 🖼️ *Formato:* PNG transparente",
      `┃ 📅 *Fecha:* ${now}`,
      "┃",
      "╰━━━━━━━━━━━━━━━━⬣",
      "",
      `> _Usa *${usedPrefix + command} img* para enviarlo como imagen._`,
    ].join("\n");

    // Por defecto documento para conservar calidad/PNG transparente (sin compresion de WhatsApp)
    if (asImg) {
      await sock.sendMessage(m.chat, { image: result, caption, ...global.fake }, { quoted: m });
    } else {
      await sock.sendMessage(
        m.chat,
        { document: result, mimetype: "image/png", fileName: "sin-fondo.png", caption },
        { quoted: m }
      );
    }
    await m.react?.("✅").catch(() => {});
  } catch (e) {
    console.error(`[sinfondo] ${e?.message || e}`);
    await m.react?.("❌").catch(() => {});
    await m.reply(`❌ No pude quitar el fondo de esa imagen.\n_${e?.message || "error desconocido"}_`);
  } finally {
    busy = false;
  }
}

export default { config: pluginConfig, handler };
