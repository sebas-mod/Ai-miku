/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
import fs from 'fs'
import path from 'path'
import archiver from 'archiver'
import * as timeHelper from '../core/time.js'
import config from '../../../config.js'
const DATABASE_DIR = path.join(process.cwd(), 'database')
const TEMP_DIR = path.join(process.cwd(), 'temp')

const SCHEMA_VERSION = '1.0.0'

function getBackupMetadata() {
    return {
        schemaVersion: SCHEMA_VERSION,
        createdAt: new Date().toISOString(),
botVersion: '1.0.0',
        nodeVersion: process.version,
        platform: process.platform,
        files: 0
    }
}

function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
    }
}

async function createDatabaseBackup() {
    return new Promise((resolve, reject) => {
        ensureDir(TEMP_DIR)

        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
        const backupPath = path.join(TEMP_DIR, `store_backup_${timestamp}.zip`)

        const output = fs.createWriteStream(backupPath)
        const archive = archiver('zip', { zlib: { level: 9 } })

        const metadata = getBackupMetadata()
        let fileCount = 0

        output.on('close', () => {
            metadata.files = fileCount
            metadata.size = archive.pointer()
            resolve({
                path: backupPath,
                size: archive.pointer(),
                fileCount,
                timestamp,
                metadata
            })
        })

        archive.on('error', reject)
        archive.on('entry', () => fileCount++)
        archive.pipe(output)

        archive.append(JSON.stringify(metadata, null, 2), { name: 'backup_metadata.json' })

        if (fs.existsSync(DATABASE_DIR)) {
            fs.promises.readdir(DATABASE_DIR, { withFileTypes: true }).then(entries => {
                for (const entry of entries) {
                    const fullPath = path.join(DATABASE_DIR, entry.name)

                    if (entry.name.endsWith('.zip')) continue

                    if (entry.isDirectory()) {
                        archive.directory(fullPath, `database/${entry.name}`)
                    } else if (entry.isFile()) {
                        archive.file(fullPath, { name: `database/${entry.name}` })
                    }
                }

                const storageDir = path.join(process.cwd(), 'storage')
                if (fs.existsSync(storageDir)) {
                    const dbFile = path.join(storageDir, 'database.json')
                    if (fs.existsSync(dbFile)) {
                        archive.file(dbFile, { name: 'storage/database.json' })
                    }
                }

                const rootDbFile = path.join(process.cwd(), 'db.json')
                if (fs.existsSync(rootDbFile)) {
                    archive.file(rootDbFile, { name: 'db.json' })
                }

                const mainDbFile = path.join(process.cwd(), 'database', 'main', 'db.json')
                if (fs.existsSync(mainDbFile)) {
                    archive.file(mainDbFile, { name: 'database/main/db.json' })
                }

                archive.finalize()
            }).catch(reject)
        } else {
            archive.finalize()
        }
    })
}

async function sendStoreBackup(sock) {
    if (!sock) {
        console.error('[StoreBackup] socket no proporcionado')
        return { success: false, error: 'Socket no inicializado' }
    }

    const ownerNumbers = config.owner?.number || []

    if (ownerNumbers.length === 0) {
        return { success: false, error: 'No hay número de propietario configurado' }
    }

    const ownerNumber = String(ownerNumbers[0]).replace(/[^0-9]/g, '')
    if (!ownerNumber) {
        return { success: false, error: 'Número de propietario no válido' }
    }

    const ownerJid = `${ownerNumber}@s.whatsapp.net`

    try {
        console.log('[StoreBackup] creando la copia de la base de datos...')
        const backupInfo = await createDatabaseBackup()

        const sizeInKB = (backupInfo.size / 1024).toFixed(2)
        const sizeDisplay = backupInfo.size > 1024 * 1024
            ? `${(backupInfo.size / (1024 * 1024)).toFixed(2)} MB`
            : `${sizeInKB} KB`

        const caption =
            `🗃️ *STORE BACKUP*\n\n` +
            `╭┈┈⬡「 📋 *INFO* 」\n` +
            `┃ 📅 Hora: ${timeHelper.formatDateTime('DD/MM/YYYY HH:mm:ss')}\n` +
            `┃ 📦 Tamaño: ${sizeDisplay}\n` +
            `┃ 📁 Archivos: ${backupInfo.fileCount}\n` +
            `┃ 🔖 Formato: v${SCHEMA_VERSION}\n` +
            `╰┈┈┈┈┈┈┈┈⬡\n\n` +
            `> Copia segura y compatible con versiones futuras.\n` +
            `> ${config.bot?.name || 'Ai Miku'} · sistema de copias`

        await sock.sendMessage(ownerJid, {
            document: { url: backupInfo.path },
            mimetype: 'application/zip',
            fileName: path.basename(backupInfo.path),
            caption
        })

        try {
            await fs.promises.unlink(backupInfo.path)
        } catch {}

        console.log(`[StoreBackup] copia enviada al propietario (${sizeDisplay})`)
        return { success: true, size: sizeDisplay, files: backupInfo.fileCount }

    } catch (error) {
        console.error('[StoreBackup] error:', error.message)
        return { success: false, error: error.message }
    }
}

export { createDatabaseBackup, sendStoreBackup, getBackupMetadata, SCHEMA_VERSION }
