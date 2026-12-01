import { execFile } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import path from 'path'

const execFileAsync = promisify(execFile)

function loadDotEnv(cwd = process.cwd()) {
  try {
    const envPath = path.join(cwd, '.env')
    if (!fs.existsSync(envPath)) return
    const content = fs.readFileSync(envPath, 'utf8')
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line || line.startsWith('#')) continue
      const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
      if (!m) continue
      const key = m[1]
      if (process.env[key]) continue
      let val = m[2].trim()
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1)
      process.env[key] = val
    }
  } catch {}
}

const pluginConfig = {
  name: 'update',
  alias: ['actualizar', 'gitpush', 'pushupdate', 'actualizarbot', 'gitcommit', 'commit', 'pushrepo'],
  category: 'owner',
  description: 'Hace commit de cambios y push al repo.',
  usage: '.update [mensaje] | .update token <pat|del>',
  example: '.update',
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
  const tokens = [token, process.env.GITHUB_TOKEN, process.env.GH_TOKEN, process.env.GIT_TOKEN, process.env.GITHUB_PAT].filter(Boolean)
  for (const t of tokens) s = s.split(t).join('***TOKEN***')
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

async function getIdentity() {
  return { userName: GITHUB_USER, userEmail: GITHUB_EMAIL }
}

function getToken(db, cwd = process.cwd()) {
  loadDotEnv(cwd)
  const envToken = (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GIT_TOKEN || process.env.GITHUB_PAT || '').trim()
  if (envToken) return { token: envToken, source: 'env/.env' }
  const dbToken = getDbToken(db)
  if (dbToken) return { token: dbToken, source: 'db' }
  return { token: '', source: '' }
}

async function handler(m, { db } = {}) {
  const args = Array.isArray(m.args) ? [...m.args] : String(m.text || '').trim().split(/\s+/).filter(Boolean)
  const sub = (args[0] || '').toLowerCase()

  // Gestión de token (para hosts sin terminal)
  if (sub === 'token' || sub === 'settoken') {
    const action = String(args[1] || '').trim()
    if (!action) {
      const { source } = getToken(db, process.cwd())
      return m.reply(
        `🔑 *TOKEN GITHUB*\n\n` +
        `Estado: *${source ? `configurado (${source})` : 'no configurado'}*\n\n` +
        `*Uso (solo owner, mejor en privado):*\n` +
        `• *${m.prefix}update token <PAT>* — guardar token\n` +
        `• *${m.prefix}update token del* — borrar token\n\n` +
        `> El token se usa solo para \`git push\`. GitHub requiere PAT, no contraseña.`
      )
    }
    if (/^(del|delete|clear|remove|borrar)$/i.test(action)) {
      setDbToken(db, '')
      return m.reply('✅ Token de GitHub eliminado de la base de datos.')
    }
    const token = args.slice(1).join('').trim()
    if (token.length < 10) return m.reply('❌ Token inválido. Envía el PAT completo.')
    setDbToken(db, token)
    await m.reply('✅ Token guardado. Borra tu mensaje por seguridad. Usa *.update* para subir cambios.').catch(() => {})
    return
  }

  try {
    const doPush = true
    const messageParts = sub === 'push' ? args.slice(1) : args
    const commitMessage = messageParts.join(' ').trim() || 'update: cambios del bot'

    await m.react('⏳').catch(() => {})
    const before = Date.now()

    const { stdout: statusOut } = await runGit(['status', '--porcelain'], process.cwd(), {}, 30000)
    const changes = statusOut.split('\n').filter(l => l.trim())
    const { stdout: branch } = await runGit(['rev-parse', '--abbrev-ref', 'HEAD'], process.cwd(), {}, 15000).catch(() => ({ stdout: 'main' }))
    const currentBranch = (branch || 'main').trim() || 'main'

    if (changes.length === 0) {
      const pushInfo = doPush ? await doPushRepo(currentBranch, db) : ''
      await m.react('✅').catch(() => {})
      return m.reply(`📦 *UPDATE*\n\nNo hay cambios que confirmar.\n${pushInfo ? `\n${pushInfo}` : ''}`)
    }

    await runGit(['add', '-A'], process.cwd(), {}, 30000)
    const { userName, userEmail } = await getIdentity()
    const authorArgs = ['-c', `user.name=${userName}`, '-c', `user.email=${userEmail}`]
    const envIdentity = { GIT_AUTHOR_NAME: userName, GIT_AUTHOR_EMAIL: userEmail, GIT_COMMITTER_NAME: userName, GIT_COMMITTER_EMAIL: userEmail }
    const commitMsg = `${commitMessage}\n\nActualizado: ${new Date().toISOString()}`
    await runGit([...authorArgs, 'commit', '-m', commitMsg, '--no-gpg-sign'], process.cwd(), envIdentity, 60000)

    const pushInfo = await doPushRepo(currentBranch, db)

    const elapsed = ((Date.now() - before) / 1000).toFixed(1)
    const fileList = changes.slice(0, 15).map(c => {
      const p = c.replace(/^\S+\s+/, '').trim()
      return p.length > 45 ? p.slice(0, 42) + '...' : p
    }).join('\n')
    const ok = /Push: \*✅/.test(pushInfo)
    await m.react(ok ? '✅' : '⚠️').catch(() => {})
    await m.reply(
      `📦 *UPDATE ${ok ? 'EXITOSO' : 'PARCIAL'}*\n\n` +
      `┃ 🧑 Autor: *${userName} <${userEmail}>*\n` +
      `┃ 📝 Mensaje: *${commitMessage}*\n` +
      `┃ 📄 Archivos: *${changes.length}*\n` +
      `┃ ${pushInfo}\n` +
      `┃ ⏱️ Tiempo: *${elapsed}s*\n\n` +
      `*Archivos:*\n\`\`\`\n${fileList}\n\`\`\``
    )
  } catch (error) {
    const { token } = getToken(db, process.cwd())
    await m.react('❌').catch(() => {})
    const msg = redact(String(error.stderr || error.stdout || error.message || 'Error desconocido'), token)
    await m.reply(`❌ *UPDATE FALLÓ*\n\n\`\`\`\n${msg.slice(0, 1800)}\n\`\`\``)
  }
}

async function doPushRepo(currentBranch, db) {
  const { token } = getToken(db, process.cwd())
  const { userName } = await getIdentity()
  try {
    await runGit(['remote', 'set-url', 'origin', REPO_URL], process.cwd(), {}, 15000).catch(() => {})
    if (token) {
      const authUrl = REPO_URL.replace(/^https:\/\//i, `https://x-access-token:${token}@`)
      await runGit(['-c', 'credential.helper=', 'push', authUrl, `HEAD:${currentBranch}`], process.cwd(), {}, 120000)
    } else {
      await runGit(['-c', 'credential.helper=', 'push', 'origin', `HEAD:${currentBranch}`], process.cwd(), {}, 120000)
    }
    return `📤 Push: *✅ ${currentBranch}*`
  } catch (pushError) {
    const msg = redact(String(pushError.stderr || pushError.stdout || pushError.message || pushError.code || ''), token)
    const firstLine = msg.split('\n').find(l => l.trim()) || 'Error desconocido'
    if (pushError.killed || /timed out|ETIMEDOUT|timeout/i.test(msg)) {
      return `📤 Push: *❌ ${currentBranch}*\n↳ Timeout al hacer push. Revisa red o usa *.update token <PAT>*.`
    }
    if (/Invalid username or token|Authentication failed|Password authentication is not supported|terminal prompts disabled|could not read Username/i.test(msg)) {
      return `📤 Push: *❌ ${currentBranch}*\n↳ Falta auth de GitHub. En privado: *.update token <PAT>* (token con permiso repo).`
    }
    if (/GH013|Repository rule violations|secret/i.test(msg)) {
      return `📤 Push: *❌ ${currentBranch}*\n↳ GitHub bloqueó el push por protección de secretos. Quita el token/secreto del commit.`
    }
    return `📤 Push: *❌ ${currentBranch}*\n↳ ${firstLine.slice(0, 280)}`
  }
}

export { pluginConfig as config, handler }
