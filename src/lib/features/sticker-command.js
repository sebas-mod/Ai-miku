/**
———–·「 Information 」·–———
✧ bot name: Ai Miku
✧ getsc & website: arthazyspace.my.id
✧ creator/dev: arthazy
✧ channel: https://whatsapp.com/channel/0029Vb8kDyn4Crfg144efj1O
————–· 「 YT: ARTHAZYY 」·–————
 */
/**
 * @file src/lib/stickerCommand.js
 * @description Sistema global de comandos asociados a stickers
 */

import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { fileURLToPath } from 'url'
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const STICKER_CMD_FILE = path.join(__dirname, '../../database/stickerCommands.json')

// Caché en memoria
let stickerCommands = {}

// Cargar desde el archivo
function loadStickerCommands() {
    try {
        if (fs.existsSync(STICKER_CMD_FILE)) {
            const data = fs.readFileSync(STICKER_CMD_FILE, 'utf-8')
            stickerCommands = JSON.parse(data)
        }
    } catch (e) {
        stickerCommands = {}
    }
    return stickerCommands
}

// Guardar en el archivo
function saveStickerCommands() {
    try {
        const dir = path.dirname(STICKER_CMD_FILE)
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true })
        }
        fs.writeFileSync(STICKER_CMD_FILE, JSON.stringify(stickerCommands, null, 2))
    } catch (e) {
        console.error('Error al guardar los comandos de stickers:', e)
    }
}

/**
 * Genera un hash único para el sticker
 * Usa fileSha256 o mediaKey como identificador
 */
function getStickerHash(m) {
    if (!m) return null

    // Comprobar si el mensaje es un sticker
    const stickerMsg = m.message?.stickerMessage ||
                       m.quoted?.message?.stickerMessage ||
                       m.message?.documentWithCaptionMessage?.message?.stickerMessage

    if (!stickerMsg) return null

    // Usar fileSha256 como identificador principal
    if (stickerMsg.fileSha256) {
        // Convertir el buffer a base64 para guardarlo
        const sha = Buffer.isBuffer(stickerMsg.fileSha256)
            ? stickerMsg.fileSha256.toString('base64')
            : stickerMsg.fileSha256
        return sha
    }

    // Alternativa: mediaKey
    if (stickerMsg.mediaKey) {
        const key = Buffer.isBuffer(stickerMsg.mediaKey)
            ? stickerMsg.mediaKey.toString('base64')
            : stickerMsg.mediaKey
        return key
    }

    return null
}

/**
 * Obtiene el hash del sticker citado
 */
function getQuotedStickerHash(m) {
    if (!m.quoted) return null

    const stickerMsg = m.quoted.message?.stickerMessage
    if (!stickerMsg) return null

    if (stickerMsg.fileSha256) {
        const sha = Buffer.isBuffer(stickerMsg.fileSha256)
            ? stickerMsg.fileSha256.toString('base64')
            : stickerMsg.fileSha256
        return sha
    }

    if (stickerMsg.mediaKey) {
        const key = Buffer.isBuffer(stickerMsg.mediaKey)
            ? stickerMsg.mediaKey.toString('base64')
            : stickerMsg.mediaKey
        return key
    }

    return null
}

/**
 * Añade un comando asociado a un sticker (global)
 */
function addStickerCommand(stickerHash, command, addedBy) {
    if (!stickerHash || !command) return false

    loadStickerCommands()

    stickerCommands[stickerHash] = {
        command: command.toLowerCase().replace(/^\./, ''), // quitar el punto inicial
        addedBy: addedBy,
        addedAt: Date.now()
    }

    saveStickerCommands()
    return true
}

/**
 * Elimina un comando de sticker
 */
function deleteStickerCommand(stickerHash) {
    if (!stickerHash) return false

    loadStickerCommands()

    if (stickerCommands[stickerHash]) {
        delete stickerCommands[stickerHash]
        saveStickerCommands()
        return true
    }

    return false
}

/**
 * Obtiene el comando de un sticker
 */
function getStickerCommand(stickerHash) {
    if (!stickerHash) return null
    return stickerCommands[stickerHash] || null
}

/**
 * Lista todos los comandos de stickers
 */
function listStickerCommands() {
    return Object.entries(stickerCommands).map(([hash, data]) => ({
        hash: hash.substring(0, 10) + '...',
        fullHash: hash,
        command: data.command,
        addedBy: data.addedBy,
        addedAt: data.addedAt
    }))
}

/**
 * Busca un comando de sticker por su nombre
 */
function findByCommand(commandName) {
    const cmd = commandName.toLowerCase().replace(/^\./, '')

    for (const [hash, data] of Object.entries(stickerCommands)) {
        if (data.command === cmd) {
            return { hash, ...data }
        }
    }

    return null
}

/**
 * Comprueba si el mensaje es un sticker con comando registrado
 */
function checkStickerCommand(m) {
    const hash = getStickerHash(m)
    if (!hash) return null

    const cmdData = getStickerCommand(hash)
    if (!cmdData) return null

    return cmdData.command
}

// Inicializar
loadStickerCommands()

export { getStickerHash, getQuotedStickerHash, addStickerCommand, deleteStickerCommand, getStickerCommand, listStickerCommands, findByCommand, checkStickerCommand, loadStickerCommands }
