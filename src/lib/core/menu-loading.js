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

export async function runMenuLoading(sock, chat, title = 'menu') {
  const steps = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const first = await sock.sendMessage(chat, {
    text: `cargando ${title}...\n${progressBar(0)} 0%`,
  });
  const key = first?.key;
  if (!key) return;

  for (const percent of steps.slice(1)) {
    await delay(320);
    await sock.sendMessage(chat, {
      text: `cargando ${title}...\n${progressBar(percent)} ${percent}%`,
      edit: key,
    });
  }

  await delay(350);
  try {
    await sock.sendMessage(chat, { delete: key });
  } catch (e) {
    // Si el borrado falla en ciertas versiones de Baileys, deja el último mensaje tal cual.
  }
}
