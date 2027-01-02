/**
 * ———–·「 Deluxe Host 」·–———
 * Apartado HOST de Ai Miku: crea cuentas SSH (usuario/clave aleatorios)
 * en el host DeluxeHost y las entrega por PV al usuario.
 *
 * Configuración (en el .env del bot, NUNCA en el repo):
 *   DELUXEHOST_URL=https://app.true-seal.nyc.boxd.sh
 *   DELUXEHOST_BOT_KEY=<clave secreta compartida con el host>
 */
import te from "../../src/lib/core/error.js";

const pluginConfig = {
  name: "host",
  alias: ["deluxehost", "tunnel", "tunel", "ssh"],
  category: "host",
  description: "Deluxe Host: crea tu cuenta SSH (usuario/clave aleatorios), pide la APK o cambia de dominio. La entrega va por PV.",
  usage: ".host crear | .host apk | .host dominios | .host cuentas | .host borrar <id>",
  example: ".host crear",
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 10,
  energi: 0,
  isEnabled: true,
};

const HOST_URL = (process.env.DELUXEHOST_URL || "https://app.true-seal.nyc.boxd.sh").replace(/\/+$/, "");
const BOT_KEY = String(process.env.DELUXEHOST_BOT_KEY || "").trim();
const APK_URL = HOST_URL + "/descargar/DeluxeHost.apk";
const APP_URL = HOST_URL + "/";

function hostConfigured() {
  return Boolean(BOT_KEY);
}

async function hostFetch(path, opts = {}) {
  const res = await fetch(HOST_URL + path, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      "X-Bot-Key": BOT_KEY,
      ...(opts.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
  return data;
}

const waNumber = (jid) => String(jid || "").split("@")[0].replace(/[^0-9]/g, "");
const userTag = (m) => "@" + waNumber(m.sender);
const fmtDate = (ts) => (ts ? new Date(+ts).toLocaleString("es") : "-");

function cuentaTexto(m, acct, extra = "") {
  const tag = userTag(m);
  const nombre = m.pushName || tag;
  return (
    `🚀 *DELUXE HOST — TU CUENTA SSH* ${tag}\n\n` +
    `👤 *Usuario:* ${nombre}\n` +
    `🖥️ *Host:* ${acct.host}:${acct.port}\n` +
    `🔑 *Usuario SSH:* \`${acct.ssh_user}\`\n` +
    `🔒 *Contraseña:* \`${acct.password || "(solo se muestra al crearla)"}\`\n` +
    `🌐 *Dominio:* ${acct.domain}\n` +
    `⏳ *Vence:* ${fmtDate(acct.expires_at)}\n\n` +
    `📋 *Payload:*\n\`\`\`${acct.payload}\`\`\`\n` +
    `⌨️ *Comando:* \`${acct.ssh_cmd}\`\n` +
    (extra ? `\n${extra}\n` : "") +
    `\n📱 APK: ${APK_URL}\n🌍 App: ${APP_URL}\n\n` +
    `_Guarda estos datos, no los compartas._`
  );
}

async function handler(m, { sock, text, args }) {
  try {
    await m.react("🕕");
    const sub = String((args && args[0]) || (text || "").trim().split(/\s+/)[0] || "").toLowerCase();
    const rest = (args || []).slice(1).join(" ");

    if (!hostConfigured()) {
      await m.reply(
        "⚠️ *Deluxe Host aún no está conectado en este bot.*\n\n" +
        "Falta configurar `DELUXEHOST_BOT_KEY` en el entorno del bot (la misma clave que tiene el host en su `config.json`).\n\n" +
        `📱 APK: ${APK_URL}\n🌍 App: ${APP_URL}`
      );
      await m.react("⚠️");
      return;
    }

    // .host apk — pedir/descargar la APK (y el host)
    if (sub === "apk" || sub === "app" || sub === "descargar" || sub === "host") {
      await m.reply(
        `📱 *Deluxe Host APK*\n\n` +
        `⬇️ Descarga: ${APK_URL}\n` +
        `🌍 Web: ${APP_URL}\n\n` +
        `Dentro de la app: Perfil → 🚀 *Túnel SSH* para crear cuentas, ver host y payload.`
      );
      await m.react("✅");
      return;
    }

    // .host dominios — ver dominios disponibles para cambiar
    if (sub === "dominios" || sub === "dominio" || sub === "domains") {
      const doms = await hostFetch("/api/bot/host/domains");
      const lines = doms.map((d, i) => `${i + 1}. 🌐 *${d.label || d.domain}*\n   Host: ${d.host}:${d.port} · Dominio: ${d.domain}`).join("\n");
      await m.reply(`🌐 *Dominios Deluxe Host disponibles*\n\n${lines}\n\nUsa \`.host crear <número>\` para crear tu cuenta en ese dominio.`);
      await m.react("✅");
      return;
    }

    // .host cuentas — listar cuentas creadas desde el bot
    if (sub === "cuentas" || sub === "lista" || sub === "miscuentas") {
      const cuentas = await hostFetch("/api/bot/host/ssh");
      if (!cuentas.length) {
        await m.reply("No hay cuentas SSH creadas desde el bot todavía.\n\nCrea la tuya con `.host crear`.");
        await m.react("ℹ️");
        return;
      }
      const lines = cuentas.slice(0, 15).map((a) => `• \`${a.ssh_user}\` — ${a.domain} (vence ${fmtDate(a.expires_at)})`).join("\n");
      await m.reply(`🔑 *Cuentas SSH del bot (${cuentas.length})*\n\n${lines}\n\nPara borrar una: \`.host borrar <id>\` (el id se ve en la app, apartado Túnel SSH).`);
      await m.react("✅");
      return;
    }

    // .host borrar <id>
    if (sub === "borrar" || sub === "eliminar" || sub === "delete") {
      const id = String((args || [])[1] || rest || "").replace(/[^0-9]/g, "");
      if (!id) { await m.reply("Escribe el id: `.host borrar 123`"); await m.react("⚠️"); return; }
      await hostFetch("/api/bot/host/ssh/" + id, { method: "DELETE" });
      await m.reply(`🗑️ Cuenta SSH #${id} eliminada.`);
      await m.react("✅");
      return;
    }

    // .host crear [dominio] — flujo principal: aleatorio + PV con etiqueta
    if (sub === "crear" || sub === "create" || sub === "nueva" || sub === "ssh" || !sub) {
      // dominio opcional: número (1, 2…) o nombre
      let domainId = 0;
      const argDom = String((args || [])[1] || "").trim();
      let domsCache = null;
      if (/^\d+$/.test(argDom)) domainId = +argDom;
      else if (argDom) {
        domsCache = await hostFetch("/api/bot/host/domains");
        const hit = domsCache.find((d) => (d.domain || "").toLowerCase().includes(argDom.toLowerCase()) || (d.label || "").toLowerCase().includes(argDom.toLowerCase()));
        if (hit) domainId = hit.id;
      }

      const label = String(m.pushName || "miku").replace(/\s+/g, "").slice(0, 20) || "miku";
      const payload = { wa_number: waNumber(m.sender), label, days: 30 };
      if (domainId) payload.domain_id = domainId;

      const data = await hostFetch("/api/bot/host/ssh", { method: "POST", body: JSON.stringify(payload) });
      const acct = data.account;
      const textoPV = cuentaTexto(m, acct, "✅ Cuenta creada desde Ai Miku. Pega el payload en tu app de túnel o entra por la terminal de Deluxe Host.");
      const tag = userTag(m);

      let pvOk = false;
      try {
        await sock.sendMessage(m.sender, { text: textoPV });
        pvOk = true;
      } catch (e) {
        pvOk = false;
      }

      const esGrupo = String(m.chat || "").endsWith("@g.us");
      if (esGrupo) {
        if (pvOk) {
          await m.reply(`✅ ${tag} ¡tu cuenta SSH quedó creada!\n\n🔑 Te la mandé por *PV* (privado) con tu etiqueta, para que nadie más vea tu contraseña.\n\nRevisa tu chat privado conmigo. Si no te llegó, escríbeme al privado \`.host crear\`.`, { mentions: [m.sender] });
        } else {
          await m.reply(`⚠️ ${tag} tu cuenta SSH se creó, pero no pude escribirte por PV (¿tienes el privado bloqueado?).\n\nEscríbeme al privado con \`.host crear\` y te la entrego ahí.`, { mentions: [m.sender] });
        }
      } else {
        // Ya estamos en PV: el mensaje de arriba ya es la entrega.
        await m.react(pvOk ? "✅" : "⚠️");
        return;
      }
      await m.react("✅");
      return;
    }

    await m.reply(
      `🚀 *Deluxe Host — Ai Miku*\n\n` +
      `• \`.host crear\` — crea tu cuenta SSH (usuario/clave aleatorios) y te la mando por PV\n` +
      `• \`.host crear 1\` — créala en el dominio 1 (ver \`.host dominios\`)\n` +
      `• \`.host dominios\` — dominios disponibles para cambiar\n` +
      `• \`.host apk\` — pide/descarga la APK\n` +
      `• \`.host cuentas\` — cuentas creadas desde el bot\n` +
      `• \`.host borrar <id>\` — elimina una cuenta\n\n` +
      `📱 APK: ${APK_URL}`
    );
    await m.react("ℹ️");
  } catch (error) {
    try { await m.react("❌"); } catch {}
    await m.reply("❌ " + (error.message || "No se pudo completar la operación del host. Revisa que el host esté en línea."));
  }
}

export { pluginConfig as config, handler };
