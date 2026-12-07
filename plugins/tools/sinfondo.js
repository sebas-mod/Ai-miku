let removeBackground;
try {
  ({ removeBackground } = await import("@imgly/background-removal-node"));
} catch {
  removeBackground = null;
}

const pluginConfig = {
  name: "sinfondo",
  alias: ["quitafondo", "sinfondoimg"],
  category: "tools",
  description: "Quita el fondo de una imagen (local, sin API key)",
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

async function handler(m, { sock, usedPrefix = ".", command = "sinfondo" }) {
  if (!removeBackground) {
    return m.reply("❌ Falta la dependencia `@imgly/background-removal-node`.\nInstala con: `npm install @imgly/background-removal-node`");
  }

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
    if (media.buffer.length > MAX_BYTES) {
      return m.reply("❌ La imagen es muy pesada (maximo 10 MB).");
    }

    const blob = await removeBackground(new Blob([media.buffer], { type: media.mime || mime }), {
      output: { format: "image/png" },
    });
    const result = Buffer.from(await blob.arrayBuffer());

    await sock.sendMessage(
      m.chat,
      {
        document: result,
        mimetype: "image/png",
        fileName: "sin-fondo.png",
        caption: "✨ Aqui tienes tu imagen sin fondo.",
      },
      { quoted: m }
    );
    await m.react?.("✅").catch(() => {});
  } catch (e) {
    console.error(`[sinfondo] ${e?.message || e}`);
    await m.react?.("❌").catch(() => {});
    await m.reply("❌ No pude quitar el fondo de esa imagen. Prueba con otra o intenta mas tarde.");
  } finally {
    busy = false;
  }
}

export default { config: pluginConfig, handler };
