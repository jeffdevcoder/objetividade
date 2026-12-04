// No programa desktop (Electron) o preload define window.objetividadeDesktop.
export const IS_DESKTOP = Boolean(window.objetividadeDesktop?.isDesktop)

// Recursos que dependem de e-mail (recuperar senha) não existem no programa desktop, que é offline.
export const EMAIL_FEATURES = !IS_DESKTOP
