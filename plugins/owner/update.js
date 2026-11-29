import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

const pluginConfig = {
  name: 'update',
  alias: ['actualizar', 'gitpush', 'pushupdate', 'actualizarbot', 'gitcommit', 'commit', 'pushrepo'],
  category: 'owner',
  description: 'Hace commit de cambios y push opcional al repo.',
  usage: '.update [mensaje] | .update push [mensaje]',
  example: '.update fix comandos',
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

async function runGit(args, cwd = process.cwd()) {
  const { stdout, stderr } = await execFileAsync('git', args, { cwd, maxBuffer: 1024 * 1024 * 10 })
  return { stdout: (stdout || '').trim(), stderr: (stderr || '').trim() }
}

async function getIdentity() {
  const userName = GITHUB_USER
  const userEmail = `${GITHUB_USER}@users.noreply.github.com`
  try { await runGit(['remote', 'set-url', 'origin', REPO_URL]) } catch {}
  return { userName, userEmail }
}

async function handler(m) {
  try {
    const args = Array.isArray(m.args) ? m.args : String(m.text || '').trim().split(/\s+/).filter(Boolean)
    const doPush = args[0]?.toLowerCase() === 'push'
    const messageParts = doPush ? args.slice(1) : args
    const commitMessage = messageParts.join(' ').trim() || 'update: cambios del bot'

    await m.react('⏳').catch(() => {})
    const before = Date.now()

    const { stdout: statusOut } = await runGit(['status', '--porcelain'])
    const changes = statusOut.split('\n').filter(l => l.trim())

    if (changes.length === 0) {
      // Si no hay cambios, permite push si hay commits adelante
      const { stdout: branch } = await runGit(['rev-parse', '--abbrev-ref', 'HEAD']).catch(() => ({ stdout: 'main' }))
      const currentBranch = branch || 'main'
      let pushed = false
      let pushInfo = ''
      if (doPush) {
        try {
          await runGit(['push', 'origin', currentBranch])
          pushed = true
          pushInfo = `Push: ✅ ${currentBranch}`
        } catch (pushError) {
          pushInfo = `Push: ❌ ${currentBranch}\n${String(pushError.stderr || pushError.message).split('\n').find(l => l.trim()) || 'Error desconocido'}`
        }
      }
      await m.react('✅').catch(() => {})
      return m.reply(
        `📦 *UPDATE*\n\n` +
        `No hay cambios que confirmar en el repositorio.\n` +
        `${pushInfo ? `\n${pushInfo}` : ''}`
      )
    }

    await runGit(['add', '-A'])

    const { userName, userEmail } = await getIdentity()
    const authorArgs = ['-c', `user.name=${userName}`, '-c', `user.email=${userEmail}`]

    const commitMsg = `${commitMessage}\n\nActualizado: ${new Date().toISOString()}`
    await runGit([...authorArgs, 'commit', '-m', commitMsg])

    let pushInfo = ''
    if (doPush) {
      const { stdout: branch } = await runGit(['rev-parse', '--abbrev-ref', 'HEAD'])
      const currentBranch = branch || 'main'
      try {
        await runGit(['push', 'origin', currentBranch])
        pushInfo = `┃ 📤 Push: *✅ ${currentBranch}*\n`
      } catch (pushError) {
        pushInfo = `┃ 📤 Push: *❌ ${currentBranch}*\n┃ ↳ ${String(pushError.stderr || pushError.message).split('\n').find(l => l.trim()) || 'Error desconocido'}\n`
      }
    }

    const elapsed = ((Date.now() - before) / 1000).toFixed(1)
    const fileList = changes.slice(0, 15).map(c => {
      const p = c.replace(/^\S+\s+/, '').trim()
      return p.length > 40 ? p.slice(0, 37) + '...' : p
    }).join('\n')

    await m.react('✅').catch(() => {})
    await m.reply(
      `📦 *COMMIT EXITOSO*\n\n` +
      `┃ 🧑 Autor: *${userName}*\n` +
      `┃ 📝 Mensaje: *${commitMessage}*\n` +
      `┃ 📄 Archivos: *${changes.length}*\n` +
      (pushInfo || '') +
      `┃ ⏱️ Tiempo: *${elapsed}s*\n\n` +
      `*Archivos:*\n\`\`\`\n${fileList}\n\`\`\``
    )
  } catch (error) {
    await m.react('❌').catch(() => {})
    await m.reply(
      `❌ *UPDATE FALLÓ*\n\n` +
      `\`\`\`\n${String(error.stderr || error.message || 'Error desconocido').slice(0, 1800)}\n\`\`\``
    )
  }
}

export { pluginConfig as config, handler }
