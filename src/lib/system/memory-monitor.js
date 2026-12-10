/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import os from "os";
import { logger } from "../core/logger.js";

// Antes el monitor cerraba el bot al llegar a 1 GB, y el servidor quedaba
// apagado sin aviso. Ahora solo libera memoria y deja una línea en la consola.
const LIMITE_SUAVE = 700 * 1024 * 1024;
const AVISO_CADA = 10 * 60 * 1000;
const CHECK_INTERVAL = 2 * 60 * 1000;

let monitorTimer = null;
let ultimoAviso = 0;

function formatMB(bytes) {
  return (bytes / 1024 / 1024).toFixed(1) + "MB";
}

function vaciarCache(nombre, cache) {
  try {
    if (!cache || typeof cache.clear !== "function") return;
    const antes = cache.size || 0;
    cache.clear();
    if (antes) logger.warn("memory", `caché de ${nombre} vaciada (${antes} entradas)`);
  } catch {}
}

function liberarMemoria(motivo) {
  vaciarCache("grupos", global.groupMetadataCache);
  vaciarCache("stickers", global.stickerPackCache);
  vaciarCache("juegos", global.gameSessions);
  vaciarCache("giveaways", global.giveawaySessions);

  if (global.gc) {
    try { global.gc(); } catch {}
  }

  const mem = process.memoryUsage();
  logger.warn(
    "memory",
    `${motivo}. Memoria liberada: rss ${formatMB(mem.rss)} · memoria ${formatMB(mem.heapUsed)}`,
  );
}

function startMemoryMonitor() {
  if (monitorTimer) return;

  monitorTimer = setInterval(() => {
    const mem = process.memoryUsage();

    if (mem.rss >= LIMITE_SUAVE) {
      if (Date.now() - ultimoAviso >= AVISO_CADA) {
        ultimoAviso = Date.now();
        liberarMemoria(`uso alto de memoria (${formatMB(mem.rss)})`);
      }
    } else if (global.gc) {
      try { global.gc(); } catch {}
    }

    logger.system(
      "memory",
      `rss ${formatMB(mem.rss)} · memoria ${formatMB(mem.heapUsed)}/${formatMB(mem.heapTotal)} · servidor libre ${formatMB(os.freemem())}`,
    );

    if (mem.rss >= os.totalmem() * 0.9) {
      logger.error(
        "memory",
        `la memoria está al límite (${formatMB(mem.rss)} de ${formatMB(os.totalmem())}). Si el host cierra el bot, es por esto.`,
      );
    }
  }, CHECK_INTERVAL);

  if (monitorTimer.unref) monitorTimer.unref();
  logger.success(
    "memory",
    `monitor activo, aviso desde ${formatMB(LIMITE_SUAVE)}, revisión cada ${CHECK_INTERVAL / 60000}m`,
  );
}

function stopMemoryMonitor() {
  if (monitorTimer) {
    clearInterval(monitorTimer);
    monitorTimer = null;
  }
}

export { startMemoryMonitor, stopMemoryMonitor };
