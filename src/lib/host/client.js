import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_API_URL = "https://miku-host-api.onrender.com";
const DEFAULT_CREDENTIAL_FILE = fileURLToPath(new URL("../../../storage/host/credentials.json", import.meta.url));

export class MikuHostApiError extends Error {
  constructor(message, code = "HOST_API_ERROR", status = 0) {
    super(message);
    this.name = "MikuHostApiError";
    this.code = code;
    this.status = status;
  }
}

export function getHostApiBaseUrl(raw = process.env.MIKU_HOST_API_URL || DEFAULT_API_URL) {
  let url;
  try {
    url = new URL(String(raw).trim());
  } catch {
    throw new MikuHostApiError("La URL de Miku Host no es válida.", "HOST_URL_INVALID");
  }
  const localHttp = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.protocol !== "https:" && !localHttp) {
    throw new MikuHostApiError("Miku Host debe usar HTTPS.", "HOST_HTTPS_REQUIRED");
  }
  if (url.username || url.password || url.search || url.hash || (url.pathname !== "/" && url.pathname !== "")) {
    throw new MikuHostApiError("La URL de Miku Host no puede incluir credenciales, ruta, consulta ni fragmento.", "HOST_URL_INVALID");
  }
  return url.origin;
}

export function getHostCredentialPath() {
  const configured = process.env.MIKU_HOST_CREDENTIALS_FILE;
  return configured ? path.resolve(configured) : DEFAULT_CREDENTIAL_FILE;
}

export function loadHostCredential(filePath = getHostCredentialPath()) {
  let stat;
  try {
    stat = fs.lstatSync(filePath);
  } catch {
    throw new MikuHostApiError("Miku Host aún no está vinculado. Ejecuta node scripts/host-enroll.js desde la carpeta del bot.", "HOST_NOT_LINKED");
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new MikuHostApiError("El archivo local de Miku Host no es seguro.", "HOST_CREDENTIAL_FILE_UNSAFE");
  }
  if ((stat.mode & 0o077) !== 0) {
    throw new MikuHostApiError("El archivo local de Miku Host debe tener permisos 600. Ejecuta chmod 600 sobre el archivo y vuelve a intentarlo.", "HOST_CREDENTIAL_FILE_PERMISSIONS");
  }

  let record;
  try {
    record = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    throw new MikuHostApiError("El archivo local de Miku Host no contiene configuración válida.", "HOST_CREDENTIAL_FILE_INVALID");
  }
  if (typeof record?.credentialToken !== "string" || !/^mhu_[A-Za-z0-9_-]{40,60}$/.test(record.credentialToken)) {
    throw new MikuHostApiError("El archivo local de Miku Host no contiene una credencial válida.", "HOST_CREDENTIAL_FILE_INVALID");
  }
  const baseUrl = getHostApiBaseUrl(record.baseUrl || process.env.MIKU_HOST_API_URL || DEFAULT_API_URL);
  return { credentialToken: record.credentialToken, baseUrl };
}

export function saveHostCredential(record, filePath = getHostCredentialPath()) {
  if (typeof record?.credentialToken !== "string" || !/^mhu_[A-Za-z0-9_-]{40,60}$/.test(record.credentialToken)) {
    throw new MikuHostApiError("El servidor devolvió una credencial inválida.", "HOST_CREDENTIAL_INVALID");
  }
  const baseUrl = getHostApiBaseUrl(record.baseUrl || DEFAULT_API_URL);
  const directory = path.dirname(filePath);
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const dirStat = fs.lstatSync(directory);
  if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) {
    throw new MikuHostApiError("La carpeta local de credenciales no es segura.", "HOST_CREDENTIAL_DIR_UNSAFE");
  }
  fs.chmodSync(directory, 0o700);

  try {
    const current = fs.lstatSync(filePath);
    if (current.isSymbolicLink() || !current.isFile()) {
      throw new MikuHostApiError("El archivo local de Miku Host no es seguro.", "HOST_CREDENTIAL_FILE_UNSAFE");
    }
  } catch (error) {
    if (error instanceof MikuHostApiError) throw error;
    if (error?.code !== "ENOENT") throw error;
  }

  const tempPath = `${filePath}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(tempPath, `${JSON.stringify({
      baseUrl,
      credentialToken: record.credentialToken,
      credentialId: record.credentialId,
      expiresAt: record.expiresAt,
    }, null, 2)}\n`, { encoding: "utf8", mode: 0o600, flag: "wx" });
    fs.chmodSync(tempPath, 0o600);
    fs.renameSync(tempPath, filePath);
    fs.chmodSync(filePath, 0o600);
  } catch (error) {
    try { fs.rmSync(tempPath, { force: true }); } catch { /* cleanup best effort */ }
    if (error instanceof MikuHostApiError) throw error;
    throw new MikuHostApiError("No se pudo guardar la credencial local de Miku Host.", "HOST_CREDENTIAL_SAVE_FAILED");
  }
  return filePath;
}

export async function requestHostApi(pathname, { method = "GET", body, token, idempotencyKey, fetcher = fetch, baseUrl } = {}) {
  const base = getHostApiBaseUrl(baseUrl || process.env.MIKU_HOST_API_URL || DEFAULT_API_URL);
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  let response;
  let text;
  try {
    response = await fetcher(new URL(pathname.replace(/^\//, ""), `${base}/`), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "error",
      signal: controller.signal,
    });
    text = await response.text();
  } catch {
    throw new MikuHostApiError("No se pudo conectar con Miku Host.", "HOST_NETWORK_ERROR");
  } finally {
    clearTimeout(timeout);
  }

  let result = {};
  try {
    const parsed = text ? JSON.parse(text) : {};
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) result = parsed;
  } catch {
    throw new MikuHostApiError("Miku Host devolvió una respuesta inválida.", "HOST_INVALID_RESPONSE", response.status);
  }
  if (!response.ok) {
    const message = typeof result.error === "string" ? result.error : `Miku Host respondió HTTP ${response.status}.`;
    const code = typeof result.code === "string" ? result.code : "HOST_HTTP_ERROR";
    throw new MikuHostApiError(message, code, response.status);
  }
  return result;
}

export async function checkHostHealth(options = {}) {
  return requestHostApi("/health", options);
}

export async function createHostUser(input) {
  const { credentialToken, baseUrl } = loadHostCredential();
  return requestHostApi("/host-bot/users", { method: "POST", body: input, token: credentialToken, baseUrl });
}

export async function grantHostCredits(input, idempotencyKey) {
  const { credentialToken, baseUrl } = loadHostCredential();
  return requestHostApi("/host-bot/credits/grant", { method: "POST", body: input, token: credentialToken, idempotencyKey, baseUrl });
}

export async function enrollHostBot(enrollmentToken, options = {}) {
  return requestHostApi("/host-bot/enroll", {
    method: "POST",
    body: { enrollmentToken },
    baseUrl: options.baseUrl,
    fetcher: options.fetcher,
  });
}
