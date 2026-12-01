import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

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
const REPO_URL = 'https://github.com/sebas-mod/Ai-miku.git'
const TOKEN_KEY = 'githubPushToken'

function redact(text, token) {
  let s = String(text || '')
  if (token) s = s.split(token).join('***TOKEN***')
  return s.replace(/x-access-token:[^@\s]+@/gi, 'x-access-token:***TOKEN***@')
}

async function runGit(args, cwd = process.cwd(), env = {}, timeoutMs = 60000) {
  const { stdout, stderr } = await execFileAsync('git', args, {
    cwd,
    timeout: timeoutMs,
    maxBuffer: 1024 * 1024 * 10,
    env: {
      ...process.env,
      GIT_TERMINAL_PROMPT: '0',
      GIT_ASKPASS: '',
      SSH_ASKPASS: '',
      ...env
    }
  })
  return { stdout: (stdout || '').trim(), stderr: (stderr || '').trim() }
}

async function getIdentity() {
  const userName = GITHUB_USER
  const userEmail = `${GITHUB_USER}@users.noreply.github.com`
  try { await runGit(['remote', 'set-url', 'origin', REPO_URL]) } catch {}
  return { userName, userEmail }
}

function getToken(db) {
  const envToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GIT_TOKEN || process.env.GITHUB_PAT || ''
  if (envToken) return { token: envToken, source: 'env' }
  const dbToken = db?.setting?.(TOKEN_KEY)
  if (typeof dbToken === 'string' && dbToken.trim()) return { token: dbToken.trim(), source: 'db' }
  return { token: '', source: '' }
}

async function handler(m, { db } = {}) {
  const args = Array.isArray(m.args) ? [...m.args] : String(m.text || '').trim().split(/\s+/).filter(Boolean)
  const sub = (args[0] || '').toLowerCase()

  // Gestión de token (para hosts sin terminal)
  if (sub === 'token' || sub === 'settoken') {
    const action = String(args[1] || '').trim()
    if (!action) {
      const { source } = getToken(db)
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
      db?.setting?.(TOKEN_KEY, '')
      return m.reply('✅ Token de GitHub eliminado de la base de datos.')
    }
    const token = args.slice(1).join('').trim()
    if (token.length < 10) return m.reply('❌ Token inválido. Envía el PAT completo.')
    db?.setting?.(TOKEN_KEY, token)
    await m.reply('✅ Token guardado en la base de datos. Borra tu mensaje del chat por seguridad. Ahora puedes usar *.update*.').catch(() => {})
    return
  }

  try {
    // Por defecto hace commit + push. "push" opcional por compatibilidad.
    const doPush = true
    const messageParts = sub === 'push' ? args.slice(1) : args
    const commitMessage = messageParts.join(' ').trim() || 'update: cambios del bot'

    await m.react('⏳').catch(() => {})
    const before = Date.now()

    const { stdout: statusOut } = await runGit(['status', '--porcelain'])
    const changes = statusOut.split('\n').filter(l => l.trim())

    const { stdout: branch } = await runGit(['rev-parse', '--abbrev-ref', 'HEAD']).catch(() => ({ stdout: 'main' }))
    const currentBranch = (branch || 'main').trim()

    if (changes.length === 0) {
      let pushInfo = ''
      if (doPush) pushInfo = await doPushRepo(currentBranch, db)
      await m.react('✅').catch(() => {})
      return m.reply(`📦 *UPDATE*\n\nNo hay cambios que confirmar.\n${pushInfo ? `\n${pushInfo}` : ''}`)
    }

    await runGit(['add', '-A'])

    const { userName, userEmail } = await getIdentity()
    const authorArgs = ['-c', `user.name=${userName}`, '-c', `user.email=${userEmail}`]
    const commitMsg = `${commitMessage}\n\nActualizado: ${new Date().toISOString()}`
    await runGit([...authorArgs, 'commit', '-m', commitMsg])

    const pushInfo = await doPushRepo(currentBranch, db)

    const elapsed = ((Date.now() - before) / 1000).toFixed(1)
    const fileList = changes.slice(0, 15).map(c => {
      const p = c.replace(/^\S+\s+/, '').trim()
      return p.length > 40 ? p.slice(0, 37) + '...' : p
    }).join('\n')

    await m.react('✅').catch(() => {})
    await m.reply(
      `📦 *UPDATE EXITOSO*\n\n` +
      `┃ 🧑 Autor: *${userName}*\n` +
      `┃ 📝 Mensaje: *${commitMessage}*\n` +
      `┃ 📄 Archivos: *${changes.length}*\n` +
      `┃ ${pushInfo}\n` +
      `┃ ⏱️ Tiempo: *${elapsed}s*\n\n` +
      `*Archivos:*\n\`\`\`\n${fileList}\n\`\`\``
    )
  } catch (error) {
    const { token } = getToken(db)
    await m.react('❌').catch(() => {})
    await m.reply(
      `❌ *UPDATE FALLÓ*\n\n` +
      `\`\`\`\n${redact(String(error.stderr || error.message || 'Error desconocido'), token).slice(0, 1800)}\n\`\`\``
    )
  }
}

async function doPushRepo(currentBranch, db) {
  const { token } = getToken(db)
  try {
    if (token) {
      const authUrl = REPO_URL.replace(/^https:\/\//i, `https://x-access-token:${token}@`)
      await runGit(['push', authUrl, `HEAD:${currentBranch}`], process.cwd(), {}, 90000)
    } else {
      await runGit(['push', 'origin', currentBranch], process.cwd(), {}, 90000)
    }
    return `📤 Push: *✅ ${currentBranch}*`
  } catch (pushError) {
    const msg = redact(String(pushError.stderr || pushError.message || pushError.code || ''), token)
    const firstLine = msg.split('\n').find(l => l.trim()) || 'Error desconocido'
    if (pushError.killed || /timed out|ETIMEDOUT|timeout/i.test(msg + String(pushError.message || ''))) {
      return `📤 Push: *❌ ${currentBranch}*\n↳ Timeout: el push tardó demasiado. Verifica red/token/remoto.`
    }
    if (/Invalid username or token|Authentication failed|Password authentication is not supported|terminal prompts disabled/i.test(msg)) {
      return `📤 Push: *❌ ${currentBranch}*\n↳ Falta auth. Guarda un PAT con: *${'.'}update token <PAT>* (mejor en privado) o configura GITHUB_TOKEN en el host.`
    }
    return `📤 Push: *❌ ${currentBranch}*\n↳ ${firstLine.slice(0, 300)}`
  }
}

export { pluginConfig as config, handler }
