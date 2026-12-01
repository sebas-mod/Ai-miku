/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
// Almacenamiento auth compacto para Baileys.
//
// useMultiFileAuthState crea 1 archivo por cada clave (cientos a miles
// file). Di sini key digabung per tipe, sehingga folder session hanya berisi
// creds.json + algunos archivos keys-<tipo>.json. La escritura tiene debounce y es atómica
// (escribe a archivo temporal y luego rename), y se hace flush al detener el proceso.
//
// Los archivos de sesión antiguos (formato useMultiFileAuthState) se migran automáticamente.
import fs from "fs";
import path from "path";
import {
  BufferJSON,
  initAuthCreds,
  proto,
} from "@rexxhayanasi/elaina-baileys";

// Orden importante: los nombres más largos deben comprobarse primero al migrar.
const KNOWN_TYPES = [
  "app-state-sync-version",
  "app-state-sync-key",
  "sender-key-memory",
  "lid-mapping",
  "device-list",
  "sender-key",
  "pre-key",
  "session",
  "tctoken",
  "identity-key",
];

// Tipos que son solo caché y seguros de borrar en cualquier momento (se recrean automáticamente).
const SAFE_TO_PRUNE = ["sender-key-memory", "device-list"];

const FLUSH_DELAY_MS = 700;
const registry = new Map(); // dir -> instance
let exitHooked = false;

const keysFile = (dir, type) => path.join(dir, `keys-${type}.json`);

function writeAtomicSync(file, text) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

async function writeAtomic(file, text) {
  const tmp = `${file}.tmp`;
  await fs.promises.writeFile(tmp, text);
  await fs.promises.rename(tmp, file);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"), BufferJSON.reviver);
  } catch {
    return null;
  }
}

function hookExit() {
  if (exitHooked) return;
  exitHooked = true;
  const flushAll = () => {
    for (const inst of registry.values()) {
      try {
        inst.flushSync();
      } catch {}
    }
  };
  process.on("exit", flushAll);
  for (const sig of ["SIGINT", "SIGTERM"]) {
    process.on(sig, () => {
      flushAll();
      // No mantener el proceso vivo si no hay otro handler.
      if (process.listenerCount(sig) <= 1) process.exit(0);
    });
  }
}

function migrateLegacyFiles(dir, data) {
  let migrated = 0;
  const done = [];
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith(".json") || name === "creds.json") continue;
    if (name.startsWith("keys-")) continue;
    const type = KNOWN_TYPES.find((t) => name.startsWith(`${t}-`));
    if (!type) continue;
    const rawId = name.slice(type.length + 1, -".json".length);
    const id = rawId.replace(/__/g, "/").replace(/--/g, "::");
    const value = readJson(path.join(dir, name));
    if (value === null) continue;
    (data[type] ||= {})[id] = value;
    done.push(name);
    migrated++;
  }
  return { migrated, files: done };
}

function createStore(dir) {
  fs.mkdirSync(dir, { recursive: true });

  const data = {}; // type -> { id -> value }
  const dirty = new Set();
  let credsDirty = false;
  let timer = null;
  let writing = Promise.resolve();
  let disposed = false;

  // --- muat dari disk
  for (const name of fs.readdirSync(dir)) {
    const m = /^keys-(.+)\.json$/.exec(name);
    if (!m) continue;
    const obj = readJson(path.join(dir, name));
    if (obj && typeof obj === "object") data[m[1]] = obj;
  }

  const legacy = migrateLegacyFiles(dir, data);
  if (legacy.migrated > 0) {
    for (const type of Object.keys(data)) writeAtomicSync(
      keysFile(dir, type),
      JSON.stringify(data[type], BufferJSON.replacer),
    );
    for (const f of legacy.files) {
      try {
        fs.unlinkSync(path.join(dir, f));
      } catch {}
    }
  }

  const creds = readJson(path.join(dir, "creds.json")) || initAuthCreds();

  function schedule() {
    if (disposed || timer) return;
    timer = setTimeout(() => {
      timer = null;
      writing = writing.then(flush).catch(() => {});
    }, FLUSH_DELAY_MS);
    timer.unref?.();
  }

  function snapshot() {
    const files = [];
    if (credsDirty) {
      files.push([path.join(dir, "creds.json"), JSON.stringify(creds, BufferJSON.replacer, 2)]);
      credsDirty = false;
    }
    for (const type of dirty) {
      const obj = data[type] || {};
      const file = keysFile(dir, type);
      if (Object.keys(obj).length === 0) {
        files.push([file, null]);
      } else {
        files.push([file, JSON.stringify(obj, BufferJSON.replacer)]);
      }
    }
    dirty.clear();
    return files;
  }

  async function flush() {
    if (disposed) return;
    for (const [file, text] of snapshot()) {
      if (text === null) {
        await fs.promises.rm(file, { force: true });
      } else {
        await writeAtomic(file, text);
      }
    }
  }

  function flushSync() {
    if (disposed) return;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    for (const [file, text] of snapshot()) {
      if (text === null) fs.rmSync(file, { force: true });
      else writeAtomicSync(file, text);
    }
  }

  const keys = {
    get: async (type, ids) => {
      const out = {};
      const bucket = data[type] || {};
      for (const id of ids) {
        let value = bucket[id];
        if (value !== undefined && type === "app-state-sync-key" && value) {
          value = proto.Message.AppStateSyncKeyData.fromObject(value);
        }
        out[id] = value;
      }
      return out;
    },
    set: async (input) => {
      for (const type in input) {
        const bucket = (data[type] ||= {});
        for (const id in input[type]) {
          const value = input[type][id];
          if (value) bucket[id] = value;
          else delete bucket[id];
        }
        dirty.add(type);
      }
      schedule();
    },
  };

  const saveCreds = async () => {
    credsDirty = true;
    schedule();
  };

  /** Descartar caché segura de borrar. No toca sesiones de conversación. */
  function prune() {
    let removed = 0;
    for (const type of SAFE_TO_PRUNE) {
      const n = Object.keys(data[type] || {}).length;
      if (n > 0) {
        data[type] = {};
        dirty.add(type);
        removed += n;
      }
    }
    if (removed) schedule();
    return removed;
  }

  /** Borrar todas las entradas de un tipo (usado por .clearsession). Devuelve la cantidad eliminada. */
  function purge(types = []) {
    let removed = 0;
    for (const type of types) {
      const n = Object.keys(data[type] || {}).length;
      if (n > 0) {
        data[type] = {};
        dirty.add(type);
        removed += n;
      }
    }
    if (removed) schedule();
    return removed;
  }

  function stats() {
    const out = {};
    for (const [type, obj] of Object.entries(data)) {
      out[type] = Object.keys(obj).length;
    }
    return out;
  }

  function dispose() {
    disposed = true;
    if (timer) clearTimeout(timer);
    timer = null;
    dirty.clear();
    credsDirty = false;
  }

  // Guardar creds iniciales si no existen en disco
  if (!fs.existsSync(path.join(dir, "creds.json"))) {
    credsDirty = true;
    schedule();
  }

  return {
    dir,
    state: { creds, keys },
    saveCreds,
    flush,
    flushSync,
    prune,
    purge,
    stats,
    dispose,
    migrated: legacy.migrated,
  };
}

/** Obtener (o crear) almacenamiento auth para una carpeta. */
export function useCompactAuthState(dir) {
  const key = path.resolve(dir);
  const existing = registry.get(key);
  if (existing) {
    existing.flushSync();
    if (fs.existsSync(path.join(key, "creds.json"))) return existing;
    existing.dispose();
    registry.delete(key);
  }
  hookExit();
  const inst = createStore(key);
  registry.set(key, inst);
  return inst;
}

/** Almacenamiento activo (si existe), usado por el limpiador de sesión. */
export function getActiveAuthStore() {
  return [...registry.values()][0] || null;
}

/** Tutup penyimpanan tanpa menulis ulang (dipakai saat logout menghapus folder). */
export function closeAuthStore(dir) {
  const key = path.resolve(dir);
  const inst = registry.get(key);
  if (inst) {
    inst.dispose();
    registry.delete(key);
  }
}
