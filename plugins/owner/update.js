import { spawn, spawnSync } from 'child_process'

const pluginConfig = {
  name: 'update',
  alias: ['actualizar', 'gitpush', 'pushupdate', 'actualizarbot'],
  category: 'owner',
  description: 'Hace commit, push al repo y reinicia el bot/host.',
  usage: '.update [mensaje]',
  example: '.update fix comandos',
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 30,
  energi: 0,
  isEnabled: true
}

function run(cmd, args, cwd, extraEnv = {}) {
  const r = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ...extraEnv }
  })
  const out = [r.stdout, r.stderr].filter(Boolean).join('\n').trim()
  return { ok: r.status === 0, out, status: r.status }
}

function redact(text, token) {
  let s = String(text || '')
  if (token) s = s.split(token).join('***TOKEN***')
  return s
}

async function handler(m, { sock }) {
  const cwd = process.cwd()
  const rawMsg = String(m.text || (Array.isArray(m.args) ? m.args.join(' ') : '') || '').trim()
  const commitMsg = rawMsg ? `sebas-mod: ${rawMsg}` : 'sebas-mod: actualización'

  await m.react('⏳').catch(() => {})

  try {
    const inside = run('git', ['rev-parse', '--is-inside-work-tree'], cwd)
    if (!inside.ok) {
      await m.react('❌').catch(() => {})
      return m.reply(`❌ *UPDATE FALLÓ*\n\n> Este directorio no es un repo git.\n\`\`\`\n${inside.out.slice(0, 1200)}\n\`\`\``)
    }

    // Configurar identidad solicitada (local repo) antes de cualquier commit
    run('git', ['config', 'user.name', 'sebas-mod'], cwd)
    run('git', ['config', 'user.email', 'luisrojas30921@gmail.com'], cwd)
    const gitIdentityEnv = {
      GIT_AUTHOR_NAME: 'sebas-mod',
      GIT_AUTHOR_EMAIL: 'luisrojas30921@gmail.com',
      GIT_COMMITTER_NAME: 'sebas-mod',
      GIT_COMMITTER_EMAIL: 'luisrojas30921@gmail.com'
    }

    const status = run('git', ['status', '--porcelain'], cwd)
    if (!status.ok) {
      await m.react('❌').catch(() => {})
      return m.reply(`❌ *UPDATE FALLÓ*\n\n> No se pudo leer el estado de git.\n\`\`\`\n${status.out.slice(0, 1500)}\n\`\`\``)
    }

    const branchRes = run('git', ['branch', '--show-current'], cwd)
    const branch = branchRes.out || 'main'
    const remoteRes = run('git', ['remote', 'get-url', 'origin'], cwd)
    const remote = remoteRes.out || 'origin'

    let committed = false
    let pushed = false

    if (status.out) {
      const add = run('git', ['add', '-A'], cwd)
      if (!add.ok) throw new Error(add.out || 'No se pudo hacer git add')

      const commit = run('git', ['commit', '-m', commitMsg], cwd, gitIdentityEnv)
      if (!commit.ok) throw new Error(commit.out || 'No se pudo hacer git commit')
      committed = true
    }

    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GIT_TOKEN || process.env.GITHUB_PAT || ''
    const ahead = run('git', ['rev-list', '--count', `origin/${branch}..HEAD`], cwd)
    const hasAhead = ahead.ok && Number(ahead.out || '0') > 0
    if (hasAhead || committed) {
      let pushArgs = ['push', 'origin', branch]
      if (token && /^https?:\/\/github\.com\//i.test(remote)) {
        const authRemote = remote.replace(/^https:\/\//i, `https://x-access-token:${token}@`)
        pushArgs = ['push', authRemote, branch]
      }
      const push = run('git', pushArgs, cwd, gitIdentityEnv)
      if (!push.ok) {
        const combined = redact(push.out || '', token)
        if (/Everything up-to-date/i.test(combined)) pushed = false
        else if (/Invalid username or token|Authentication failed|Password authentication is not supported/i.test(combined)) {
          throw new Error(
            'Autenticación de GitHub falló. GitHub ya no acepta contraseña por HTTPS.\n' +
            'Configura un Personal Access Token (PAT) en el host:\n' +
            '1) Crea un PAT en GitHub con permiso repo.\n' +
            '2) En el host: git config --global credential.helper store && git push origin ' + branch + ' (usa el PAT como contraseña),\n' +
            '   o define GITHUB_TOKEN/GH_TOKEN en el entorno del bot.\n\n' +
            combined
          )
        }
        else throw new Error(combined || 'No se pudo hacer git push')
      } else {
        pushed = !/Everything up-to-date/i.test(push.out || '')
      }
    }

    const shortHead = run('git', ['rev-parse', '--short', 'HEAD'], cwd).out || '-'
    const report =
      `╭━━━〔 *UPDATE / PUSH* 〕━━━╮\n` +
      `┃ ✅ *Estado:* Completado\n` +
      `┃ 📦 *Repo:* ${remote}\n` +
      `┃ 🌿 *Rama:* ${branch}\n` +
      `┃ 📝 *Commit:* ${committed ? commitMsg : 'Sin cambios nuevos'}\n` +
      `┃ 🔖 *HEAD:* ${shortHead}\n` +
      `┃ 🚀 *Push:* ${pushed ? 'sebas-mod enviado' : 'Sin cambios para push'}\n` +
      `╰━━━━━━━━━━━━━━━━━━━━╯\n\n` +
      `> El push sebas-mod se realizó para actualizar. Reiniciando host/bot...`

    await sock.sendMessage(m.chat, { text: report }, { quoted: m }).catch(() => {})
    await m.react('✅').catch(() => {})

    setTimeout(() => {
      const isWindows = process.platform === 'win32'
      const command = isWindows ? 'cmd.exe' : 'node'
      const args = isWindows ? ['/c', 'start', '/b', 'node', 'index.js'] : ['index.js']

      try {
        const child = spawn(command, args, {
          cwd,
          detached: true,
          stdio: 'ignore',
          shell: isWindows,
          env: { ...process.env, RESTARTED: 'true', RESTART_REASON: 'update-push' }
        })
        child.unref()
      } catch (e) {
        console.error('[Update] Error al reiniciar:', e)
      }

      setTimeout(() => process.exit(0), 500)
    }, 2000)
  } catch (error) {
    await m.react('❌').catch(() => {})
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GIT_TOKEN || process.env.GITHUB_PAT || ''
    const msg = redact(String(error?.message || error), token).slice(0, 1800)
    await m.reply(`❌ *UPDATE FALLÓ*\n\n\`\`\`\n${msg}\n\`\`\``).catch(() => {})
  }
}

export { pluginConfig as config, handler }
