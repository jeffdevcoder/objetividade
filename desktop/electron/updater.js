// "Verificar se há atualização" (botão no topo). É a única parte do programa que usa a
// internet, e só quando o usuário clica: nada é verificado ou baixado sozinho.
const { app, ipcMain } = require('electron')
const { autoUpdater } = require('electron-updater')
const fs = require('node:fs')
const path = require('node:path')

function fileLogger() {
    const file = path.join(app.getPath('userData'), 'atualizacao.log')
    const write = level => msg => {
        try { fs.appendFileSync(file, `${new Date().toISOString()} ${level} ${msg}\n`) } catch { /* sem log */ }
    }
    return { info: write('INFO'), warn: write('WARN'), error: write('ERROR'), debug: () => {} }
}

function setupUpdates({ stopServer, beforeInstall }) {
    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = false
    autoUpdater.logger = fileLogger()
    // OBJETIVIDADE_UPDATE_URL só serve para testes: troca as releases do GitHub por outro endereço.
    if (process.env.OBJETIVIDADE_UPDATE_URL) {
        autoUpdater.setFeedURL({ provider: 'generic', url: process.env.OBJETIVIDADE_UPDATE_URL })
    }

    let running = false

    ipcMain.handle('app:version', () => app.getVersion())

    // Só verifica nas releases do GitHub; não baixa nada.
    ipcMain.handle('update:check', async () => {
        if (!app.isPackaged) return { status: 'dev' }
        if (running) return { status: 'busy' }
        try {
            const result = await autoUpdater.checkForUpdates()
            if (!result?.isUpdateAvailable) return { status: 'latest', version: app.getVersion() }
            return { status: 'available', version: result.updateInfo.version }
        } catch (err) {
            autoUpdater.logger.error(err?.stack || String(err))
            return { status: 'error' }
        }
    })

    // Baixa e instala a versão encontrada por update:check (o programa reinicia sozinho).
    ipcMain.handle('update:install', async event => {
        if (!app.isPackaged) return { status: 'dev' }
        if (running) return { status: 'busy' }
        running = true
        const send = (channel, data) => { if (!event.sender.isDestroyed()) event.sender.send(channel, data) }
        const onProgress = p => send('update:progress', { phase: 'download', percent: Math.round(p.percent) })

        try {
            const result = await autoUpdater.checkForUpdates()
            if (!result?.isUpdateAvailable) return { status: 'latest', version: app.getVersion() }

            const version = result.updateInfo.version
            send('update:progress', { phase: 'download', percent: 0, version })
            autoUpdater.on('download-progress', onProgress)
            await autoUpdater.downloadUpdate()
            autoUpdater.off('download-progress', onProgress)

            send('update:progress', { phase: 'install', version })
            beforeInstall()
            // No Windows o instalador precisa que o Java embutido já tenha fechado.
            if (process.platform === 'win32') await stopServer()
            setImmediate(() => autoUpdater.quitAndInstall(true, true))
            return { status: 'installing', version }
        } catch (err) {
            autoUpdater.logger.error(err?.stack || String(err))
            return { status: 'error' }
        } finally {
            autoUpdater.off('download-progress', onProgress)
            running = false
        }
    })
}

module.exports = { setupUpdates }
