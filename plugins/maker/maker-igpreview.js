/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
/**
 * ✦ Ai Miku — Tarjeta de vista previa estilo Instagram
 * ✦ Ubicación : plugins/maker/maker-igpreview.js
 */
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const pluginConfig = {
  name: 'igpreview',
  alias: ['igcard', 'tarjetaig', 'vistaig'],
  category: 'maker',
  description: 'Crea una tarjeta con estilo de publicación de Instagram a partir de una imagen.',
  usage: '.igpreview nombre | descripción | frase | fondo(opcional)',
  example: '.igpreview Sebas | Creador de Ai Miku | la vida es un bug con parches | blur',
  isOwner: false,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 8,
  energi: 2,
  isEnabled: true,
};

const FONTS_DIR = join(process.cwd(), 'temp', 'fonts');
const ANTON_URL = 'https://github.com/google/fonts/raw/main/ofl/anton/Anton-Regular.ttf';
const INTER_URL = 'https://github.com/google/fonts/raw/main/ofl/inter/Inter%5Bopsz%2Cwght%5D.ttf';
const ANTON_PATH = join(FONTS_DIR, 'Anton-Regular.ttf');
const INTER_PATH = join(FONTS_DIR, 'Inter.ttf');
const EMOJI_JSON = join(FONTS_DIR, 'emoji-apple-image.json');

const FONT_ANTON = 'Anton';
const FONT_INTER = 'Inter';

const emojiCache = new Map();
const segmentador = new Intl.Segmenter('es', { granularity: 'grapheme' });
const RE_EMOJI = /\p{Extended_Pictographic}|\uFE0F|\u200D/u;

let fuentesListas = false;
let mapaEmoji = null;

async function descargar(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Ai-Miku)' } });
  if (!res.ok) throw new Error(`No se pudo descargar ${url} (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}

async function prepararFuentes() {
  if (fuentesListas) return;
  try {
    if (!existsSync(FONTS_DIR)) mkdirSync(FONTS_DIR, { recursive: true });
    if (!existsSync(ANTON_PATH)) {
      try { await fsEscribir(ANTON_PATH, await descargar(ANTON_URL)); } catch { /* seguimos con la fuente por defecto */ }
    }
    if (!existsSync(INTER_PATH)) {
      try { await fsEscribir(INTER_PATH, await descargar(INTER_URL)); } catch { /* seguimos con la fuente por defecto */ }
    }
    if (existsSync(ANTON_PATH) && !GlobalFonts.has(FONT_ANTON)) GlobalFonts.registerFromPath(ANTON_PATH, FONT_ANTON);
    if (existsSync(INTER_PATH) && !GlobalFonts.has(FONT_INTER)) GlobalFonts.registerFromPath(INTER_PATH, FONT_INTER);
  } catch {
    /* si algo falla, el lienzo usa la fuente del sistema */
  }
  fuentesListas = true;
}

async function fsEscribir(ruta, datos) {
  const { writeFile } = await import('node:fs/promises');
  await writeFile(ruta, datos);
}

function cargarMapaEmoji() {
  if (mapaEmoji) return mapaEmoji;
  try {
    mapaEmoji = existsSync(EMOJI_JSON) ? JSON.parse(readFileSync(EMOJI_JSON, 'utf-8')) : {};
  } catch {
    mapaEmoji = {};
  }
  return mapaEmoji;
}

function base64Emoji(segmento, mapa) {
  if (segmento in mapa) return mapa[segmento];
  const codigos = Array.from(segmento).map((c) => c.codePointAt(0).toString(16));
  const clave = codigos.join('-');
  if (mapa[clave]) return mapa[clave];
  const sinFe0f = codigos.filter((cp) => cp !== 'fe0f').join('-');
  return mapa[sinFe0f] || null;
}

async function imagenEmoji(segmento, mapa) {
  const clave = segmento.replace(/\uFE0F/g, '');
  if (emojiCache.has(clave)) return emojiCache.get(clave);
  const b64 = base64Emoji(segmento, mapa);
  if (!b64) return null;
  try {
    const crudo = b64.includes(',') ? b64.split(',')[1] : b64;
    const img = await loadImage(Buffer.from(crudo, 'base64'));
    emojiCache.set(clave, img);
    return img;
  } catch {
    return null;
  }
}

async function dibujarTexto(ctx, texto, x, y, tamEmoji, mapa, desfaseY = 0, familia = FONT_INTER) {
  let cursor = x;
  for (const { segment } of segmentador.segment(texto)) {
    const img = await imagenEmoji(segment, mapa);
    if (img) {
      ctx.drawImage(img, cursor + 1, y + desfaseY, tamEmoji, tamEmoji);
      cursor += tamEmoji + 4;
      continue;
    }
    if (RE_EMOJI.test(segment)) continue; // sin mapa de emojis: se omite para evitar cuadraditos
    ctx.fillText(segment, cursor, y);
    cursor += ctx.measureText(segment).width;
  }
  ctx.font = ctx.font || `${tamEmoji}px "${familia}"`;
  return cursor;
}

const conTiempo = (promesa, ms, msg = 'Tiempo de espera agotado') =>
  Promise.race([promesa, new Promise((_, rechazar) => setTimeout(() => rechazar(new Error(msg)), ms))]);

function rectRedondeado(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function dibujarCubriendo(ctx, img, x, y, w, h) {
  const ratioImg = img.width / img.height;
  const ratioCaja = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (ratioImg > ratioCaja) {
    sw = img.height * ratioCaja;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / ratioCaja;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function partirTexto(ctx, texto, anchoMax) {
  const lineas = [];
  for (const parrafo of String(texto).split(/\r?\n/)) {
    const palabras = parrafo.trim().split(/\s+/).filter(Boolean);
    if (!palabras.length) {
      lineas.push('');
      continue;
    }
    let actual = '';
    for (const palabra of palabras) {
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (ctx.measureText(prueba).width > anchoMax && actual) {
        lineas.push(actual);
        actual = palabra;
      } else {
        actual = prueba;
      }
    }
    if (actual) lineas.push(actual);
  }
  return lineas;
}

function fondoCollage(ctx, W, H) {
  ctx.fillStyle = '#c9ccd6';
  ctx.fillRect(0, 0, W, H);

  const columnas = 3;
  const filas = 5;
  const celdaW = W / columnas;
  const celdaH = H / filas;
  const etiquetas = [
    'mi vida', 'recuerdos', 'consejos',
    'de viaje', '', 'mi vida',
    'tarde libre', 'buena onda', '',
    'de viaje', 'recuerdos', '',
    'tarde libre', '', 'buena onda'
  ];

  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.filter = 'blur(3px) saturate(0.8)';

  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      const x = c * celdaW;
      const y = f * celdaH;
      const i = f * columnas + c;

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, celdaW, celdaH);
      ctx.clip();

      const cielo = ctx.createLinearGradient(x, y, x, y + celdaH);
      cielo.addColorStop(0, '#5aa9ec');
      cielo.addColorStop(0.6, '#cfe7fb');
      cielo.addColorStop(1, '#e8f1fa');
      ctx.fillStyle = cielo;
      ctx.fillRect(x, y, celdaW, celdaH);

      const cerroY = y + celdaH * 0.92;
      const cerro = ctx.createRadialGradient(x + celdaW / 2, cerroY, 10, x + celdaW / 2, cerroY, celdaW * 0.72);
      cerro.addColorStop(0, '#3f9a2c');
      cerro.addColorStop(0.7, '#7ac143');
      cerro.addColorStop(1, 'rgba(122, 193, 67, 0)');
      ctx.fillStyle = cerro;
      ctx.fillRect(x - celdaW * 0.2, y + celdaH * 0.55, celdaW * 1.4, celdaH * 0.5);

      const etiqueta = etiquetas[i];
      if (etiqueta) {
        ctx.fillStyle = '#222222';
        ctx.font = `600 40px "${FONT_INTER}", sans-serif`;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        let ty = y + 24;
        for (const linea of partirTexto(ctx, etiqueta, celdaW - 40)) {
          ctx.fillText(linea, x + 20, ty);
          ty += 46;
        }
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

function iconoMenu(ctx, tipo, cx, cy, tam) {
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const r = tam / 2;
  if (tipo === 'corazon') {
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.78);
    ctx.bezierCurveTo(cx - r * 1.25, cy - r * 0.05, cx - r * 0.65, cy - r * 0.98, cx, cy - r * 0.35);
    ctx.bezierCurveTo(cx + r * 0.65, cy - r * 0.98, cx + r * 1.25, cy - r * 0.05, cx, cy + r * 0.78);
    ctx.stroke();
  } else if (tipo === 'comentario') {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, Math.PI * 0.78, Math.PI * 2.55);
    ctx.lineTo(cx - r * 0.78, cy + r * 0.78);
    ctx.closePath();
    ctx.stroke();
  } else if (tipo === 'repost') {
    const w = r * 0.72;
    const h = r * 0.55;
    ctx.beginPath();
    ctx.moveTo(cx - w, cy - h * 0.2);
    ctx.lineTo(cx - w, cy - h);
    ctx.lineTo(cx + w * 0.75, cy - h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + w * 0.4, cy - h - 6);
    ctx.lineTo(cx + w * 0.8, cy - h);
    ctx.lineTo(cx + w * 0.4, cy - h + 6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + w, cy + h * 0.2);
    ctx.lineTo(cx + w, cy + h);
    ctx.lineTo(cx - w * 0.75, cy + h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.4, cy + h - 6);
    ctx.lineTo(cx - w * 0.8, cy + h);
    ctx.lineTo(cx - w * 0.4, cy + h + 6);
    ctx.stroke();
  } else if (tipo === 'compartir') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.8, cy - r * 0.2);
    ctx.lineTo(cx + r * 0.8, cy - r * 0.75);
    ctx.lineTo(cx + r * 0.18, cy + r * 0.82);
    ctx.lineTo(cx - r * 0.08, cy + r * 0.1);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.08, cy + r * 0.1);
    ctx.lineTo(cx + r * 0.8, cy - r * 0.75);
    ctx.stroke();
  }
  ctx.restore();
}

async function generarTarjeta({ imgBuffer, avatarBuffer, nombre, descripcion, frase, fondo }) {
  await prepararFuentes();
  const mapa = cargarMapaEmoji();

  const principal = await loadImage(imgBuffer);
  const avatarBase = avatarBuffer ? await loadImage(avatarBuffer).catch(() => principal) : principal;

  let fondoImg = null;
  let fondoColor = null;
  const valorFondo = String(fondo || '').trim();
  if (/^https?:\/\//i.test(valorFondo)) {
    try {
      const res = await fetch(valorFondo, { headers: { 'User-Agent': 'Mozilla/5.0 (Ai-Miku)' } });
      if (res.ok) fondoImg = await loadImage(Buffer.from(await res.arrayBuffer()));
    } catch { /* si falla, se usa el collage */ }
  } else if (/^difuminado|blur$/i.test(valorFondo)) {
    fondoImg = principal;
  } else if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(valorFondo)) {
    fondoColor = valorFondo;
  }

  const W = 1080;
  const H = 1920;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  // 1. Fondo
  if (fondoImg) {
    ctx.save();
    ctx.filter = 'blur(12px) brightness(0.75)';
    dibujarCubriendo(ctx, fondoImg, -30, -30, W + 60, H + 60);
    ctx.restore();
  } else if (fondoColor) {
    ctx.fillStyle = fondoColor;
    ctx.fillRect(0, 0, W, H);
  } else {
    fondoCollage(ctx, W, H);
  }

  // 2. Tarjeta de la publicación
  const cardX = 34;
  const cardY = 115;
  const cardW = W - 68;
  const headerH = 140;
  const imgAlturaNatural = Math.round(cardW * (principal.height / principal.width));
  const imgH = Math.max(600, Math.min(1040, imgAlturaNatural));
  const cardH = headerH + imgH;
  const radio = 58;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 20;
  rectRedondeado(ctx, cardX, cardY, cardW, cardH, radio);
  ctx.fillStyle = '#23272e';
  ctx.fill();
  ctx.restore();

  ctx.save();
  rectRedondeado(ctx, cardX, cardY, cardW, cardH, radio);
  ctx.clip();

  ctx.fillStyle = '#23272e';
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Avatar
  const avR = 46;
  const avX = cardX + 36 + avR;
  const avY = cardY + headerH / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(avX, avY, avR, 0, Math.PI * 2);
  ctx.clip();
  dibujarCubriendo(ctx, avatarBase, avX - avR, avY - avR, avR * 2, avR * 2);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(avX, avY, avR, 0, Math.PI * 2);
  ctx.strokeStyle = '#555555';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Nombre y descripción
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold 36px "${FONT_INTER}", sans-serif`;
  if (descripcion) {
    await dibujarTexto(ctx, nombre, avX + avR + 24, avY - 18, 34, mapa, -17);
    ctx.fillStyle = '#c8cbd2';
    ctx.font = `29px "${FONT_INTER}", sans-serif`;
    await dibujarTexto(ctx, descripcion, avX + avR + 24, avY + 22, 28, mapa, -14);
  } else {
    await dibujarTexto(ctx, nombre, avX + avR + 24, avY, 34, mapa, -17);
  }

  // Imagen principal
  const imgY = cardY + headerH;
  dibujarCubriendo(ctx, principal, cardX, imgY, cardW, imgH);

  // Frase encima de la imagen
  if (frase) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const anchoMax = cardW * 0.48;
    const altoMax = imgH - 80;
    let tam = 64;
    let lineas = [];
    let altoLinea = 74;

    while (tam >= 24) {
      ctx.font = `${tam}px "${FONT_ANTON}", Impact, sans-serif`;
      altoLinea = Math.round(tam * 1.18);
      lineas = partirTexto(ctx, frase, anchoMax);
      if (lineas.length * altoLinea <= altoMax) break;
      tam -= 4;
    }

    const altoTotal = lineas.length * altoLinea;
    let yActual = imgY + Math.max(48, (imgH - altoTotal) * 0.45);
    const xInicio = cardX + 48;

    ctx.fillStyle = '#111111';
    ctx.font = `${tam}px "${FONT_ANTON}", Impact, sans-serif`;
    for (const linea of lineas) {
      await dibujarTexto(ctx, linea, xInicio, yActual, Math.round(tam * 0.88), mapa, Math.round(tam * 0.08));
      ctx.font = `${tam}px "${FONT_ANTON}", Impact, sans-serif`;
      yActual += altoLinea;
    }
    ctx.restore();
  }

  ctx.restore();

  // 3. Menú de acciones con vidrio esmerilado
  const menuW = 620;
  const menuH = 420;
  const menuX = cardX + cardW - menuW - 24;
  const menuY = cardY + cardH + 40;
  const menuR = 50;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 12;
  rectRedondeado(ctx, menuX, menuY, menuW, menuH, menuR);
  ctx.fillStyle = 'rgba(120, 120, 125, 0.55)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  rectRedondeado(ctx, menuX, menuY, menuW, menuH, menuR);
  ctx.clip();

  ctx.filter = 'blur(30px)';
  if (fondoImg) {
    dibujarCubriendo(ctx, fondoImg, -30, -30, W + 60, H + 60);
  } else if (fondoColor) {
    ctx.fillStyle = fondoColor;
    ctx.fillRect(0, 0, W, H);
  } else {
    fondoCollage(ctx, W, H);
  }
  ctx.filter = 'none';

  ctx.fillStyle = 'rgba(120, 120, 125, 0.55)';
  ctx.fillRect(menuX, menuY, menuW, menuH);
  ctx.restore();

  const opciones = [
    { icono: 'corazon', texto: 'Me gusta' },
    { icono: 'comentario', texto: 'Comentar' },
    { icono: 'repost', texto: 'Publicar otra vez' },
    { icono: 'compartir', texto: 'Compartir' }
  ];

  const padY = 24;
  const altoFila = (menuH - padY * 2) / opciones.length;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `500 42px "${FONT_INTER}", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  opciones.forEach((opcion, i) => {
    const cy = menuY + padY + altoFila * i + altoFila / 2;
    iconoMenu(ctx, opcion.icono, menuX + 82, cy, 48);
    ctx.fillText(opcion.texto, menuX + 158, cy + 2);

    if (i < opciones.length - 1) {
      const lineaY = menuY + padY + altoFila * (i + 1);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(menuX + 28, lineaY);
      ctx.lineTo(menuX + menuW - 28, lineaY);
      ctx.stroke();
      ctx.restore();
    }
  });

  return canvas.toBuffer('image/jpeg', 92);
}

async function reaccion(m, emoji) {
  try {
    if (typeof m.react === 'function') await m.react(emoji);
  } catch { /* sin reacción si falla */ }
}

async function handler(m, { sock }) {
  const cliente = sock || m.conn || m.client;
  const q = m.quoted ? m.quoted : m;
  // Detección robusta de imagen (directa o citada): quoted no trae .mimetype en el serializado.
  const mime = q.mimetype
    || q.message?.imageMessage?.mimetype
    || m.message?.imageMessage?.mimetype
    || (q.isImage || q.type === 'imageMessage' || m.isImage || m.type === 'imageMessage' ? 'image/jpeg' : '')
    || '';
  const prefijo = m.prefix || '.';

  const ayuda =
    `*📸 TARJETA ESTILO INSTAGRAM*\n\n` +
    `Crea una tarjeta con estilo de publicación de Instagram.\n\n` +
    `📌 *Cómo usarlo:*\n` +
    `1️⃣ Envía o responde a una imagen.\n` +
    `2️⃣ Escribe el comando con los datos separados por |\n\n` +
    `\`${prefijo}igpreview nombre | descripción | frase | fondo\`\n\n` +
    `✦ *Campos (separados por |):*\n` +
    `• *nombre* (opcional) ➔ tu nombre o el de la tarjeta\n` +
    `• *descripción* (opcional) ➔ subtítulo bajo el nombre\n` +
    `• *frase* (opcional) ➔ texto grande sobre la foto\n` +
    `• *fondo* (opcional) ➔ difuminado, color hex (#1e293b) o enlace de imagen\n\n` +
    `✦ *Opciones de fondo:*\n` +
    `• Vacío ➔ cuadrícula de fotos por defecto\n` +
    `• \`difuminado\` ➔ desenfoque de la foto principal\n` +
    `• Color hex ➔ \`#1e293b\`\n` +
    `• Enlace ➔ \`https://...\`\n\n` +
    `*Ejemplo:*\n` +
    `\`${prefijo}igpreview Sebas | Creador de Ai Miku | vive y deja vivir | difuminado\`\n\n` +
    `_Si no pones nombre, se usa tu nombre de perfil._\n` +
    `_Escribe \`${prefijo}igpreview ayuda\` para ver este mensaje._`;

  if (!/image/.test(mime)) {
    return m.reply(ayuda);
  }

  const texto = String(m.text || '').trim();

  // Comando de ayuda explícito
  if (/^(ayuda|help|\?)$/i.test(texto)) {
    return m.reply(ayuda);
  }

  const partes = texto.split('|').map((v) => v.trim());

  // Si el usuario pone una URL de imagen en cualquier campo, se toma como fondo
  // (así no importa en qué posición la escriba).
  let fondo = '';
  const partesSinUrl = [];
  for (const p of partes) {
    if (/^https?:\/\//i.test(p)) fondo = p;
    else partesSinUrl.push(p);
  }
  // Rellenar los campos restantes manteniendo el orden
  const [nombreRaw = '', descripcion = '', frase = ''] = partesSinUrl;
  const nombre = nombreRaw || m.pushName || 'Usuario';
  // Si no se indicó fondo por URL ni por otro medio, respetar el 4º campo original
  if (!fondo && partes.length >= 4) fondo = partes[3] || '';

  // Atajo: si el texto completo es solo una URL, usarla como fondo
  if (!fondo && /^https?:\/\//i.test(texto)) fondo = texto;

  await reaccion(m, '🕒');

  try {
    const imgBuffer = await conTiempo(Promise.resolve(q.download()), 15000, 'La descarga de la imagen tardó demasiado');
    if (!imgBuffer) {
      await reaccion(m, '❌');
      return m.reply('❌ No pude descargar la imagen, intenta de nuevo.');
    }

    let avatarBuffer = null;
    try {
      const url = await conTiempo(cliente.profilePictureUrl(m.sender, 'image'), 6000, 'sin foto');
      if (url) {
        const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Ai-Miku)' } });
        if (res.ok) avatarBuffer = Buffer.from(await res.arrayBuffer());
      }
    } catch { /* si no hay foto de perfil, se usa la imagen enviada */ }

    const salida = await generarTarjeta({ imgBuffer, avatarBuffer, nombre, descripcion, frase, fondo });

    await cliente.sendMessage(
      m.chat,
      { image: salida, caption: `✨ *Tarjeta estilo Instagram*\n> ${nombre}` },
      { quoted: m }
    );

    await reaccion(m, '✅');
  } catch (e) {
    console.error('[igpreview]', e?.message || e);
    await reaccion(m, '❌');
    if (/Cannot find (module|package)/i.test(e?.message || '')) {
      return m.reply('❌ Esta función necesita la librería @napi-rs/canvas, que no está instalada en el servidor.');
    }
    return m.reply(`❌ No pude crear la tarjeta: ${e?.message || 'ocurrió un error'}`);
  }
}

export { pluginConfig as config, handler };
