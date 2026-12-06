import fs from 'fs'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'
import axios from 'axios'

const execFileAsync = promisify(execFile)

const pluginConfig = {
  name: 'checkapi',
  alias: ['apicheck', 'checkapis', 'revisarapi', 'revisarapis', 'apistatus', 'checkplugin', 'verificarapi'],
  category: 'owner',
  description: 'Detecta APIs caídas y plugins con errores de sintaxis',
  usage: '.checkapi [apis|plugins|all] [filtro]',
  example: '.checkapi all',
  isOwner: true,
  isPremium: false,
  isGroup: false,
  isPrivate: false,
  cooldown: 30,
  energi: 0,
  isEnabled: true
}

const ROOT = process.cwd()
const PLUGIN_DIRS = ['plugins', 'src']
const SKIP_HOSTS = new Set([
  'localhost', '127.0.0.1', '0.0.0.0', 'example.com', 'www.example.com',
  'whatsapp.com', 'www.whatsapp.com', 'chat.whatsapp.com', 'whatsapp.net',
  'github.com', 'raw.githubusercontent.com', 'api.github.com',
  'youtube.com', 'www.youtube.com', 'youtu.be', 'i.ytimg.com',
  'instagram.com', 'www.instagram.com', 'tiktok.com', 'www.tiktok.com',
  'google.com', 'www.google.com', 'googleapis.com', 'fonts.googleapis.com',
  'fonts.gstatic.com', 'cdn.jsdelivr.net', 'unpkg.com', 'npmjs.com',
  'arthazyspace.my.id', 'wa.me', 'api.whatsapp.com'
])
const URL_RE = /https?:\/\/[^\s"'`<>)}\],\\]+/g

function walk(dir, out = []) {
  let entries = []
  try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return out }
  for (const e of entries) {
    if (e.name === 'node_modules' || e.name === '.git' || e.name === 'database') continue
    const full = path.join(dir, e.name)
    if (e.isDirectory()) walk(full, out)
    else if (/\.(js|cjs|mjs)$/i.test(e.name)) out.push(full)
  }
  return out
}

function cleanUrl(url) {
  return String(url || '')
    .replace(/[)'"\],.;]+$/g, '')
    .replace(/\\+$/g, '')
    .trim()
}

function extractApis(files, filter = '') {
  const map = new Map()
  for (const file of files) {
    let content = ''
    try { content = fs.readFileSync(file, 'utf8') } catch { continue }
    const rel = path.relative(ROOT, file).replace(/\\/g, '/')
    if (filter && !rel.toLowerCase().includes(filter)) continue
    const matches = content.match(URL_RE) || []
    for (const raw of matches) {
      const url = cleanUrl(raw)
      let u
      try { u = new URL(url) } catch { continue }
      if (!/^https?:$/.test(u.protocol)) continue
      const host = u.hostname.toLowerCase()
      if (SKIP_HOSTS.has(host)) continue
      if (host.endsWith('.whatsapp.net')) continue
      // Skip template/example URLs with obvious placeholders
      if (/\$\{|\{\{|<.*>/.test(url)) continue
      const key = url
      if (!map.has(key)) map.set(key, { url, host, files: new Set() })
      map.get(key).files.add(rel)
    }
  }
  return [...map.values()].map(v => ({ ...v, files: [...v.files] }))
}

async function checkUrl(entry) {
  const timeout = 12000
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36',
    'Accept': '*/*'
  }
  const started = Date.now()
  try {
    const res = await axios.get(entry.url, {
      timeout,
      headers,
      maxRedirects: 5,
      validateStatus: () => true,
      responseType: 'text',
      transformResponse: [d => d],
      maxContentLength: 64 * 1024,
      maxBodyLength: 64 * 1024
    })
    const ms = Date.now() - started
    const status = Number(res.status || 0)
    const ok = status >= 200 && status < 400
    const auth = status === 401 || status === 403
    const rate = status === 429
    const notFound = status === 404
    const serverErr = status >= 500
    return { ...entry, ok: ok || rate, auth, rate, notFound, serverErr, status, ms, error: '' }
  } catch (err) {
    const ms = Date.now() - started
    const msg = String(err?.code || err?.message || 'ERROR').slice(0, 80)
    return { ...entry, ok: false, auth: false, rate: false, notFound: false, serverErr: false, status: 0, ms, error: msg }
  }
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length)
  let i = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++
      out[idx] = await fn(items[idx], idx)
    }
  })
  await Promise.all(workers)
  return out
}

async function checkPlugins(filter = '') {
  const files = walk(path.join(ROOT, 'plugins')).filter(f => /\.(js|cjs|mjs)$/i.test(f))
    .filter(f => !filter || path.relative(ROOT, f).replace(/\\/g, '/').toLowerCase().includes(filter))
  const results = []
  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/')
    try {
      await execFileAsync('node', ['--check', file], { cwd: ROOT, timeout: 15000, maxBuffer: 1024 * 1024 })
      results.push({ file: rel, ok: true, error: '' })
    } catch (e) {
      const err = String(e.stderr || e.message || 'Error').split('\n').find(Boolean)?.slice(0, 160) || 'Error'
      results.push({ file: rel, ok: false, error: err })
    }
  }
  return results
}

function fmtMs(ms) {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`
}

async function handler(m) {
  const raw = String(m.text || m.args?.join(' ') || '').trim()
  const parts = raw.split(/\s+/).filter(Boolean)
  const modeArg = (parts[0] || 'all').toLowerCase()
  const hasMode = ['apis', 'api', 'plugins', 'plugin', 'all', 'todo'].includes(modeArg)
  const mode = hasMode ? modeArg : 'all'
  const filter = (hasMode ? parts.slice(1) : parts).join(' ').toLowerCase()

  const checkApis = mode === 'all' || mode === 'todo' || mode === 'apis' || mode === 'api'
  const checkPlugs = mode === 'all' || mode === 'todo' || mode === 'plugins' || mode === 'plugin'

  await m.react('🔎').catch(() => {})
  await m.reply(`🔎 *CHECK API/PLUGINS*\n\nRevisando${checkApis ? ' APIs' : ''}${checkApis && checkPlugs ? ' y' : ''}${checkPlugs ? ' plugins' : ''}${filter ? `\nFiltro: *${filter}*` : ''}...\nEsto puede tardar un poco.`).catch(() => {})

  let apiResults = []
  let pluginResults = []

  if (checkPlugs) {
    pluginResults = await checkPlugins(filter)
  }
  if (checkApis) {
    const files = PLUGIN_DIRS.flatMap(d => walk(path.join(ROOT, d)))
    const apis = extractApis(files, filter)
    // Prioritize plugin files; limit to avoid huge scans
    const limited = apis.slice(0, 60)
    apiResults = await mapLimit(limited, 6, checkUrl)
  }

  const badPlugins = pluginResults.filter(r => !r.ok)
  const badApis = apiResults.filter(r => !r.ok)
  const authApis = apiResults.filter(r => r.auth)
  const rateApis = apiResults.filter(r => r.rate)
  const downApis = apiResults.filter(r => !r.ok && !r.auth)

  const lines = []
  lines.push('🩺 *DIAGNÓSTICO BOT*')
  if (filter) lines.push(`Filtro: *${filter}*`)
  lines.push('')

  if (checkPlugs) {
    lines.push(`🧩 *Plugins*: ${pluginResults.length - badPlugins.length}/${pluginResults.length} OK`)
    if (badPlugins.length) {
      for (const p of badPlugins.slice(0, 15)) {
        lines.push(`• ❌ ${p.file}`)
        lines.push(`  ↳ ${p.error}`)
      }
      if (badPlugins.length > 15) lines.push(`• ... y ${badPlugins.length - 15} más`)
    } else {
      lines.push('• ✅ Sin errores de sintaxis detectados')
    }
    lines.push('')
  }

  if (checkApis) {
    lines.push(`🌐 *APIs*: ${apiResults.length - badApis.length}/${apiResults.length} responden`)
    if (downApis.length) {
      lines.push('*Caídas/error:*')
      for (const a of downApis.slice(0, 20)) {
        const status = a.status ? `HTTP ${a.status}` : a.error
        const file = a.files[0] ? path.basename(a.files[0]) : 'archivo'
        lines.push(`• ❌ ${status} (${fmtMs(a.ms)}) - ${file}`)
        lines.push(`  ${a.url.slice(0, 120)}${a.url.length > 120 ? '...' : ''}`)
      }
      if (downApis.length > 20) lines.push(`• ... y ${downApis.length - 20} más`)
    }
    if (authApis.length) {
      lines.push('*Auth/403/401 (pueden requerir clave):*')
      for (const a of authApis.slice(0, 10)) {
        const file = a.files[0] ? path.basename(a.files[0]) : 'archivo'
        lines.push(`• ⚠️ HTTP ${a.status} - ${file} - ${a.url.slice(0, 100)}`)
      }
    }
    if (rateApis.length) {
      lines.push('*Rate limit 429 (endpoint vivo, limitado):*')
      for (const a of rateApis.slice(0, 8)) {
        const file = a.files[0] ? path.basename(a.files[0]) : 'archivo'
        lines.push(`• ⚠️ HTTP 429 - ${file} - ${a.url.slice(0, 100)}`)
      }
    }
    if (!badApis.length) lines.push('• ✅ Todas las APIs probadas respondieron')
    lines.push('')
    lines.push(`_Probadas ${apiResults.length} URLs únicas (máx. 60). 401/403=auth, 429=rate limit._`)
  }

  await m.react(badPlugins.length || downApis.length ? '⚠️' : '✅').catch(() => {})
  await m.reply(lines.join('\n').slice(0, 4000))
}

export { pluginConfig as config, handler }
