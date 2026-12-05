/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import { execFile, spawn } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import path from 'path'

const execFileAsync = promisify(execFile)

const pluginConfig = {
  name: 'update',
  alias: ['actualizar', 'gitpull', 'pull', 'actualizarbot'],
  category: 'owner',
  description: 'Descarga la última versión del bot desde GitHub',
  usage: '.update',
  example: '.update',
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 30,
  energi: 0,
  isEnabled: true
}

const REPO_URL = 'https://github.com/sebas-mod/Ai-miku.git'
const TOKEN_KEY = 'githubPushToken'

// Archivos que no cuentan como conflicto: sesión, base de datos, cachés y registros.
const RUIDO = [
  '.npm/',
  '.cache/',
  '.git/',
  'node_modules/',
  'session/',
  'sessions/',
  'storage/',
  'database/',
  'temp/',
  'tmp/',
  '.log',
  '.env'
]

function loadDotEnv(cwd = process.cwd()) {
  try {
    const envPath = path.join(cwd, '.env')
    if (!fs.existsSync(envPath)) return
    for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line || line.startsWith('#')) continue
      const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
      if (!match || process.env[match[1]]) continue
      let val = match[2].trim()
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1)
      process.env[match[1]] = val
    }
  } catch {}
}

function getDbToken(db) {
  try {
    const v = typeof db?.setting === 'function' ? db.setting(TOKEN_KEY) : db?.data?.settings?.[TOKEN_KEY]
    return typeof v === 'string' ? v.trim() : ''
  } catch { return '' }
}

function setDbToken(db, token) {
  try {
    if (typeof db?.setting === 'function') db.setting(TOKEN_KEY, token)
    else if (db?.data?.settings) db.data.settings[TOKEN_KEY] = token
  } catch {}
}

function getToken(db, cwd = process.cwd()) {
  loadDotEnv(cwd)
  const envToken = (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GIT_TOKEN || process.env.GITHUB_PAT || '').trim()
  if (envToken) return { token: envToken, source: 'env/.env' }
  const dbToken = getDbToken(db)
  if (dbToken) return { token: dbToken, source: 'db' }
  return { token: '', source: '' }
}

function redact(text, token) {
  let s = String(text || '')
  for (const t of [token, process.env.GITHUB_TOKEN, process.env.GH_TOKEN, process.env.GIT_TOKEN, process.env.GITHUB_PAT].filter(Boolean)) {
    s = s.split(t).join('***TOKEN***')
  }
  return s
    .replace(/x-access-token:[^@\s]+@/gi, 'x-access-token:***TOKEN***@')
    .replace(/ghp_[A-Za-z0-9]+/g, '***TOKEN***')
}

async function runGit(args, cwd = process.cwd(), timeoutMs = 120000) {
  try {
    const { stdout, stderr } = await execFileAsync('git', args, {
      cwd,
      timeout: timeoutMs,
      maxBuffer: 1024 * 1024 * 10,
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: '0',
        GIT_ASKPASS: '',
        SSH_ASKPASS: '',
        GCM_INTERACTIVE: 'Never'
      }
    })
    // Se corta solo el final: `git status --porcelain` empieza con espacios y hay que conservarlos.
    return { stdout: (stdout || '').replace(/\s+$/, ''), stderr: (stderr || '').trim() }
  } catch (e) {
    if (e.killed || /timed out/i.test(String(e.message || ''))) {
      e.message = `Timeout tras ${Math.round(timeoutMs / 1000)}s: git ${args.join(' ')}`
    }
    throw e
  }
}

async function ensureOrigin(cwd = process.cwd()) {
  try { await runGit(['remote', 'set-url', 'origin', REPO_URL], cwd, 15000) }
  catch { try { await runGit(['remote', 'add', 'origin', REPO_URL], cwd, 15000) } catch {} }
}

function authUrlFor(token) {
  return token ? REPO_URL.replace(/^https:\/\//i, `https://x-access-token:${token}@`) : REPO_URL
}

async function currentBranch(cwd = process.cwd()) {
  const { stdout } = await runGit(['rev-parse', '--abbrev-ref', 'HEAD'], cwd, 15000).catch(() => ({ stdout: 'main' }))
  return (stdout || 'main').trim() || 'main'
}

async function shortHead(cwd = process.cwd()) {
  const { stdout } = await runGit(['rev-parse', '--short', 'HEAD'], cwd, 15000).catch(() => ({ stdout: '' }))
  return (stdout || '').trim()
}

// Descarga los cambios. Con token se usa la URL autenticada solo en el fetch (no queda guardada).
async function doPull(db, extraArgs = []) {
  const cwd = process.cwd()
  const { token } = getToken(db, cwd)
  const branch = await currentBranch(cwd)
  const extra = extraArgs.filter((a) => a && !a.startsWith('-'))

  const before = await shortHead(cwd)
  try {
    await ensureOrigin(cwd)
    if (token) {
      await runGit(['-c', 'credential.helper=', 'fetch', '--prune', authUrlFor(token), branch], cwd, 120000)
      await runGit(['merge', '--ff-only', 'FETCH_HEAD'], cwd, 60000)
    } else {
      await runGit(['pull', '--ff-only', 'origin', ...(extra.length ? extra : [branch])], cwd, 120000)
    }
  } catch (e) {
    return {
      ok: false,
      error: redact(String(e.stderr || e.stdout || e.message || ''), token).trim()
    }
  }

  const after = await shortHead(cwd)
  if (before && after && before === after) {
    return { ok: true, updated: false, head: after }
  }

  const { stdout: commits } = await runGit(['rev-list', '--count', `${before || 'HEAD'}..HEAD`], cwd, 20000).catch(() => ({ stdout: '?' }))
  const { stdout: log } = await runGit(['log', '--oneline', '--no-decorate', `${before || 'HEAD'}..HEAD`], cwd, 20000).catch(() => ({ stdout: '' }))

  return {
    ok: true,
    updated: true,
    from: before,
    head: after,
    commits: (commits || '').trim(),
    list: (log || '').split('\n').filter(Boolean).slice(0, 8)
  }
}

// Lista de archivos con cambios locales que estorban al actualizar.
async function archivosEnConflicto(cwd = process.cwd()) {
  const { stdout } = await runGit(['status', '--porcelain'], cwd, 20000).catch(() => ({ stdout: '' }))
  return stdout
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const archivo = line.slice(3).trim()
      if (RUIDO.some((r) => archivo.includes(r))) return null
      return `→ ${archivo}`
    })
    .filter(Boolean)
}

function restartBot(delayMs = 3000) {
  if (String(process.env.UPDATE_SKIP_RESTART || '') === '1') return
  setTimeout(() => {
    const cwd = process.cwd()
    const isWindows = process.platform === 'win32'
    const command = isWindows ? 'cmd.exe' : 'node'
    const args = isWindows ? ['/c', 'start', '/b', 'node', 'index.js'] : ['index.js']
    try {
      const child = spawn(command, args, {
        cwd,
        detached: true,
        stdio: 'ignore',
        shell: isWindows,
        env: { ...process.env, RESTARTED: 'true', RESTART_TIME: Date.now().toString() }
      })
      child.unref()
      setTimeout(() => process.exit(0), 800)
    } catch {}
  }, delayMs)
}

function textoPlano(t) {
  return String(t || '').replace(/\s+$/, '')
}

async function handler(m, { db } = {}) {
  const args = Array.isArray(m.args) ? [...m.args] : String(m.text || '').trim().split(/\s+/).filter(Boolean)
  const sub = (args[0] || '').toLowerCase()

  // .update token <PAT> | .update token del
  if (sub === 'token' || sub === 'settoken') {
    const action = String(args[1] || '').trim()
    if (!action) {
      const { source } = getToken(db)
      return m.reply(
        `🔑 *TOKEN DE GITHUB*\n\nEstado: *${source ? `configurado (${source})` : 'no configurado'}*\n\n` +
        `• *${m.prefix}update token <PAT>*\n• *${m.prefix}update token del*\n\n` +
        `> Solo hace falta si el repositorio es privado.`
      )
    }
    if (/^(del|delete|clear|remove|borrar)$/i.test(action)) {
      setDbToken(db, '')
      return m.reply('✅ Token eliminado.')
    }
    const token = args.slice(1).join('').trim()
    if (token.length < 10) return m.reply('❌ Token inválido.')
    setDbToken(db, token)
    return m.reply('✅ Token guardado. Borrá tu mensaje por seguridad.')
  }

  await m.react('⏳').catch(() => {})

  const res = await doPull(db, args)

  if (!res.ok) {
    await m.react('⚠️').catch(() => {})
    const conflictos = await archivosEnConflicto()
    const detalle = textoPlano(res.error).split('\n').find((l) => l.trim()) || 'No se pudo consultar GitHub.'

    if (conflictos.length > 0) {
      return m.reply(
        `⚠️ *NO SE PUDO ACTUALIZAR*\n\n` +
        `Se encontraron cambios locales en los archivos del bot que chocan con la nueva versión del repositorio. ` +
        `Para actualizar, reinstalá el bot o hacé los cambios a mano.\n\n` +
        `*ARCHIVOS EN CONFLICTO:*\n\n${conflictos.slice(0, 20).join('\n')}` +
        (conflictos.length > 20 ? `\n… y ${conflictos.length - 20} más` : '')
      )
    }

    return m.reply(
      `❌ *UPDATE FALLÓ*\n\n` +
      `\`\`\`\n${detalle.slice(0, 500)}\n\`\`\`\n\n` +
      `> Revisá la conexión del host o usá *.update token <PAT>* si el repositorio es privado.`
    )
  }

  if (!res.updated) {
    await m.react('✅').catch(() => {})
    return m.reply(
      `✅ *YA ESTÁ ACTUALIZADO* a la versión reciente.\n\n` +
      `┃ Versión actual: *${res.head || '?'}*`
    )
  }

  await m.react('✅').catch(() => {})
  await m.reply(
    `⏳ *ACTUALIZANDO EL BOT*\n\n` +
    `┃ Versión anterior: *${res.from || '?'}*\n` +
    `┃ Versión nueva: *${res.head || '?'}*\n` +
    `┃ Cambios nuevos: *${res.commits || '?'}*\n\n` +
    (res.list.length ? `*Novedades:*\n\`\`\`\n${res.list.join('\n')}\n\`\`\`\n\n` : '') +
    `🔄 Reiniciando para aplicar los cambios...`
  )
  restartBot()
}

export { pluginConfig as config, handler }
