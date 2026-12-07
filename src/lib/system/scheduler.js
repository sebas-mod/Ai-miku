/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { getDatabase } from "../data/database.js";
import { logger } from "../core/logger.js";
import { CronJob } from "cron";
import moment from "moment-timezone";
import { saluranCtx } from "../core/context.js";
import config from "../../../config.js";

const scheduledTasks = new Map();
const activeCronJobs = new Map();
const TZ = "America/Argentina/Buenos_Aires";

function getMsUntilTime(hour, minute = 0) {
  const now = moment.tz(TZ);
  const target = moment
    .tz(TZ)
    .hour(hour)
    .minute(minute)
    .second(0)
    .millisecond(0);
  if (target.isSameOrBefore(now)) target.add(1, "day");
  return target.diff(now);
}

function formatTimeRemaining(ms) {
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
}

function startDailyLimitReset(options = {}) {
  const hour = options.hour ?? 0;
  const minute = options.minute ?? 0;
  const defaultLimit = options.defaultLimit ?? 25;

  if (activeCronJobs.has("dailyLimitReset")) {
    activeCronJobs.get("dailyLimitReset").stop();
    activeCronJobs.delete("dailyLimitReset");
  }

  const job = new CronJob(
    `${minute} ${hour} * * *`,
    async () => {
      try {
        const db = getDatabase();
        const resetCount = db.resetAllEnergi(defaultLimit, -1);
        logger.success(
          "Scheduler",
          `¡límite diario reiniciado! ${resetCount} usuarios reiniciados (normales: ${defaultLimit}, premium: ∞)`,
        );
        db.incrementStat("dailyResets");
        db.setting("lastLimitReset", new Date().toISOString());
      } catch (error) {
        logger.error("Scheduler", `falló el reinicio del límite diario: ${error.message}`);
      }
    },
    null,
    true,
    TZ,
  );

  activeCronJobs.set("dailyLimitReset", job);
  logger.info(
    "Scheduler",
    `reinicio diario del límite activado a las ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} (${TZ})`,
  );
}

async function scheduleMessage(options, sock) {
  const {
    id,
    jid,
    message,
    hour,
    minute = 0,
    repeat = false,
    createdAt = null,
    ...meta
  } = options;

  if (!id || !jid || !message || hour === undefined) {
    throw new Error("Faltan opciones requeridas: id, jid, message, hour");
  }

  if (scheduledTasks.has(id)) cancelScheduledMessage(id);

  const task = {
    id,
    jid,
    message,
    hour,
    minute,
    repeat,
    createdAt: createdAt || new Date().toISOString(),
    nextRun: null,
    ...meta,
  };

  if (activeCronJobs.has(id)) {
    activeCronJobs.get(id).stop();
    activeCronJobs.delete(id);
  }

  const job = new CronJob(
    `${minute} ${hour} * * *`,
    async () => {
      try {
        await sock.sendMessage(jid, message);
        logger.success("Scheduler", `mensaje programado enviado: ${id}`);
        const db = getDatabase();
        db.incrementStat("scheduledMessagesSent");

        if (!repeat) {
          job.stop();
          scheduledTasks.delete(id);
          activeCronJobs.delete(id);
        } else {
          task.nextRun = job.nextDate().toISO();
        }
      } catch (error) {
        logger.error(
          "Scheduler",
          `No se pudo enviar el mensaje programado ${id}: ${error.message}`,
        );
      }
    },
    null,
    true,
    TZ,
  );

  task.nextRun = job.nextDate().toISO();
  activeCronJobs.set(id, job);
  scheduledTasks.set(id, task);

  logger.info(
    "Scheduler",
    `mensaje programado: ${id} a las ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
  );
  return task;
}

function cancelScheduledMessage(id) {
  if (activeCronJobs.has(id)) {
    activeCronJobs.get(id).stop();
    activeCronJobs.delete(id);
  }
  if (scheduledTasks.has(id)) {
    scheduledTasks.delete(id);
    logger.info("Scheduler", `mensaje programado cancelado: ${id}`);
    return true;
  }
  return false;
}

function getScheduledMessages() {
  return Array.from(scheduledTasks.values());
}

function getScheduledMessage(id) {
  return scheduledTasks.get(id) || null;
}

function saveScheduledMessages() {
  try {
    const db = getDatabase();
    const tasks = Array.from(scheduledTasks.values());
    db.setting("scheduledMessages", tasks);
    logger.debug("Scheduler", `guardados ${tasks.length} mensajes programados`);
  } catch (error) {
    logger.error(
      "Scheduler",
      `No se pudieron guardar los mensajes programados: ${error.message}`,
    );
  }
}

function loadScheduledMessages(sock) {
  try {
    const db = getDatabase();
    const savedTasks = db.setting("scheduledMessages") || [];
    for (const task of savedTasks) {
      if (task.repeat || new Date(task.nextRun) > new Date()) {
        scheduleMessage(task, sock);
      }
    }
    logger.info("Scheduler", `cargados ${savedTasks.length} mensajes programados`);
  } catch (error) {
    logger.error(
      "Scheduler",
      `No se pudieron cargar los mensajes programados: ${error.message}`,
    );
  }
}

function stopAllSchedulers() {
  saveScheduledMessages();
  for (const [id, job] of activeCronJobs) {
    job.stop();
    logger.debug("Scheduler", `detenido: ${id}`);
  }
  activeCronJobs.clear();
  if (groupScheduleSock) groupScheduleSock = null;
  sewaSock = null;
  logger.info("Scheduler", "todos los planificadores detenidos");
}

function getSchedulerStatus() {
  const db = getDatabase();
  return {
    dailyResetEnabled: activeCronJobs.has("dailyLimitReset"),
    lastLimitReset: db.setting("lastLimitReset") || "Nunca",
    scheduledMessagesCount: scheduledTasks.size,
    totalResets: db.getStats("dailyResets"),
    totalMessagesSent: db.getStats("scheduledMessagesSent"),
  };
}

const schedulerRegistry = {
  dailyLimitReset: {
    name: "Reinicio diario de límites",
    key: "dailyLimitReset",
    description: "Restablece el límite del usuario a las 00:00",
  },
  groupSchedule: {
    name: "Programación de grupos",
    key: "groupSchedule",
    description: "Apertura/cierre automático del grupo",
  },
  sewaChecker: {
    name: "Revisor de alquileres",
    key: "sewaChecker",
    description: "Revisa alquileres vencidos cada 10 minutos",
  },
  scheduledMessages: {
    name: "Planificador de mensajes",
    key: "scheduledMessages",
    description: "Recordatorios y horarios libres del dueño",
  },
};

function isSchedulerRunning(name) {
  const key = name.toLowerCase().replace(/[\s-]/g, "");
  if (key === "dailylimitreset" || key === "limitreset" || key === "limit")
    return activeCronJobs.has("dailyLimitReset");
  if (key === "groupschedule" || key === "groupsched" || key === "group")
    return activeCronJobs.has("groupSchedule");
  if (key === "sewachecker" || key === "sewa")
    return activeCronJobs.has("sewaChecker");
  if (key === "scheduledmessages" || key === "messages" || key === "msg")
    return scheduledTasks.size > 0;
  return false;
}

function getFullSchedulerStatus() {
  const db = getDatabase();
  const status = {
    schedulers: [
      {
        name: "Reinicio diario de límites",
        key: "limitreset",
        running: activeCronJobs.has("dailyLimitReset"),
        description: "Restablece el límite del usuario a las 00:00",
        lastRun: db.setting("lastLimitReset") || "Nunca",
        stats: { totalResets: db.getStats("dailyResets") || 0 },
      },
      {
        name: "Programación de grupos",
        key: "groupschedule",
        running: activeCronJobs.has("groupSchedule"),
        description: "Apertura/cierre automático programado",
        lastRun: "-",
        stats: {},
      },
      {
        name: "Revisor de alquileres",
        key: "sewa",
        running: activeCronJobs.has("sewaChecker"),
        description: "Revisa alquileres vencidos cada 10 minutos",
        lastRun: "-",
        stats: {},
      },
      {
        name: "Planificador de mensajes",
        key: "messages",
        running: scheduledTasks.size > 0,
        description: "Recordatorios y horarios personalizados del dueño",
        lastRun: "-",
        stats: {
          activeMessages: scheduledTasks.size,
          totalSent: db.getStats("scheduledMessagesSent") || 0,
        },
      },
    ],
    summary: { totalActive: 0, totalInactive: 0 },
  };
  status.schedulers.forEach((s) => {
    if (s.running) status.summary.totalActive++;
    else status.summary.totalInactive++;
  });
  return status;
}

function stopSchedulerByName(name) {
  const key = name.toLowerCase().replace(/[\s-]/g, "");
  let stopped = false;
  let schedulerName = "";

  if (key === "dailylimitreset" || key === "limitreset" || key === "limit") {
    if (activeCronJobs.has("dailyLimitReset")) {
      activeCronJobs.get("dailyLimitReset").stop();
      activeCronJobs.delete("dailyLimitReset");
      stopped = true;
      schedulerName = "Reinicio diario de límites";
    }
  }

  if (key === "groupschedule" || key === "groupsched" || key === "group") {
    if (activeCronJobs.has("groupSchedule")) {
      activeCronJobs.get("groupSchedule").stop();
      activeCronJobs.delete("groupSchedule");
    }
    groupScheduleSock = null;
    stopped = true;
    schedulerName = "Programación de grupos";
  }

  if (key === "sewachecker" || key === "sewa") {
    if (activeCronJobs.has("sewaChecker")) {
      activeCronJobs.get("sewaChecker").stop();
      activeCronJobs.delete("sewaChecker");
      stopped = true;
      schedulerName = "Revisor de alquileres";
    }
    sewaSock = null;
  }

  if (key === "scheduledmessages" || key === "messages" || key === "msg") {
    for (const [id] of scheduledTasks) cancelScheduledMessage(id);
    stopped = true;
    schedulerName = "Planificador de mensajes";
  }

  if (key === "all") {
    stopAllSchedulers();
    return { stopped: true, name: "Todos los planificadores" };
  }

  if (stopped) logger.info("Scheduler", `detenido: ${schedulerName}`);
  return { stopped, name: schedulerName };
}

function startSchedulerByName(name, sock, config = null) {
  const key = name.toLowerCase().replace(/[\s-]/g, "");
  let started = false;
  let schedulerName = "";
  const cfg = config;

  if (key === "dailylimitreset" || key === "limitreset" || key === "limit") {
    if (!activeCronJobs.has("dailyLimitReset")) {
      startDailyLimitReset({
        hour: cfg.scheduler?.resetHour ?? 0,
        minute: cfg.scheduler?.resetMinute ?? 0,
        defaultLimit: cfg.energi?.default ?? 25,
      });
      started = true;
      schedulerName = "Reinicio diario de límites";
    }
  }

  if (key === "groupschedule" || key === "groupsched" || key === "group") {
    if (sock) {
      startGroupScheduleChecker(sock);
      started = true;
      schedulerName = "Programación de grupos";
    }
  }

  if (key === "sewachecker" || key === "sewa") {
    if (sock && !activeCronJobs.has("sewaChecker")) {
      startSewaChecker(sock);
      started = true;
      schedulerName = "Revisor de alquileres";
    }
  }

  if (key === "scheduledmessages" || key === "messages" || key === "msg") {
    if (sock) {
      loadScheduledMessages(sock);
      started = true;
      schedulerName = "Planificador de mensajes";
    }
  }

  if (key === "all") {
    if (sock) {
      initScheduler(cfg, sock);
      startGroupScheduleChecker(sock);
      startSewaChecker(sock);
      return { started: true, name: "Todos los planificadores" };
    }
  }

  if (started) logger.info("Scheduler", `iniciado: ${schedulerName}`);
  return { started, name: schedulerName };
}

function initScheduler(config, sock = null) {
  if (config.features?.dailyLimitReset !== false) {
    startDailyLimitReset({
      hour: config.scheduler?.resetHour ?? 0,
      minute: config.scheduler?.resetMinute ?? 0,
      defaultLimit: config.energi?.default ?? 25,
    });
  }
  if (sock) loadScheduledMessages(sock);

  new CronJob(
    "*/5 * * * *",
    () => {
      if (scheduledTasks.size > 0) saveScheduledMessages();
    },
    null,
    true,
    TZ,
  );

  logger.success("Scheduler", "planificador iniciado");
}

let groupScheduleSock = null;
const notifiedGroups = new Set();

async function startGroupScheduleChecker(sock) {
  if (activeCronJobs.has("groupSchedule")) {
    activeCronJobs.get("groupSchedule").stop();
    activeCronJobs.delete("groupSchedule");
  }

  groupScheduleSock = sock;
  notifiedGroups.clear();

  const job = new CronJob(
    "* * * * *",
    async () => {
      if (!groupScheduleSock) return;

      try {
        const db = getDatabase();
        const now = moment.tz(TZ);
        const currentTime = now.format("HH:mm");
        const groups = db.db?.data?.groups || {};
        if (!groups || typeof groups !== "object") return;

        for (const [groupId, group] of Object.entries(groups)) {
          if (!group || typeof group !== "object") continue;
          const notifyKey = `${groupId}_${currentTime}`;
          if (notifiedGroups.has(notifyKey)) continue;

          if (group.scheduleOpen === currentTime) {
            try {
              await groupScheduleSock.groupSettingUpdate(
                groupId,
                "not_announcement",
              );

              let groupName = "Grupo";
              try {
                const meta = await groupScheduleSock.groupMetadata(groupId);
                groupName = meta?.subject || groupName;
              } catch {}

              const openTemplate = group.scheduleOpenMsg ||
                `🔓 *AUTO ABIERTO*\n\n> Grupo abierto automáticamente según el horario.\n> Hora: {time}`;
              const openText = String(openTemplate)
                .replace(/\{group\}/gi, groupName)
                .replace(/\{time\}/gi, currentTime)
                .replace(/\{date\}/gi, now.format("DD/MM/YYYY"))
                .replace(/\{day\}/gi, now.format("dddd"))
                .replace(/\{count\}/gi, String(group.memberCount ?? "-"))
                .replace(/\{prefix\}/gi, config.prefix || ".");

              await groupScheduleSock.sendMessage(groupId, {
                text: openText,
              });
              notifiedGroups.add(notifyKey);
              logger.success(
                "GroupSchedule",
                `grupo ${groupId} abierto a las ${currentTime}`,
              );
            } catch (e) {
              if (
                e.message?.includes("not-authorized") ||
                e.message?.includes("admin")
              ) {
                logger.warn(
                  "GroupSchedule",
                  `El bot no es admin en ${groupId}, no puede abrir el grupo`,
                );
                try {
                  await groupScheduleSock.sendMessage(groupId, {
                    text: `⚠️ *NO SE PUDO ABRIR EL GRUPO*\n\n> El bot no es administrador y no puede cambiar los ajustes del grupo.\n> Hazlo administrador para activar esta función.`,
                  });
                } catch { }
              } else {
                logger.error(
                  "GroupSchedule",
                  `No se pudo abrir ${groupId}: ${e.message}`,
                );
              }
              notifiedGroups.add(notifyKey);
            }
          }

          if (group.scheduleClose === currentTime) {
            try {
              await groupScheduleSock.groupSettingUpdate(
                groupId,
                "announcement",
              );

              let groupName = "Grupo";
              try {
                const meta = await groupScheduleSock.groupMetadata(groupId);
                groupName = meta?.subject || groupName;
              } catch {}

              const closeTemplate = group.scheduleCloseMsg ||
                `🔒 *AUTO CERRADO*\n\n> Grupo cerrado automáticamente según el horario.\n> Hora: {time}`;
              const closeText = String(closeTemplate)
                .replace(/\{group\}/gi, groupName)
                .replace(/\{time\}/gi, currentTime)
                .replace(/\{date\}/gi, now.format("DD/MM/YYYY"))
                .replace(/\{day\}/gi, now.format("dddd"))
                .replace(/\{count\}/gi, String(group.memberCount ?? "-"))
                .replace(/\{prefix\}/gi, config.prefix || ".");

              await groupScheduleSock.sendMessage(groupId, {
                text: closeText,
              });
              notifiedGroups.add(notifyKey);
              logger.success(
                "GroupSchedule",
                `grupo ${groupId} cerrado a las ${currentTime}`,
              );
            } catch (e) {
              if (
                e.message?.includes("not-authorized") ||
                e.message?.includes("admin")
              ) {
                logger.warn(
                  "GroupSchedule",
                  `El bot no es admin en ${groupId}, no puede cerrar el grupo`,
                );
                try {
                  await groupScheduleSock.sendMessage(groupId, {
                    text: `⚠️ *NO SE PUDO CERRAR EL GRUPO*\n\n> El bot no es administrador y no puede cambiar los ajustes del grupo.\n> Hazlo administrador para activar esta función.`,
                  });
                } catch { }
              } else {
                logger.error(
                  "GroupSchedule",
                  `No se pudo cerrar ${groupId}: ${e.message}`,
                );
              }
              notifiedGroups.add(notifyKey);
            }
          }
        }

        if (now.second() === 0 && now.minute() === 0) notifiedGroups.clear();
      } catch (error) {
        logger.error("GroupSchedule", `error del verificador: ${error.message}`);
      }
    },
    null,
    true,
    TZ,
  );

  activeCronJobs.set("groupSchedule", job);
  logger.info(
    "Scheduler",
    "verificador de horarios de grupo iniciado (CronJob, cada minuto)",
  );
}

let sewaSock = null;

async function startSewaChecker(sock) {
  sewaSock = sock;

  const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
  const ONE_HOUR_MS = 60 * 60 * 1000;

  if (activeCronJobs.has("sewaChecker")) {
    activeCronJobs.get("sewaChecker").stop();
    activeCronJobs.delete("sewaChecker");
  }

  const doCheck = async () => {
    try {
      const db = getDatabase();
      const sewaData = db.db.data.sewa;
      if (
        !sewaData ||
        !sewaData.enabled ||
        !sewaData.groups ||
        Object.keys(sewaData.groups).length === 0
      )
        return;

      const sewaGroups = db.db.data.sewa.groups || {};
      const now = Date.now();
      let expiredCount = 0;
      let warnedCount = 0;

      for (const [groupId, data] of Object.entries(sewaGroups)) {
        if (data.isLifetime) continue;
        if (data.status === "expired") continue;

        if (data.expiredAt <= now) {
          try {
            await sewaSock.sendText(
              groupId,
              `⏰ *ALQUILER FINALIZADO*\n\nEl alquiler del bot en este grupo terminó.\nEl bot va a salir del grupo.\n\nContacta al dueño para renovar el alquiler.`,
              null,
              {
                contextInfo: saluranCtx(),
              },
            ).catch(() => { });
            await new Promise((r) => setTimeout(r, 2000));
            await sewaSock.groupLeave(groupId).catch(() => { });
          } catch (e) {
            logger.error(
              "Scheduler",
              `No se pudo salir del grupo expirado: ${e.message}`,
            );
          } finally {
            data.status = "expired";
            data.expiredLeftAt = Date.now();
            expiredCount++;
            await new Promise((r) => setTimeout(r, 3000));
          }
          continue;
        }

        const remaining = data.expiredAt - now;

        if (remaining <= ONE_HOUR_MS && !data._warned1h) {
          try {
            const minutes = Math.floor(remaining / 60000);
            await sewaSock.sendText(
              groupId,
              `⚠️ *AVISO DE ALQUILER*\n\n¡Quedan solo *${minutes} minutos* de alquiler!\nContacta al dueño para renovar cuanto antes.\n\nSi no se renueva, el bot saldrá automáticamente.`,
              null,
              {
                contextInfo: saluranCtx(),
              },
            );
            data._warned1h = true;
            warnedCount++;
            await new Promise((r) => setTimeout(r, 2000));
          } catch { }
        } else if (
          remaining <= THREE_DAYS_MS &&
          remaining > ONE_HOUR_MS &&
          !data._warned3d
        ) {
          try {
            const days = Math.floor(remaining / 86400000);
            const hours = Math.floor((remaining % 86400000) / 3600000);
            await sewaSock.sendText(
              groupId,
              `⚠️ *AVISO DE ALQUILER*\n\nQuedan *${days}d ${hours}h* de alquiler\nContacta al dueño para renovar cuanto antes.\n\nSi no se renueva, el bot saldrá automáticamente.`,
              null,
              {
                contextInfo: saluranCtx(),
              },
            );
            data._warned3d = true;
            warnedCount++;
            await new Promise((r) => setTimeout(r, 2000));
          } catch { }
        }
      }

      if (expiredCount > 0 || warnedCount > 0) {
        db.db.write();
        logger.success(
          "Scheduler",
          `revisión de alquileres: ${expiredCount} vencidos, ${warnedCount} avisados`,
        );
      }
    } catch (error) {
      logger.error("Scheduler", `falló la revisión de alquileres: ${error.message}`);
    }
  };

  doCheck();

  const job = new CronJob("*/10 * * * *", doCheck, null, true, TZ);
  activeCronJobs.set("sewaChecker", job);
  logger.info("Scheduler", "revisor de alquileres activado (CronJob, cada 10 minutos)");
}

function startAutoBioChecker(sock) {
  if (activeCronJobs.has("autoBioChecker")) {
    activeCronJobs.get("autoBioChecker").stop();
    activeCronJobs.delete("autoBioChecker");
  }

  function formatUptime(seconds) {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    let res = "";
    if (d > 0) res += `${d}d `;
    if (h > 0) res += `${h}h `;
    res += `${m}m ${s}s`;
    return res.trim();
  }

  const doCheck = async () => {
    try {
      const db = getDatabase();
      const status = db.setting("autobio_status");
      if (!status) return;

      const template = db.setting("autobio_text") || "Bot activo | 🕒 {clock} | ⏳ {runtime}";

      const clock = moment().tz(TZ).format("HH:mm");
      const runtime = formatUptime(process.uptime());
      const botname = config.bot?.name || "Bot";
      const version = config.bot?.version || "1.0.0";

      const newBio = template
        .replace(/{clock}/gi, clock)
        .replace(/{runtime}/gi, runtime)
        .replace(/{botname}/gi, botname)
        .replace(/{version}/gi, version);

      await sock.updateProfileStatus(newBio);
    } catch (error) {
      logger.error("Scheduler", `falló la revisión de la biografía: ${error.message}`);
    }
  };

  const intervalMs = getDatabase().setting("autobio_interval") || 60000;

  doCheck();
  const timerId = setInterval(doCheck, intervalMs);
  activeCronJobs.set("autoBioChecker", {
    stop: () => clearInterval(timerId)
  });
  logger.info("Scheduler", `actualizador de biografía activado (cada ${intervalMs / 1000}s)`);
}

export {
  initScheduler,
  stopAllSchedulers,
  startDailyLimitReset,
  startGroupScheduleChecker,
  startSewaChecker,
  startAutoBioChecker,
  scheduleMessage,
  cancelScheduledMessage,
  getScheduledMessages,
  getScheduledMessage,
  saveScheduledMessages,
  loadScheduledMessages,
  getMsUntilTime,
  formatTimeRemaining,
  getSchedulerStatus,
  getFullSchedulerStatus,
  isSchedulerRunning,
  startSchedulerByName,
  stopSchedulerByName,
};
