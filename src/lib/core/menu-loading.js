/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function progressBar(percent, size = 10) {
  const filled = Math.round((percent / 100) * size);
  const empty = Math.max(0, size - filled);
  return `[${'█'.repeat(filled)}${'░'.repeat(empty)}]`;
}

/**
 * Se mantiene por compatibilidad con los menús viejos.
 * El menú ya no muestra la barra de carga; ahora solo se usa en descargas.
 */
export async function runMenuLoading() {
  return;
}

/**
 * Muestra "cargando <texto>..." con una barra que avanza sola.
 * Devuelve { finish } para cerrarla cuando el archivo ya se envió.
 */
export async function startLoading(sock, chat, title = 'archivo') {
  const texto = (percent) => `cargando ${title}...\n${progressBar(percent)} ${percent}%`;

  let key = null;
  try {
    const first = await sock.sendMessage(chat, { text: texto(0) });
    key = first?.key || null;
  } catch {}

  if (!key) return { finish: async () => {} };

  let percent = 0;
  let stopped = false;

  const loop = (async () => {
    while (!stopped && percent < 90) {
      await delay(320);
      if (stopped) break;
      percent += 10;
      try {
        await sock.sendMessage(chat, { text: texto(percent), edit: key });
      } catch {
        break;
      }
    }
  })();

  let closed = false;
  const finish = async () => {
    if (closed) return;
    closed = true;
    stopped = true;
    try {
      await loop;
    } catch {}
    try {
      await sock.sendMessage(chat, { text: texto(100), edit: key });
      await delay(250);
    } catch {}
    try {
      await sock.sendMessage(chat, { delete: key });
    } catch {
      // Si el borrado falla en algunas versiones de Baileys, queda el último mensaje.
    }
  };

  return { finish };
}
