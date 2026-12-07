import { execSync } from "node:child_process";

const pluginConfig = {
  name: "update",
  alias: ["actualizar", "gitpull"],
  category: "owner",
  description: "Actualiza el bot desde el repositorio (git pull)",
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

async function handler(m) {
  await m.react?.("🔄").catch(() => {});
  try {
    const out = run("git pull");
    const msg = String(out || "").trim();

    if (msg.includes("Already up to date")) {
      return m.reply("✅ Ya está actualizado a la versión más reciente.");
    }
    if (msg) {
      return m.reply(`✅ *Actualización completada*\n\n${msg}\n\n> Reinicia el bot para aplicar cambios: \`.restart\``);
    }
    return m.reply("✅ Actualización completada.\n\n> Reinicia el bot para aplicar cambios: `.restart`");
  } catch (e) {
    const errText = String(e?.stderr || e?.message || e || "").trim();

    try {
      const status = run("git status --porcelain").trim();
      if (status) {
        const ignored = [".npm/", ".cache/", "tmp/", "node_modules/", "npm-debug.log"];
        const conflicted = status
          .split("\n")
          .map((l) => l.trimEnd())
          .filter((l) => l && !ignored.some((p) => l.includes(p)))
          .map((l) => `• ${l.slice(3).trim() || l}`);

        if (conflicted.length > 0) {
          return m.reply(
            "⚠️ *No se pudo actualizar por cambios locales/conflictos.*\n\n" +
              "*Archivos en conflicto/cambiados:*\n" +
              conflicted.join("\n") +
              "\n\n> Resuelve los cambios manualmente o restaura esos archivos y vuelve a intentar."
          );
        }
      }
    } catch {}

    const detail = errText ? `\n\nDetalle:\n${errText.slice(0, 800)}` : "";
    return m.reply("❌ Ocurrió un error al actualizar." + detail);
  }
}

export { pluginConfig as config, handler };
