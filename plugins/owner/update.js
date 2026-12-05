import { execFile, spawn } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import path from 'path'
import config from '../../config.js'

const execFileAsync = promisify(execFile)

const pluginConfig = {
  name: 'update',
  alias: ['actualizar', 'gitpush', 'pushupdate', 'actualizarbot', 'gitcommit', 'commit', 'pushrepo'],
  category: 'owner',
  description: 'Descarga la última versión del repo, y además hace commit y push de los cambios',
  usage: '.update [mensaje]',
  example: '.update fix: traducir comandos',
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 30,
  energi: 0,
  isEnabled: true
}

const GITHUB_USER = 'sebas-mod'
const GITHUB_EMAIL = 'luisrojas30921@gmail.com'
const REPO_URL = 'https://github.com/sebas-mod/Ai-miku.git'
const TOKEN_KEY = 'githubPushToken'

function loadDotEnv(cwd = process.cwd()) {
  try {
    const envPath = path.join(cwd, '.env')
    if (!fs.existsSync(envPath)) return
    for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line || line.startsWith('#')) continue
      const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
      if (!m || process.env[m[1]]) continue
      let val = m[2].trim()
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1)
      process.env[m[1]] = val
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

function redact(text, token) {
  let s = String(text || '')
  for (const t of [token, process.env.GITHUB_TOKEN, process.env.GH_TOKEN, process.env.GIT_TOKEN, process.env.GITHUB_PAT].filter(Boolean)) {
    s = s.split(t).join('***TOKEN***')
  }
  return s.replace(/x-access-token:[^@\s]+@/gi, 'x-access-token:***TOKEN***@').replace(/ghp_[A-Za-z0-9]+/g, '***TOKEN***')
}

async function runGit(args, cwd = process.cwd(), env = {}, timeoutMs = 90000) {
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
        GCM_INTERACTIVE: 'Never',
        ...env
      }
    })
    return { stdout: (stdout || '').trim(), stderr: (stderr || '').trim() }
  } catch (e) {
    if (e.killed || /timed out/i.test(String(e.message || ''))) {
      e.message = `Timeout tras ${Math.round(timeoutMs / 1000)}s: git ${args.join(' ')}`
    }
    throw e
  }
}

function getToken(db, cwd = process.cwd()) {
  loadDotEnv(cwd)
  const envToken = (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GIT_TOKEN || process.env.GITHUB_PAT || '').trim()
  if (envToken) return { token: envToken, source: 'env/.env' }
  const dbToken = getDbToken(db)
  if (dbToken) return { token: dbToken, source: 'db' }
  return { token: '', source: '' }
}

async function ensureOrigin(cwd = process.cwd()) {
  try { await runGit(['remote', 'set-url', 'origin', REPO_URL], cwd, {}, 15000) }
  catch { try { await runGit(['remote', 'add', 'origin', REPO_URL], cwd, {}, 15000) } catch {} }
}

function authUrlFor(token) {
  return token ? REPO_URL.replace(/^https:\/\//i, `https://x-access-token:${token}@`) : REPO_URL
}

async function doPull(currentBranch, db) {
  const { token } = getToken(db, process.cwd())
  try {
    await ensureOrigin(process.cwd())
    await runGit(
      ['-c', 'credential.helper=', 'fetch', '--prune', authUrlFor(token), currentBranch],
      process.cwd(),
      { GIT_TERMINAL_PROMPT: '0' },
      120000
    )

    const { stdout: localHead } = await runGit(['rev-parse', 'HEAD'], process.cwd(), {}, 15000)
    const { stdout: remoteHead } = await runGit(['rev-parse', 'FETCH_HEAD'], process.cwd(), {}, 15000)

    const { stdout: shortBefore } = await runGit(['rev-parse', '--short', 'HEAD'], process.cwd(), {}, 15000).catch(() => ({ stdout: '' }))
    if (localHead.trim() === remoteHead.trim()) {
      return { updated: false, head: shortBefore.trim() }
    }

    const { stdout: commits } = await runGit(['rev-list', '--count', 'HEAD..FETCH_HEAD'], process.cwd(), {}, 20000).catch(() => ({ stdout: '?' }))
    const { stdout: log } = await runGit(['log', '--oneline', '--no-decorate', 'HEAD..FETCH_HEAD'], process.cwd(), {}, 20000).catch(() => ({ stdout: '' }))

    // Solo se sobrescribe si la versión local es anterior a la de GitHub (sin commits propios sueltos)
    let puedeAvanzar = true
    try {
      await runGit(['merge-base', '--is-ancestor', 'HEAD', 'FETCH_HEAD'], process.cwd(), {}, 20000)
    } catch {
      puedeAvanzar = false
    }
    if (!puedeAvanzar) {
      return {
        blocked: true,
        message: 'Esta copia tiene commits propios que todavía no están en GitHub, así que no se sobrescribió nada. Se conservó todo.'
      }
    }

    await runGit(['reset', '--hard', 'FETCH_HEAD'], process.cwd(), {}, 60000)

    const { stdout: shortAfter } = await runGit(['rev-parse', '--short', 'HEAD'], process.cwd(), {}, 15000).catch(() => ({ stdout: '' }))
    return {
      updated: true,
      from: shortBefore.trim(),
      head: shortAfter.trim(),
      commits: commits.trim(),
      list: log.trim().split('\n').filter(Boolean).slice(0, 8)
    }
  } catch (e) {
    const msg = redact(String(e.stderr || e.stdout || e.message || ''), token)
    return { error: msg.split('\n').find((l) => l.trim()) || 'No se pudo consultar GitHub.' }
  }
}

function scheduleRestart(delayMs = 3000) {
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
    } catch {
      // si no se puede reiniciar solo, el dueño puede usar .restart
    }
  }, delayMs)
}

async function handler(m, { db } = {}) {
  try {
    const args = Array.isArray(m.args) ? [...m.args] : String(m.text || '').trim().split(/\s+/).filter(Boolean)
    const sub = (args[0] || '').toLowerCase()

    if (sub === 'token' || sub === 'settoken') {
      const action = String(args[1] || '').trim()
      if (!action) {
        const { source } = getToken(db)
        return m.reply(`🔑 *TOKEN GITHUB*\n\nEstado: *${source ? `configurado (${source})` : 'no configurado'}*\n\nUso:\n• *${m.prefix}update token <PAT>*\n• *${m.prefix}update token del*\n\n> Opcional: si el host ya tiene SSH/credenciales git, no hace falta.`)
      }
      if (/^(del|delete|clear|remove|borrar)$/i.test(action)) {
        setDbToken(db, '')
        return m.reply('✅ Token eliminado de la base de datos.')
      }
      const token = args.slice(1).join('').trim()
      if (token.length < 10) return m.reply('❌ Token inválido.')
      setDbToken(db, token)
      return m.reply('✅ Token guardado. Borra tu mensaje por seguridad.')
    }

    const doPush = sub === 'push' ? true : true // .update siempre hace push por defecto
    const messageParts = sub === 'push' ? args.slice(1) : args
    const commitMessage = messageParts.join(' ').trim() || 'update: cambios del bot'

    await m.react('⏳').catch(() => {})
    const before = Date.now()

    const { stdout: statusOut } = await runGit(['status', '--porcelain'], process.cwd(), {}, 30000)
    const changes = statusOut.split('\n').filter(l => l.trim())

    const { stdout: branch } = await runGit(['rev-parse', '--abbrev-ref', 'HEAD'], process.cwd(), {}, 15000).catch(() => ({ stdout: 'main' }))
    const currentBranch = (branch || 'main').trim() || 'main'

    if (changes.length === 0) {
      const pull = await doPull(currentBranch, db)

      if (pull.blocked) {
        await m.react('⚠️').catch(() => {})
        return m.reply(`📦 *UPDATE*\n\n${pull.message}\n\n> No hay cambios locales para subir, así que no se puede avanzar sin perder esos commits.`)
      }

      if (pull.error) {
        await m.react('⚠️').catch(() => {})
        return m.reply(
          `📦 *UPDATE*\n\n` +
          `No hay cambios locales para subir.\n` +
          `Tampoco pude revisar GitHub:\n\`\`\`\n${pull.error.slice(0, 500)}\n\`\`\`\n\n` +
          `> Revisa la conexión del host o usa *.update token <PAT>* si el repo es privado.`
        )
      }

      if (!pull.updated) {
        await m.react('✅').catch(() => {})
        return m.reply(
          `📦 *UPDATE*\n\n` +
          `No hay cambios locales y ya tenés la última versión.\n` +
          `┃ Versión actual: *${pull.head || currentBranch}*\n\n` +
          `> Si el bot sigue mostrando comandos viejos, es porque el host no reinició: usá *.restart*.`
        )
      }

      await m.react('✅').catch(() => {})
      await m.reply(
        `📦 *UPDATE DESCARGADO*\n\n` +
        `┃ Versión anterior: *${pull.from || '?'}*\n` +
        `┃ Versión nueva: *${pull.head || '?'}*\n` +
        `┃ Commits nuevos: *${pull.commits || '?'}*\n\n` +
        (pull.list.length ? `*Novedades:*\n\`\`\`\n${pull.list.join('\n')}\n\`\`\`\n\n` : '') +
        `🔄 Reiniciando el bot para aplicar los cambios...`
      )
      scheduleRestart()
      return
    }

    await runGit(['add', '-A'], process.cwd(), {}, 30000)
    await ensureOrigin(process.cwd())

    const identityEnv = {
      GIT_AUTHOR_NAME: GITHUB_USER,
      GIT_AUTHOR_EMAIL: GITHUB_EMAIL,
      GIT_COMMITTER_NAME: GITHUB_USER,
      GIT_COMMITTER_EMAIL: GITHUB_EMAIL
    }
    const authorArgs = ['-c', `user.name=${GITHUB_USER}`, '-c', `user.email=${GITHUB_EMAIL}`]
    const commitMsg = `${commitMessage}\n\nActualizado: ${new Date().toISOString()}`
    await runGit([...authorArgs, 'commit', '-m', commitMsg, '--no-gpg-sign'], process.cwd(), identityEnv, 60000)

    let pushInfo = ''
    if (doPush) pushInfo = await doPushRepo(currentBranch, db)

    const pull = await doPull(currentBranch, db)
    const pullInfo = pull.blocked
      ? `⬇️ GitHub: *⚠️ ${pull.message.slice(0, 160)}*`
      : pull.error
      ? `⬇️ GitHub: *❌ ${pull.error.slice(0, 160)}*`
      : pull.updated
        ? `⬇️ GitHub: *✅ ${pull.commits} commit(s) nuevo(s) → ${pull.head}*`
        : `⬇️ GitHub: *✅ sin novedades*`

    const elapsed = ((Date.now() - before) / 1000).toFixed(1)
    const fileList = changes.slice(0, 15).map(c => {
      const p = c.replace(/^\S+\s+/, '').trim()
      return p.length > 45 ? p.slice(0, 42) + '...' : p
    }).join('\n')
    const okPush = /Push: \*✅/.test(pushInfo)

    await m.react(okPush ? '✅' : '⚠️').catch(() => {})
    await m.reply(
      `📦 *UPDATE ${okPush ? 'EXITOSO' : 'PARCIAL'}*\n\n` +
      `┃ 🧑 Autor: *${GITHUB_USER}*\n` +
      `┃ 📝 Mensaje: *${commitMessage}*\n` +
      `┃ 📄 Archivos: *${changes.length}*\n` +
      `┃ ${pushInfo}\n` +
      `┃ ${pullInfo}\n` +
      `┃ ⏱️ Tiempo: *${elapsed}s*\n\n` +
      `*Archivos:*\n\`\`\`\n${fileList}\n\`\`\``
    )

    if (pull.updated) scheduleRestart()
  } catch (error) {
    const { token } = getToken(db)
    await m.react('❌').catch(() => {})
    const msg = redact(String(error.stderr || error.stdout || error.message || 'Error desconocido'), token)
    await m.reply(`❌ *UPDATE FALLÓ*\n\n\`\`\`\n${msg.slice(0, 1800)}\n\`\`\``)
  }
}

async function doPushRepo(currentBranch, db) {
  const { token } = getToken(db, process.cwd())
  try {
    await ensureOrigin(process.cwd())
    if (token) {
      const authUrl = REPO_URL.replace(/^https:\/\//i, `https://x-access-token:${token}@`)
      await runGit(['-c', 'credential.helper=', 'push', authUrl, `HEAD:${currentBranch}`], process.cwd(), { GIT_TERMINAL_PROMPT: '0' }, 120000)
    } else {
      await runGit(['push', 'origin', `HEAD:${currentBranch}`], process.cwd(), { GIT_TERMINAL_PROMPT: '0' }, 120000)
    }
    return `📤 Push: *✅ ${currentBranch}*`
  } catch (pushError) {
    const msg = redact(String(pushError.stderr || pushError.stdout || pushError.message || pushError.code || ''), token)
    const firstLine = msg.split('\n').find(l => l.trim()) || 'Error desconocido'
    if (pushError.killed || /timed out|ETIMEDOUT|timeout/i.test(msg)) {
      return `📤 Push: *❌ ${currentBranch}*\n↳ Timeout al hacer push. Revisa red o credenciales del host.`
    }
    if (/Invalid username or token|Authentication failed|Password authentication is not supported|terminal prompts disabled|could not read Username/i.test(msg)) {
      return `📤 Push: *❌ ${currentBranch}*\n↳ Falta auth en este host. Configura SSH/credential helper, o usa *.update token <PAT>* (privado) / GITHUB_TOKEN en .env.`
    }
    if (/GH013|Repository rule violations|secret/i.test(msg)) {
      return `📤 Push: *❌ ${currentBranch}*\n↳ GitHub bloqueó el push por protección de secretos.`
    }
    return `📤 Push: *❌ ${currentBranch}*\n↳ ${firstLine.slice(0, 280)}`
  }
}

export { pluginConfig as config, handler }
