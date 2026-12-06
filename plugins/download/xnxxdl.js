import * as cheerio from "cheerio";

const pluginConfig = {
  name: "xnxxdl",
  alias: ["xnxxdownload", "descargarxnxx"],
  category: "download",
  description: "Descarga videos de XNXX por URL",
  usage: ".xnxxdl <url>",
  example: ".xnxxdl https://www.xnxx.com/video-xxxx/titulo",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 15,
  energi: 2,
  isEnabled: true,
};

async function xnxxdl(URL) {
  const res = await fetch(URL, {
    method: "get",
    headers: { "user-agent": "Mozilla/5.0" },
  });
  const html = await res.text();
  const $ = cheerio.load(html, { xmlMode: false });
  const title = $('meta[property="og:title"]').attr("content") || "xnxx_video";
  const duration = $('meta[property="og:duration"]').attr("content");
  const image = $('meta[property="og:image"]').attr("content");
  const videoType = $('meta[property="og:video:type"]').attr("content");
  const videoWidth = $('meta[property="og:video:width"]').attr("content");
  const videoHeight = $('meta[property="og:video:height"]').attr("content");
  const info = $("span.metadata").text();

  let videoScript = $("#video-player-bg > script:nth-child(6)").html() || "";
  if (!videoScript.includes("html5player")) {
    $("script").each((_, el) => {
      const t = $(el).html() || "";
      if (t.includes("html5player.setVideoUrlHigh")) videoScript = t;
    });
  }

  const pick = (re) => (videoScript.match(re) || [])[1];
  const files = {
    low: pick(/html5player\.setVideoUrlLow\('(.*?)'\);/),
    high: pick(/html5player\.setVideoUrlHigh\('(.*?)'\);/),
    HLS: pick(/html5player\.setVideoHLS\('(.*?)'\);/),
    thumb: pick(/html5player\.setThumbUrl\('(.*?)'\);/),
    thumb69: pick(/html5player\.setThumbUrl169\('(.*?)'\);/),
    thumbSlide: pick(/html5player\.setThumbSlide\('(.*?)'\);/),
    thumbSlideBig: pick(/html5player\.setThumbSlideBig\('(.*?)'\);/),
  };
  return { status: 200, result: { title, URL, duration, image, videoType, videoWidth, videoHeight, info, files } };
}

async function handler(m, { sock }) {
  const url = (m.text || "").trim().split(/\s+/)[0];
  if (!url || !url.includes("xnxx.com/")) {
    return m.reply(`❌ Uso: *${m.prefix}xnxxdl* <url de xnxx>\n\nEjemplo: ${m.prefix}xnxxdl https://www.xnxx.com/video-xxxx/titulo`);
  }

  await m.react?.("⏳");
  try {
    const res = await xnxxdl(url);
    const fileUrl = res?.result?.files?.high || res?.result?.files?.low || res?.result?.files?.HLS;
    if (!fileUrl) {
      return m.reply("❌ No se pudo obtener el enlace de descarga del video.");
    }
    const title = (res.result.title || "xnxx_video").replace(/[^\w\s.-]/g, "").slice(0, 80) || "xnxx_video";
    await sock.sendMessage(
      m.chat,
      { document: { url: fileUrl }, mimetype: "video/mp4", fileName: `${title}.mp4` },
      { quoted: m }
    );
    await m.react?.("✅");
  } catch (e) {
    await m.react?.("❌");
    await m.reply(`❌ Error al descargar el video.\n\n${e?.message || e}`);
  }
}

export default { config: pluginConfig, handler };
