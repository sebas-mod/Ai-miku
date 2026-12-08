/**
 * ✦ Ai Miku — Tarjetas HTML animadas del sistema RPG v2.
 * Se envían como mensaje de bot de IA (igual que los minijuegos) para que WhatsApp las muestre.
 */
import { CLASES, datosNivel, numero } from "./store.js";

const esc = (texto) =>
  String(texto ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);

const idAleatorio = () =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });

const CSS = String.raw`
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent;user-select:none}
html,body{background:transparent;color:#fdf4ff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif}
.app{
  width:100%;max-width:100%;border-radius:16px;overflow:hidden;position:relative;padding:14px 13px 16px;
  background:radial-gradient(circle at 88% 0%,rgba(244,114,182,.24) 0%,transparent 50%),
             radial-gradient(circle at 8% 100%,rgba(192,132,252,.2) 0%,transparent 54%),
             linear-gradient(180deg,#291a3d 0%,#1a1128 45%,#120c1c 100%);
  border:1px solid rgba(244,114,182,.3);
  box-shadow:0 16px 40px rgba(8,4,16,.65), inset 0 1px 0 rgba(255,255,255,.07);
}
.top{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.logo{width:36px;height:36px;border-radius:11px;flex:none;display:flex;align-items:center;justify-content:center;font-size:18px;
  background:linear-gradient(135deg,#f472b6,#a855f7);box-shadow:0 6px 16px rgba(244,114,182,.35)}
.meta{min-width:0;flex:1}
.marca{font-size:9.5px;letter-spacing:1.6px;color:rgba(255,255,255,.45);text-transform:uppercase}
.titulo{font-size:16.5px;font-weight:800;color:#fff;line-height:1.15}
.sub{font-size:10.5px;color:#d4bfe8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}
.dato{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.09);border-radius:11px;padding:8px 10px}
.dato span{display:block;font-size:9px;letter-spacing:1px;color:rgba(255,255,255,.45);text-transform:uppercase}
.dato b{display:block;font-size:14px;color:#fff;margin-top:3px}
.caja{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-radius:12px;padding:10px 11px;margin-top:9px}
.caja h4{font-size:10px;letter-spacing:1.3px;color:#f9a8d4;text-transform:uppercase;margin-bottom:7px;font-weight:800}
.linea{display:flex;justify-content:space-between;font-size:11.5px;color:#e9d5ff;padding:3px 0}
.linea b{color:#fff}
.barra{height:8px;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden;margin-top:4px}
.barra i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#f472b6,#a855f7)}
.barra.hp i{background:linear-gradient(90deg,#fb7185,#ef4444)}
.barra.mp i{background:linear-gradient(90deg,#818cf8,#3b82f6)}
.barra.xp i{background:linear-gradient(90deg,#fbbf24,#f59e0b)}
.texto{font-size:11.5px;color:#d9c8ec;line-height:1.55;margin-top:9px;text-align:center}
.pill{display:inline-block;border-radius:99px;padding:3px 9px;font-size:10px;font-weight:800;letter-spacing:.4px;
  background:rgba(244,114,182,.18);border:1px solid rgba(244,114,182,.45);color:#fbcfe8}
.pill.ok{background:rgba(34,197,94,.18);border-color:rgba(34,197,94,.5);color:#bbf7d0}
.pill.bad{background:rgba(239,68,68,.18);border-color:rgba(239,68,68,.5);color:#fecaca}
.escena{position:relative;height:104px;border-radius:13px;overflow:hidden;margin:10px 0;
  background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(0,0,0,.22));border:1px solid rgba(255,255,255,.08)}
.suelo{position:absolute;left:0;right:0;bottom:0;height:26px;background:rgba(0,0,0,.35)}
.moneda{position:absolute;top:-24px;font-size:19px;animation:caer 2.8s linear infinite;opacity:.95}
@keyframes caer{
  0%{transform:translateY(-20px) rotate(0deg);opacity:0}
  12%{opacity:1}
  100%{transform:translateY(112px) rotate(320deg);opacity:0}
}
.camion{position:absolute;bottom:18px;left:-96px;font-size:34px;animation:viajar 4.2s linear infinite}
@keyframes viajar{
  0%{left:-96px}
  100%{left:105%}
}
.carretera{position:absolute;bottom:9px;left:0;right:0;height:3px;
  background:repeating-linear-gradient(90deg,rgba(255,255,255,.4) 0 16px,transparent 16px 32px)}
.sirena{position:absolute;top:12px;left:50%;transform:translateX(-50%);font-size:26px;animation:alerta 0.9s ease-in-out infinite alternate}
@keyframes alerta{0%{opacity:.35;transform:translateX(-50%) scale(.94)}100%{opacity:1;transform:translateX(-50%) scale(1.08)}}
.destello{position:absolute;inset:0;background:radial-gradient(circle at 50% 55%,rgba(239,68,68,.28),transparent 62%);
  animation:parpadeo 1.4s ease-in-out infinite alternate}
@keyframes parpadeo{0%{opacity:.25}100%{opacity:.85}}
.estrellas{position:absolute;inset:0;background-image:radial-gradient(1.6px 1.6px at 20% 30%,rgba(255,255,255,.55),transparent),
  radial-gradient(1.6px 1.6px at 68% 18%,rgba(255,255,255,.4),transparent),
  radial-gradient(1.6px 1.6px at 44% 62%,rgba(255,255,255,.35),transparent),
  radial-gradient(1.6px 1.6px at 84% 72%,rgba(255,255,255,.3),transparent);
  animation:titilar 3.4s ease-in-out infinite alternate}
@keyframes titilar{0%{opacity:.4}100%{opacity:1}}
.icono{position:absolute;bottom:30px;left:50%;transform:translateX(-50%);font-size:44px;animation:flotar 2.2s ease-in-out infinite alternate;filter:drop-shadow(0 6px 14px rgba(0,0,0,.5))}
@keyframes flotar{0%{transform:translateX(-50%) translateY(2px) scale(.96)}100%{transform:translateX(-50%) translateY(-8px) scale(1.05)}}
.pie{margin-top:11px;font-size:9.5px;color:rgba(255,255,255,.4);text-align:center;letter-spacing:.4px}
`;

function tarjeta({ emoji = "🎮", marca = "Mundo RPG", titulo, sub, cuerpo }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${CSS}</style></head>
<body><div class="app">
  <div class="top">
    <div class="logo">${emoji}</div>
    <div class="meta">
      <div class="marca">${esc(marca)}</div>
      <div class="titulo">${esc(titulo)}</div>
      ${sub ? `<div class="sub">${esc(sub)}</div>` : ""}
    </div>
  </div>
  ${cuerpo}
  <div class="pie">Ai Miku ✦ Sistema RPG</div>
</div></body></html>`;
}

function barra(clase, valor, maximo) {
  const pct = Math.max(0, Math.min(100, Math.round((Number(valor) / Math.max(1, Number(maximo))) * 100)));
  return `<div class="barra ${clase}"><i style="width:${pct}%"></i></div>`;
}

function claseDe(pj) {
  return CLASES[pj.clase] || { nombre: pj.clase || "Aventurero", emoji: "🎮", descripcion: "" };
}

export function htmlPerfil(pj) {
  const c = claseDe(pj);
  const n = datosNivel(pj);
  const cuerpo = `
    <div class="grid">
      <div class="dato"><span>Nivel</span><b>⭐ ${n.nivel}</b></div>
      <div class="dato"><span>Clase</span><b>${c.emoji} ${esc(c.nombre)}</b></div>
      <div class="dato"><span>Oro</span><b>💰 ${numero(pj.oro)}</b></div>
      <div class="dato"><span>Banco</span><b>🏦 ${numero(pj.banco)}</b></div>
    </div>
    <div class="caja">
      <h4>Experiencia</h4>
      <div class="linea"><span>${numero(n.expEnNivel)} / ${numero(n.expRequerida)} EXP</span><b>${n.pct}%</b></div>
      ${barra("xp", n.expEnNivel, n.expRequerida)}
    </div>
    <div class="caja">
      <h4>Estado</h4>
      <div class="linea"><span>❤️ Vida</span><b>${numero(pj.hp)} / ${numero(pj.hpMax)}</b></div>
      ${barra("hp", pj.hp, pj.hpMax)}
      <div class="linea" style="margin-top:6px"><span>💙 Maná</span><b>${numero(pj.mana)} / ${numero(pj.manaMax)}</b></div>
      ${barra("mp", pj.mana, pj.manaMax)}
    </div>
    <div class="caja">
      <h4>Historial</h4>
      <div class="linea"><span>🛠️ Trabajos</span><b>${numero(pj.trabajos)}</b></div>
      <div class="linea"><span>🕶️ Crímenes</span><b>${numero(pj.crimenes)}</b></div>
      <div class="linea"><span>✅ Éxitos / ❌ Fallos</span><b>${numero(pj.exitos)} / ${numero(pj.fallos)}</b></div>
    </div>
    <div class="texto">Tu riqueza total es <b>${numero((pj.oro || 0) + (pj.banco || 0))} de oro</b>.<br>Sigue trabajando para subir de nivel.</div>`;
  return tarjeta({ emoji: c.emoji, titulo: pj.nombre, sub: `Nivel ${n.nivel} • ${c.nombre}`, cuerpo });
}

export function htmlTrabajo(pj, trabajo, ganancia, exp) {
  const n = datosNivel(pj);
  const monedas = [12, 30, 50, 70, 88]
    .map((x, i) => `<div class="moneda" style="left:${x}%;animation-delay:${(i * 0.45).toFixed(2)}s">🪙</div>`)
    .join("");
  const cuerpo = `
    <div class="escena">
      <div class="estrellas"></div>
      <div class="suelo"></div>
      ${monedas}
    </div>
    <div class="texto" style="margin-top:2px">
      Trabajaste como <b>${esc(trabajo)}</b><br>
      <span class="pill ok">+${numero(ganancia)} oro</span>
      <span class="pill">+${numero(exp)} EXP</span>
    </div>
    <div class="grid">
      <div class="dato"><span>Oro total</span><b>💰 ${numero(pj.oro)}</b></div>
      <div class="dato"><span>Nivel</span><b>⭐ ${n.nivel}</b></div>
    </div>
    <div class="caja">
      <h4>Progreso de nivel</h4>
      <div class="linea"><span>${numero(n.expEnNivel)} / ${numero(n.expRequerida)} EXP</span><b>${n.pct}%</b></div>
      ${barra("xp", n.expEnNivel, n.expRequerida)}
    </div>`;
  return tarjeta({ emoji: "🛠️", titulo: "Turno de trabajo", sub: pj.nombre, cuerpo });
}

export function htmlBanco(pj, accion, monto) {
  const n = datosNivel(pj);
  const camiones = [0, 1, 2]
    .map((i) => `<div class="camion" style="animation-delay:${(i * 1.4).toFixed(1)}s">🚚</div>`)
    .join("");
  const cuerpo = `
    <div class="escena">
      <div class="estrellas"></div>
      <div class="carretera"></div>
      <div class="suelo"></div>
      ${camiones}
    </div>
    <div class="texto" style="margin-top:2px">
      ${accion === "depositar"
        ? `Depositaste <span class="pill ok">${numero(monto)} oro</span> en el banco`
        : accion === "retirar"
          ? `Retiraste <span class="pill ok">${numero(monto)} oro</span> del banco`
          : "El camión blindado ya está en camino"}
    </div>
    <div class="grid">
      <div class="dato"><span>Cartera</span><b>💰 ${numero(pj.oro)}</b></div>
      <div class="dato"><span>Banco</span><b>🏦 ${numero(pj.banco)}</b></div>
    </div>
    <div class="caja">
      <h4>Cómo usar el banco</h4>
      <div class="linea"><span>Depositar</span><b>.rpgbanco depositar 500</b></div>
      <div class="linea"><span>Retirar</span><b>.rpgbanco retirar 500</b></div>
      <div class="linea"><span>Guardar todo</span><b>.rpgbanco depositar todo</b></div>
    </div>
    <div class="texto">Nivel ⭐ ${n.nivel} • El oro del banco no se pierde si te roban.</div>`;
  return tarjeta({ emoji: "🏦", titulo: "Banco de Ai Miku", sub: pj.nombre, cuerpo });
}

export function htmlCrimen(pj, exito, cambio, exp, texto) {
  const n = datosNivel(pj);
  const cuerpo = `
    <div class="escena">
      <div class="destello"></div>
      <div class="sirena">🚨</div>
      <div class="suelo"></div>
      <div style="position:absolute;bottom:22px;left:50%;transform:translateX(-50%);font-size:38px">
        ${exito ? "🕶️" : "👮"}
      </div>
    </div>
    <div class="texto" style="margin-top:2px">
      ${esc(texto)}<br>
      <span class="pill ${exito ? "ok" : "bad"}">${exito ? "+" : "-"}${numero(Math.abs(cambio))} oro</span>
      ${exito ? `<span class="pill">+${numero(exp)} EXP</span>` : ""}
    </div>
    <div class="grid">
      <div class="dato"><span>Cartera</span><b>💰 ${numero(pj.oro)}</b></div>
      <div class="dato"><span>Vida</span><b>❤️ ${numero(pj.hp)} / ${numero(pj.hpMax)}</b></div>
    </div>
    <div class="caja">
      <h4>Estado</h4>
      <div class="linea"><span>Vida</span><b>${numero(pj.hp)} / ${numero(pj.hpMax)}</b></div>
      ${barra("hp", pj.hp, pj.hpMax)}
      <div class="linea" style="margin-top:6px"><span>Nivel</span><b>⭐ ${n.nivel}</b></div>
      ${barra("xp", n.expEnNivel, n.expRequerida)}
    </div>`;
  return tarjeta({ emoji: "🕶️", titulo: "Operación clandestina", sub: pj.nombre, cuerpo });
}

export function htmlTransferencia(emisor, receptor, monto) {
  const cuerpo = `
    <div class="escena">
      <div class="estrellas"></div>
      <div class="suelo"></div>
      <div class="moneda" style="left:42%;animation-delay:.1s">🪙</div>
      <div class="moneda" style="left:58%;animation-delay:.7s">💸</div>
      <div class="moneda" style="left:73%;animation-delay:1.2s">🪙</div>
      <div style="position:absolute;bottom:24px;left:16px;font-size:26px">${esc(emisor.nombre.slice(0, 2))}</div>
      <div style="position:absolute;bottom:24px;right:16px;font-size:26px">${esc(receptor.nombre.slice(0, 2))}</div>
    </div>
    <div class="texto" style="margin-top:2px">
      Enviaste <span class="pill ok">${numero(monto)} oro</span> a <b>${esc(receptor.nombre)}</b>
    </div>
    <div class="grid">
      <div class="dato"><span>Tu cartera</span><b>💰 ${numero(emisor.oro)}</b></div>
      <div class="dato"><span>Su cartera</span><b>💰 ${numero(receptor.oro)}</b></div>
    </div>`;
  return tarjeta({ emoji: "💸", titulo: "Transferencia completada", sub: `${emisor.nombre} ➜ ${receptor.nombre}`, cuerpo });
}

export async function enviarHtml(sock, m, html, titulo = "Mundo RPG") {
  const contenido = {
    messageContextInfo: {
      deviceListMetadata: {},
      deviceListMetadataVersion: 2,
      botMetadata: { pluginMetadata: {}, richResponseSourcesMetadata: { sources: [] } },
    },
    botForwardedMessage: {
      message: {
        richResponseMessage: {
          messageType: 1,
          submessages: [{ messageType: 2, messageText: "Ai Miku" }],
          unifiedResponse: {
            data: Buffer.from(
              JSON.stringify({
                response_id: idAleatorio(),
                sections: [
                  {
                    view_model: {
                      primitive: {
                        __typename: "GenAIaeacdsnwHtmlPrimitive",
                        payload: html,
                        trusted_sources: [],
                      },
                      __typename: "GenAISingleLayoutViewModel",
                    },
                  },
                ],
              })
            ).toString("base64"),
          },
          contextInfo: {
            forwardingScore: 1,
            isForwarded: true,
            forwardedAiBotMessageInfo: { botJid: "0@bot", botName: "Ai Miku" },
            forwardOrigin: 4,
          },
        },
      },
    },
  };

  try {
    await sock.relayMessage(m.chat, contenido, {});
    try {
      await m.react?.("✨");
    } catch {}
    return true;
  } catch (e) {
    console.error(`[RPG:${titulo}] no se pudo enviar la tarjeta:`, e.message);
    try {
      await sock.sendMessage(
        m.chat,
        { text: "❌ No se pudo mostrar la escena RPG. Actualiza WhatsApp e intenta otra vez." },
        { quoted: m }
      );
    } catch {}
    return false;
  }
}

export function htmlEscena({
  emoji = "🎲",
  titulo = "Acción RPG",
  sub = "",
  arte = "estrellas",
  texto = "",
  etiquetas = [],
  datos = [],
}) {
  let escenografia = '<div class="estrellas"></div>';
  if (arte === "monedas") {
    escenografia =
      '<div class="estrellas"></div><div class="suelo"></div>' +
      [12, 32, 52, 72, 88]
        .map((x, i) => `<div class="moneda" style="left:${x}%;animation-delay:${(i * 0.4).toFixed(2)}s">🪙</div>`)
        .join("");
  } else if (arte === "banco") {
    escenografia =
      '<div class="estrellas"></div><div class="carretera"></div><div class="suelo"></div>' +
      [0, 1, 2].map((i) => `<div class="camion" style="animation-delay:${(i * 1.4).toFixed(1)}s">🚚</div>`).join("");
  } else if (arte === "peligro") {
    escenografia = '<div class="destello"></div><div class="sirena">🚨</div><div class="suelo"></div>';
  } else if (arte === "bosque") {
    escenografia = '<div class="estrellas"></div><div class="suelo"></div>';
  } else if (arte === "nada") {
    escenografia = '<div class="suelo"></div>';
  }

  const pills = etiquetas
    .map((e) => `<span class="pill ${e.tipo || ""}">${esc(e.texto)}</span>`)
    .join(" ");

  const rejilla = datos.length
    ? `<div class="grid">${datos
        .map((d) => `<div class="dato"><span>${esc(d[0])}</span><b>${esc(d[1])}</b></div>`)
        .join("")}</div>`
    : "";

  const cuerpo = `
    <div class="escena">${escenografia}<div class="icono">${emoji}</div></div>
    ${texto ? `<div class="texto" style="margin-top:2px">${texto}</div>` : ""}
    ${pills ? `<div class="texto">${pills}</div>` : ""}
    ${rejilla}`;

  return tarjeta({ emoji, titulo, sub, cuerpo });
}

export { esc };
