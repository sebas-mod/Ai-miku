/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
// Backup y limpieza de sesión estilo Kaguya (adaptado al almacenamiento compacto de Miku).
//  - backupSessionNow : copia storage/session a database/backup-session (MANUAL mediante
//    .backupsession, no hay backup automático). Guarda los 3 últimos backups.
//  - cleanSessionFiles : borra sesiones de chat (session-*) y claves de grupo (sender-key-*) SIN tocar
//    creds.json, así el bot no cierra sesión. Las sesiones de chat se recrean automáticamente al llegar mensajes.
import fs from "fs";
import path from "path";
import config from "../../../config.js";
import { logger } from "../core/logger.js";
import { getSessionPath } from "./session-cleaner.js";
import { getActiveAuthStore } from "./auth-store.js";

const DEST = path.join(process.cwd(), "database", "backup-session");
const opt = () => config.session?.backup || {};
const keepCount = () => Math.max(1, Number(opt().keep) || 3);

/** Lista de backups guardados (más antiguo -> más reciente). */
export function listBackups() {
  try {
    return fs.readdirSync(DEST).sort();
  } catch {
    return [];
  }
}

const stamp = () => new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

/** Respalda la carpeta de sesión actual. Devuelve la ruta del backup, o null si falla/no hay sesión. */
export function backupSessionNow(src = getSessionPath()) {
  try {
    getActiveAuthStore()?.flushSync?.();
    if (!fs.existsSync(path.join(src, "creds.json"))) return null;

    const target = path.join(DEST, stamp());
    fs.mkdirSync(DEST, { recursive: true });
    fs.cpSync(src, target, { recursive: true });

    const all = fs.readdirSync(DEST).sort();
    for (const old of all.slice(0, Math.max(0, all.length - keepCount()))) {
      fs.rmSync(path.join(DEST, old), { recursive: true, force: true });
    }
    return target;
  } catch (e) {
    logger.warn("session", `error al respaldar la sesión: ${e.message}`);
    return null;
  }
}

// Mode file-per-key: session-*.json, sender-key-*.json (termasuk sender-key-memory-*)
const CLEANABLE = /^(session-|sender-key-|sender-key-memory-).*\.json$/;
// Mode compact: satu file per tipe
const COMPACT_TYPES = ["session", "sender-key", "sender-key-memory"];
const COMPACT_FILE = /^keys-(session|sender-key|sender-key-memory)\.json$/;

/**
 * Borrar sesiones de chat y claves de grupo. Lo que NO se toca: creds.json, pre-key, app-state-sync-key, etc.
 * @returns {{found:boolean, files:number, bytes:number, failed:number, mode:string}}
 */
export function cleanSessionFiles(dir = getSessionPath()) {
  const root = path.resolve(dir);
  if (!fs.existsSync(root)) return { found: false, files: 0, bytes: 0, failed: 0, mode: "-" };

  const sizeOf = (name) => {
    try {
      return fs.statSync(path.join(root, name)).size;
    } catch {
      return 0;
    }
  };

  // El bot está en ejecución con almacenamiento compacto: limpiar vía store para que no se reescriba.
  const store = getActiveAuthStore();
  if (store) {
    store.flushSync();
    const bytes = COMPACT_TYPES.reduce((a, t) => a + sizeOf(`keys-${t}.json`), 0);
    const files = store.purge(COMPACT_TYPES);
    store.flushSync();
    return { found: true, files, bytes, failed: 0, mode: "compact" };
  }

  // El bot no está en ejecución (ej. npm run clean-session): borrar archivos directamente.
  let files = 0;
  let bytes = 0;
  let failed = 0;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (!CLEANABLE.test(entry.name) && !COMPACT_FILE.test(entry.name)) continue;
    const size = sizeOf(entry.name);
    try {
      fs.rmSync(path.join(root, entry.name), { force: true });
      files++;
      bytes += size;
    } catch {
      failed++;
    }
  }
  return { found: true, files, bytes, failed, mode: "files" };
}
