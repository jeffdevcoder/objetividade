// Programa desktop do Objetividade: abre uma janela própria e, por trás dela,
// roda o servidor Java (com o Java embutido) só em 127.0.0.1.
const { app, BrowserWindow, Menu, dialog, shell } = require('electron')
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const http = require('node:http')
const net = require('node:net')
const path = require('node:path')
const { setupUpdates } = require('./updater')

// OBJETIVIDADE_PORT só serve para testes (rodar uma cópia ao lado da instalada).
const PORT = Number(process.env.OBJETIVIDADE_PORT) || 47821
const ORIGIN = `http://127.0.0.1:${PORT}`
const START_TIMEOUT_MS = 120_000

let win = null
let server = null
let quitting = false

if (!app.requestSingleInstanceLock()) {
    app.quit()
} else {
    app.on('second-instance', () => {
        if (!win) return
        if (win.isMinimized()) win.restore()
        win.show()
        win.focus()
    })
    app.whenReady().then(start)
}

/** Pasta com o banco de dados, os backups e o log. */
function dataDir() {
    return path.join(app.getPath('userData'), 'dados')
}

function javaPaths() {
    const exe = process.platform === 'win32' ? 'java.exe' : 'java'
    if (app.isPackaged) {
        return {
            java: path.join(process.resourcesPath, 'runtime', 'bin', exe),
            jar: path.join(process.resourcesPath, 'app', 'objetividade.jar'),
        }
    }
    // Desenvolvimento (npm start): usa o Java do sistema e o jar gerado por desktop/build.sh.
    return { java: exe, jar: path.join(__dirname, '..', 'build', 'app', 'objetividade.jar') }
}

async function start() {
    Menu.setApplicationMenu(null)

    win = new BrowserWindow({
        title: 'Objetividade',
        width: 1280,
        height: 820,
        minWidth: 420,
        minHeight: 560,
        backgroundColor: '#000000',
        icon: path.join(__dirname, 'icon.png'),
        show: false,
        webPreferences: {
            contextIsolation: true,
            sandbox: true,
            preload: path.join(__dirname, 'preload.js'),
        },
    })
    win.once('ready-to-show', () => win.show())
    win.on('page-title-updated', e => e.preventDefault())
    win.loadFile(path.join(__dirname, 'loading.html'))

    protectNavigation(win)
    saveDownloadsToDownloadsFolder(win)

    if (await portInUse(PORT)) {
        fail(`A porta ${PORT} já está em uso por outro programa. Feche-o e abra o Objetividade de novo.`)
        return
    }

    try {
        await startServer()
    } catch (err) {
        fail(`O Objetividade não conseguiu iniciar.\n\n${err.message}\n\nLog: ${path.join(dataDir(), 'objetividade.log')}`)
        return
    }
    if (!quitting) win.loadURL(ORIGIN + '/')
}

function startServer() {
    const home = dataDir()
    fs.mkdirSync(home, { recursive: true })
    const { java, jar } = javaPaths()

    server = spawn(java, [
        '-Xmx512m',
        '-XX:+UseSerialGC',
        '-Dfile.encoding=UTF-8',
        `-Dobjetividade.home=${home}`,
        '-jar', jar,
        '--spring.profiles.active=desktop',
        `--server.port=${PORT}`,
    ], { cwd: home, stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true })

    return new Promise((resolve, reject) => {
        const deadline = Date.now() + START_TIMEOUT_MS
        let done = false

        server.once('error', err => { done = true; reject(err) })
        server.once('exit', code => {
            server = null
            if (!done) { done = true; reject(new Error(`O servidor parou (código ${code}).`)) }
            else if (!quitting) fail('O servidor do Objetividade parou inesperadamente.')
        })

        const poll = () => {
            if (done) return
            if (Date.now() > deadline) { done = true; reject(new Error('Tempo esgotado ao iniciar o servidor.')); return }
            http.get(ORIGIN + '/api/auth/csrf', res => {
                res.resume()
                if (res.statusCode === 200) { done = true; resolve() } else setTimeout(poll, 300)
            }).on('error', () => setTimeout(poll, 300))
        }
        poll()
    })
}

function portInUse(port) {
    return new Promise(resolve => {
        const socket = net.connect({ port, host: '127.0.0.1' })
        socket.once('connect', () => { socket.destroy(); resolve(true) })
        socket.once('error', () => resolve(false))
    })
}

/** Só o próprio app abre dentro da janela; qualquer link externo vai para o navegador. */
function protectNavigation(window) {
    const isApp = url => url.startsWith(ORIGIN + '/') || url.startsWith('file:')
    window.webContents.setWindowOpenHandler(({ url }) => {
        if (/^https?:/.test(url)) shell.openExternal(url)
        return { action: 'deny' }
    })
    window.webContents.on('will-navigate', (e, url) => {
        if (isApp(url)) return
        e.preventDefault()
        if (/^https?:/.test(url)) shell.openExternal(url)
    })
}

/** "Salvar informações" grava direto na pasta Downloads, como faria um navegador. */
function saveDownloadsToDownloadsFolder(window) {
    window.webContents.session.on('will-download', (_e, item) => {
        const dir = app.getPath('downloads')
        const { name, ext } = path.parse(item.getFilename())
        let target = path.join(dir, name + ext)
        for (let i = 1; fs.existsSync(target); i++) target = path.join(dir, `${name} (${i})${ext}`)
        item.setSavePath(target)
    })
}

function fail(message) {
    dialog.showErrorBox('Objetividade', message)
    quitting = true
    app.quit()
}

app.on('window-all-closed', () => app.quit())

// Ao fechar, pede ao servidor para encerrar com calma (fecha o banco direito).
app.on('will-quit', e => {
    quitting = true
    if (!server) return
    e.preventDefault()
    stopServer().then(() => app.quit())
})

/** Pede ao servidor para encerrar (fecha o banco) e espera; força após 10 s. */
function stopServer() {
    const proc = server
    if (!proc) return Promise.resolve()
    return new Promise(resolve => {
        const force = setTimeout(() => proc.kill(), 10_000)
        proc.once('exit', () => { clearTimeout(force); server = null; resolve() })
        try { proc.stdin.write('stop\n') } catch { proc.kill() }
    })
}

setupUpdates({ stopServer, beforeInstall: () => { quitting = true } })
