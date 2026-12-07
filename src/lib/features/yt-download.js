/**
 * Motor de descargas de YouTube para Ai Miku.
 * Proveedores: TubeAPI → y2mate → motor interno del bot.
 */
import axios from "axios";
import { MikuRuntime } from "../system/bridge.js";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
};

const TUBEAPI_HOME = "https://tubeapi.org";
const TUBEAPI_KEY = "66d0abdc85f3b52ac9df11d95ebce90a";
const TUBEAPI_INIT_WORKER = "https://royal-forest-deb8.holy-breeze-fec5.workers.dev";

const Y2MATE_HOME = "https://y2mate.gs";
const Y2MATE_KEY = "y2mate_e71867d801cecbcb99e2dc040cc04cd29f1f47e02db58780712f017526a9795b";
const Y2MATE_ENDPOINT = "etacloud.org";
const Y2MATE_FALLBACK_WORKER = "https://fancy-sea-5d3d.holy-breeze-fec5.workers.dev";

const SEARCH_API = "https://api-yosoyyo-api-ofc.onrender.com/api/youtube";
const SEARCH_KEY = "sebasapi2024";

const POLL_INTERVAL_MS = 4000;
const POLL_MAX_ATTEMPTS = 25;

const YT_REGEX =
  /(?:youtu\.be\/|youtube\.com\/(?:embed\/|live\/|shorts\/|v\/)|[?&]v=)([a-zA-Z0-9-_]{11})/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class DownloadError extends Error {}

export function extractVideoId(input) {
  if (!input) return null;
  const s = String(input).trim();
  if (/^[a-zA-Z0-9-_]{11}$/.test(s)) return s;
  const m = s.match(YT_REGEX);
  return m ? m[1] : null;
}

export function cleanUrl(u) {
  return String(u || "").replace(/\\u0026/g, "&");
}

/** Busca en YouTube y devuelve el primer resultado. */
export async function searchYouTube(query) {
  const { data } = await axios.get(SEARCH_API, {
    params: { q: query, apiKey: SEARCH_KEY },
    timeout: 30000,
    headers: HEADERS,
  });
  const list = Array.isArray(data?.result) ? data.result.filter((v) => v?.videoUrl) : [];
  if (!list.length) throw new DownloadError(`No encontré resultados para: *${query}*`);
  const top = list[0];
  const id = extractVideoId(top.videoUrl);
  if (!id) throw new DownloadError("No pude leer el link del resultado encontrado.");
  return {
    id,
    title: top.title || "YouTube",
    thumbnail: top.thumbnailUrl || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    channel: top.channelName || "",
    duration: top.duration || "",
  };
}

async function tubeapiDownload(videoId, format) {
  const { data: init } = await axios.get(TUBEAPI_INIT_WORKER + "/", {
    params: { v: videoId, f: format, e: "i", api_key: TUBEAPI_KEY, _: Date.now() },
    timeout: 30000,
    headers: { ...HEADERS, Referer: TUBEAPI_HOME + "/", Origin: TUBEAPI_HOME },
  });

  if (init?.code === "COPYRIGHT_BLOCKED" || /bản quyền/i.test(String(init?.error || ""))) {
    throw new DownloadError("Ese video tiene derechos de autor y no se puede descargar.");
  }
  if (!init?.statusUrl) {
    throw new Error(`TubeAPI init: ${JSON.stringify(init).slice(0, 200)}`);
  }

  const encoded = Buffer.from(init.statusUrl, "utf8").toString("base64");
  let title = init.title || "";

  for (let i = 1; i <= POLL_MAX_ATTEMPTS; i++) {
    const { data } = await axios.get(TUBEAPI_INIT_WORKER + "/", {
      params: { u: encoded, e: "p", api_key: TUBEAPI_KEY, _: Date.now() },
      timeout: 30000,
      headers: { ...HEADERS, Referer: TUBEAPI_HOME + "/", Origin: TUBEAPI_HOME },
    });
    if (data?.status === "fail") {
      throw new Error(`TubeAPI falló: ${JSON.stringify(data).slice(0, 160)}`);
    }
    if (data?.title) title = data.title;
    if (data?.status === "completed" && data?.downloadUrl) {
      return { provider: "tubeapi", url: data.downloadUrl, title };
    }
    await sleep(POLL_INTERVAL_MS);
  }
  throw new Error("TubeAPI no terminó a tiempo. Probá de nuevo en unos segundos.");
}

async function y2mateDownload(videoId, format) {
  const step = async (url, label, headers = {}) => {
    const { data, status } = await axios.get(url, {
      timeout: 30000,
      headers: { ...HEADERS, Referer: Y2MATE_HOME + "/", Origin: Y2MATE_HOME, ...headers },
      validateStatus: () => true,
    });
    if (status !== 200 || (data && data.error > 0)) {
      throw new Error(`y2mate ${label}: HTTP ${status}`);
    }
    return data;
  };

  const poll = async (progressURL, downloadURL, title) => {
    for (let i = 1; i <= POLL_MAX_ATTEMPTS; i++) {
      const d = await step(
        `${progressURL}${progressURL.includes("?") ? "&" : "?"}_=${Date.now()}`,
        "progress"
      );
      if (d?.progress >= 3) return { url: downloadURL, title: d.title || title };
      await sleep(POLL_INTERVAL_MS);
    }
    throw new Error("y2mate no terminó a tiempo.");
  };

  let data;
  try {
    const auth = await step(
      `https://eta.${Y2MATE_ENDPOINT}/api/v1/auth?api_key=${Y2MATE_KEY}&_=${Date.now()}`,
      "auth"
    );
    if (!auth?.key) throw new Error("y2mate auth sin clave");
    const init = await step(
      `https://eta.${Y2MATE_ENDPOINT}/api/v1/init?_=${Date.now()}`,
      "init",
      { Authorization: `Bearer ${auth.key}` }
    );
    if (!init?.convertURL) throw new Error("y2mate init sin convertURL");
    const convertURL = cleanUrl(init.convertURL);
    data = await step(
      `${convertURL}${convertURL.includes("?") ? "&" : "?"}v=${videoId}&f=${format}&_=${Date.now()}`,
      "convert"
    );
  } catch {
    data = await step(
      `${Y2MATE_FALLBACK_WORKER}/?m=i&k=${Y2MATE_KEY}&v=${videoId}&f=${format}&_=${Date.now()}`,
      "worker"
    );
  }

  if (data?.status === "download" && data?.downloadURL) {
    return { provider: "y2mate", url: cleanUrl(data.downloadURL), title: data.title };
  }
  if (data?.status === "progress" && data?.progressURL) {
    const r = await poll(cleanUrl(data.progressURL), cleanUrl(data.downloadURL || ""), data.title);
    return { provider: "y2mate", url: r.url, title: r.title };
  }
  throw new Error(`y2mate: respuesta inesperada ${JSON.stringify(data).slice(0, 160)}`);
}

async function internalDownload(videoId, format) {
  const res = await MikuRuntime.ytdl(`https://www.youtube.com/watch?v=${videoId}`, format === "mp4" ? "mp4" : "mp3");
  if (!res?.status || !res?.dl) throw new Error(res?.mess || "El motor interno no devolvió enlace.");
  return { provider: "interno", url: res.dl, title: res.title };
}

/**
 * Devuelve { url, title, provider } con el primer servidor que responda.
 * format: "mp3" (audio) o "mp4" (video).
 */
export async function downloadYouTube(videoId, format = "mp3") {
  const errors = [];
  for (const provider of [tubeapiDownload, y2mateDownload, internalDownload]) {
    try {
      return await provider(videoId, format);
    } catch (e) {
      if (e instanceof DownloadError) throw e;
      errors.push(e.message);
    }
  }
  throw new Error(`No pude descargarlo ahora mismo (${errors[0] || "sin detalle"})`);
}

/** Baja el archivo a memoria (null si no se pudo). */
export async function fetchAudioBuffer(url, maxBytes = 64 * 1024 * 1024) {
  try {
    const res = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: 120000,
      maxContentLength: maxBytes,
      headers: { "User-Agent": HEADERS["User-Agent"] },
    });
    const type = String(res.headers["content-type"] || "").toLowerCase();
    if (type.includes("text/html")) return null;
    const buf = Buffer.from(res.data);
    return buf.length > 1000 ? buf : null;
  } catch {
    return null;
  }
}
