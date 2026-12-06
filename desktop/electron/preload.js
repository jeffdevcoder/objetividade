// Avisa ao frontend que ele está rodando no programa desktop e expõe a atualização.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('objetividadeDesktop', {
    isDesktop: true,
    version: () => ipcRenderer.invoke('app:version'),
    checkUpdate: () => ipcRenderer.invoke('update:check'),
    installUpdate: () => ipcRenderer.invoke('update:install'),
    onUpdateProgress: callback => {
        const listener = (_event, data) => callback(data)
        ipcRenderer.on('update:progress', listener)
        return () => ipcRenderer.removeListener('update:progress', listener)
    },
})
