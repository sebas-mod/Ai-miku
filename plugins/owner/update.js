import { execSync } from 'node:child_process'

const pluginConfig = {
	name: 'update',
	alias: ['actualizar', 'gitpull'],
	category: 'owner',
	description: 'Actualiza el bot desde el repositorio (git pull).',
	usage: '.update',
	example: '.update',
	isOwner: true,
	isPremium: false,
	isGroup: false,
	isPrivate: false,
	cooldown: 5,
	energi: 0,
	isEnabled: true
}

const handler = async (m, { conn, text }) => {
	try {
		const stdout = execSync('git pull' + (m.fromMe && text ? ' ' + text : ''))
		let messager = stdout.toString()
		if (messager.includes('Already up to date.')) messager = '✅ YA ESTÁ ACTUALIZADO A LA VERSIÓN RECIENTE.'
		if (messager.includes('Updating')) messager = '✅ ' + stdout.toString() + '\n\n> Reinicia el bot para aplicar cambios: .restart'
		conn.reply(m.chat, messager, m)
	} catch {
		try {
			const status = execSync('git status --porcelain')
			if (status.length > 0) {
				const conflictedFiles = status
					.toString()
					.split('\n')
					.filter((line) => line.trim() !== '')
					.map((line) => {
						if (
							line.includes('.npm/') ||
							line.includes('.cache/') ||
							line.includes('tmp/') ||
							line.includes('GataBotSession/') ||
							line.includes('npm-debug.log')
						) {
							return null
						}
						return '*→ ' + line.slice(3) + '*'
					})
					.filter(Boolean)
				if (conflictedFiles.length > 0) {
					const errorMessage = '⚠️ Se han encontrado cambios locales en los archivos del bot que entran en conflicto con las nuevas actualizaciones del repositorio. Para actualizar, reinstala el bot o realiza las actualizaciones manualmente.\n\n*ARCHIVOS EN CONFLICTO:*\n\n' + conflictedFiles.join('\n')
					await conn.reply(m.chat, errorMessage, m)
				}
			}
		} catch (error) {
			console.error(error)
			await m.reply('❌ Ocurrió un error al actualizar.')
		}
	}
}

handler.command = /^(update|actualizar|gitpull)$/i
handler.rowner = true

export { pluginConfig as config, handler }
export default handler
