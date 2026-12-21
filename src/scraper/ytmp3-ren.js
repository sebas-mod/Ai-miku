/**
 * Scraper de YouTube -> MP3 (portado del plugin de RennZSync / Febry Wesker).
 * Backends: Savetube (principal) y ytmp3.ing (respaldo).
 * Sin dependencias extra: solo axios y crypto de Node.
 */
import axios from "axios";
import crypto from "node:crypto";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const http = axios.create({
  timeout: 30000,
  headers: { "user-agent": UA },
});

class YouTubeSearch {
  async search(query) {
    const { data: html } = await http.get("https://www.youtube.com/results", {
      headers: {
        accept: "*/*",
        "accept-language": "en-US,en;q=0.9",
        "user-agent": UA,
      },
      params: { search_query: query },
    });

    const match =
      html?.match(/var ytInitialData = (\{[\s\S]*?\});/) ||
      html?.match(/var ytInitialData\s*=\s*(\{[\s\S]*?\});\s*var/);
    if (!match) throw new Error("No se pudieron leer los datos de YouTube");
    return this._parseResults(JSON.parse(match[1]));
  }

  _parseResults(json) {
    const contents =
      json.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents;
    if (!contents) return [];
    return contents
      .filter((c) => c.videoRenderer)
      .map((c) => {
        const d = c.videoRenderer;
        return {
          id: d.videoId,
          url: `https://www.youtube.com/watch?v=${d.videoId}`,
          title: d.title?.runs?.[0]?.text || "",
          author: d.ownerText?.runs?.[0]?.text || "",
          views: d.viewCountText?.simpleText || "",
          duration: d.lengthText?.accessibility?.accessibilityData?.label || "",
          thumbnail: d.thumbnail?.thumbnails?.pop()?.url || "",
          published: d.publishedTimeText?.simpleText || "",
        };
      });
  }
}

class SavetubeDownloader {
  constructor() {
    this.cryptoKey = "C5D58EF67A7584E4A29F6C35BBC4EB12";
  }

  async _getCdn() {
    const { data } = await http.get("https://media.savetube.vip/api/random-cdn");
    return data.cdn;
  }

  _decrypt(base64) {
    const raw = Buffer.from(base64, "base64");
    const iv = raw.subarray(0, 16);
    const encrypted = raw.subarray(16);
    const key = Buffer.from(this.cryptoKey, "hex");
    const decipher = crypto.createDecipheriv("aes-128-cbc", key, iv);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return JSON.parse(decrypted.toString("utf8"));
  }

  async download(videoUrl, quality = "128") {
    const cdn = await this._getCdn();
    const { data } = await http.post(`https://${cdn}/v2/info`, { url: videoUrl });
    if (!data.status) throw new Error(data.message || "No se pudo obtener la info del video");

    const info = this._decrypt(data.data);
    const { data: dl } = await http.post(`https://${cdn}/download`, {
      downloadType: "audio",
      quality,
      key: info.key,
    });

    const downloadUrl = dl.data?.downloadUrl || "";
    if (!downloadUrl) throw new Error("Savetube no devolvió enlace de descarga");

    return {
      title: info.title,
      thumbnail: info.thumbnail,
      duration: info.durationLabel,
      downloadUrl,
      format: "mp3",
    };
  }
}

class Ytmp3IngDownloader {
  async download(videoUrl) {
    const res = await http.get("https://ytmp3.ing/");
    const cookie = res.headers["set-cookie"]?.join("; ") || "";
    const csrf = res.data.match(/value="([^"]+)"/)?.[1];
    if (!csrf) throw new Error("No se pudo obtener el token CSRF de ytmp3.ing");

    const boundary = "----WebKitFormBoundaryAzbry";
    const body = `${boundary}\r\nContent-Disposition: form-data; name="url"\r\n\r\n${videoUrl}\r\n${boundary}--\r\n`;

    const response = await http.post("https://ytmp3.ing/audio", body, {
      headers: {
        "content-type": `multipart/form-data; boundary=${boundary}`,
        "x-csrftoken": csrf,
        cookie,
      },
    });

    const encryptedUrl = response.data?.url;
    if (!encryptedUrl) throw new Error("ytmp3.ing no devolvió enlace de descarga");
    const downloadUrl = Buffer.from(encryptedUrl, "base64").toString("utf8");
    if (!/^https?:\/\//i.test(downloadUrl)) throw new Error("ytmp3.ing devolvió un enlace inválido");

    return {
      title: response.data.filename || "Unknown",
      thumbnail: "",
      duration: "",
      downloadUrl,
      format: "mp3",
    };
  }
}

export function extractYouTubeId(input) {
  const s = String(input || "").trim();
  const m =
    s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|live\/|embed\/))([A-Za-z0-9_-]{11})/) ||
    s.match(/^([A-Za-z0-9_-]{11})$/);
  return m ? m[1] : null;
}

export async function ytmp3Ren(input, { quality = "128" } = {}) {
  const query = String(input || "").trim();
  if (!query) throw new Error("Escribí el nombre de la canción o el link de YouTube");

  const directId = extractYouTubeId(query);
  let video;
  if (directId) {
    video = {
      id: directId,
      url: `https://www.youtube.com/watch?v=${directId}`,
      title: "",
      author: "",
      views: "",
      duration: "",
      thumbnail: `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
      published: "",
    };
  } else {
    const searcher = new YouTubeSearch();
    const results = await searcher.search(query);
    if (!results.length) throw new Error("No se encontraron resultados en YouTube");
    video = results[0];
  }
  const videoUrl = video.url;

  const backends = [
    { name: "savetube", fn: () => new SavetubeDownloader().download(videoUrl, quality) },
    { name: "ytmp3ing", fn: () => new Ytmp3IngDownloader().download(videoUrl) },
  ];

  let lastError;
  for (const backend of backends) {
    try {
      const result = await backend.fn();
      return {
        status: true,
        backend: backend.name,
        video,
        download: {
          ...result,
          title: result.title || video.title || "YouTube",
          thumbnail: result.thumbnail || video.thumbnail || "",
          duration: result.duration || video.duration || "",
        },
      };
    } catch (err) {
      lastError = err;
      console.error(`[PLAY3] ${backend.name} falló: ${err.message}`);
    }
  }

  throw new Error(`No se pudo descargar el audio. ${lastError?.message || ""}`.trim());
}

export default ytmp3Ren;
