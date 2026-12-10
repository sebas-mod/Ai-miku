import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const pluginConfig = {
  name: "update",
  alias: ["actualizar", "actualizarcodigo"],
  category: "owner",
  description: "Actualiza el bot desde el repositorio y reinicia",
  usage: ".update",
  example: ".update",
  isOwner: true,
  cooldown: 5,
  energi: 0,
  isEnabled: true,
};

function run(cmd) {
  return execSync(cmd, { encoding: "utf-8", timeout: 120000, stdio: ["ignore", "pipe", "pipe"] });
}

// En paneles como Pterodactyl o Altare el proceso lo controla el panel.
// Si el bot abre otra copia y se cierra, el panel corta el reinicio y queda apagado.
function enPanel() {
  return Boolean(
    process.env.P_SERVER_UUID ||
      process.env.P_SERVER_CONTAINER ||
      process.env.PTERODACTYL ||
      process.env.SERVER_MEMORY ||
      /\/home\/container/.test(process.cwd()),
  );
}

async function recargarPlugins() {
  const { hotReloadPlugin } = await import("../../src/lib/core/plugins.js");
  const base = path.join(process.cwd(), "plugins");
  const archivos = [];
  const recorrer = (dir) => {
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) recorrer(full);
      else if (item.name.endsWith(".js") && !item.name.startsWith("_")) archivos.push(full);
    }
  };
  recorrer(base);

  let ok = 0;
  for (const archivo of archivos) {
    try {
      const r = await hotReloadPlugin(archivo);
      if (r?.success) ok++;
    } catch {}
  }
  return { ok, total: archivos.length };
}

function scheduleRestart() {
  setTimeout(() => {
    const cwd = process.cwd();
    const isWindows = process.platform === "win32";
    const command = isWindows ? "cmd.exe" : "node";
    const args = isWindows ? ["/c", "start", "/b", "node", "index.js"] : ["index.js"];

    const child = spawn(command, args, {
      cwd,
      detached: true,
      stdio: "ignore",
      shell: isWindows,
      env: { ...process.env, RESTARTED: "true", RESTART_TIME: Date.now().toString() },
    });
    child.unref();
    setTimeout(() => process.exit(0), 500);
  }, 2000);
}

async function handler(m, { text }) {
  await m.react?.("🔄").catch(() => {});
  try {
    const stdout = run("git pull" + (m.fromMe && text ? " " + text : ""));
    let messager = stdout.toString();

    if (messager.includes("Already up to date")) {
      return m.reply("⚠️ 𝙔𝘼 𝙀𝙎𝙏𝘼 𝘼𝘾𝙏𝙐𝘼𝙇𝙄𝙕𝘼𝘿𝙊 𝘼 𝙇𝘼 𝙑𝙀𝙍𝙎𝙄𝙊́𝙉 𝙍𝙀𝘾𝙄𝙀𝙉𝙏𝙀.");
    }

    if (messager.includes("Updating") || messager.trim()) {
      if (enPanel()) {
        // El panel no reinicia solo: se recargan los plugins sin apagar el bot.
        let recarga = null;
        try {
          recarga = await recargarPlugins();
        } catch {}
        const extra = recarga
          ? `\n> Plugins recargados: *${recarga.ok}/${recarga.total}*. No hace falta reiniciar.`
          : `\n> Toca *Reiniciar* en el panel para aplicar los cambios.`;
        return m.reply(`*[ UPDATE ]*\n\n${messager}${extra}`);
      }
      await m.reply(`*[ UPDATE ]*\n\n${messager}\n\n> Reiniciando...`);
      scheduleRestart();
      return;
    }

    return m.reply("✅ Ya está actualizado a la versión más reciente.");
  } catch (e) {
    try {
      const status = run("git status --porcelain");
      if (status.length > 0) {
        const conflictedFiles = status
          .toString()
          .split("\n")
          .filter((line) => line.trim() !== "")
          .map((line) => {
            if (
              line.includes(".npm/") ||
              line.includes(".cache/") ||
              line.includes("tmp/") ||
              line.includes("node_modules/") ||
              line.includes("npm-debug.log")
            ) {
              return null;
            }
            return "*→ " + line.slice(3) + "*";
          })
          .filter(Boolean);

        if (conflictedFiles.length > 0) {
          const errorMessage = `⚠️ Error\n> *Se han encontrado cambios locales en los archivos del bot que entran en conflicto con las nuevas actualizaciones del repositorio. Para actualizar, restaura esos archivos o realiza las actualizaciones manualmente.*\n\n*\`ARCHIVOS EN CONFLICTO:\`*\n\n${conflictedFiles.join("\n")}`;
          return m.reply(errorMessage);
        }
      }
    } catch {}

    const detail = String(e?.stderr || e?.message || e || "").trim();
    return m.reply("❌ Ocurrió un error al actualizar." + (detail ? `\n\n${detail.slice(0, 800)}` : ""));
  }
}

export { pluginConfig as config, handler };
