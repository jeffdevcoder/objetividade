// Avisa ao frontend que ele está rodando no programa desktop (offline).
const { contextBridge } = require('electron')

contextBridge.exposeInMainWorld('objetividadeDesktop', { isDesktop: true })
