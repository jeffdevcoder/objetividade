import { useEffect, useState } from 'react'

const desktop = window.objetividadeDesktop

/**
 * "Verificar se há atualização" (botão no topo, só no programa desktop). Abre já verificando
 * nas releases do GitHub; só baixa se o usuário pedir. É a única parte do programa que usa a internet.
 */
export default function UpdateModal({ open, onClose }) {
    const [version, setVersion] = useState('')
    const [state, setState] = useState(null)
    const [wasOpen, setWasOpen] = useState(false)

    useEffect(() => {
        desktop.version().then(setVersion)
        return desktop.onUpdateProgress(p => setState(p))
    }, [])

    if (open !== wasOpen) {
        setWasOpen(open)
        if (open) setState({ phase: 'checking' })
    }

    function handle(result) {
        if (result.status === 'latest') setState({ phase: 'latest' })
        else if (result.status === 'available') setState({ phase: 'available', version: result.version })
        else if (result.status === 'installing') setState({ phase: 'install', version: result.version })
        else if (result.status === 'dev') setState({ phase: 'error', text: 'Disponível só no programa instalado.' })
        else if (result.status === 'error') setState({ phase: 'error' })
    }

    useEffect(() => {
        if (!open) return
        let active = true
        desktop.checkUpdate().then(result => active && handle(result))
        return () => { active = false }
    }, [open])

    function install() {
        setState(s => ({ phase: 'download', percent: 0, version: s.version }))
        desktop.installUpdate().then(handle)
    }

    const busy = ['checking', 'download', 'install'].includes(state?.phase)

    useEffect(() => {
        if (!open || busy) return
        const onKey = e => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open, busy, onClose])

    const text = {
        checking: 'Verificando…',
        latest: 'Você já está na versão mais recente.',
        available: `A versão ${state?.version} está disponível.`,
        download: `Baixando a versão ${state?.version ?? 'nova'}… ${state?.percent ?? 0}%`,
        install: 'Instalando… o Objetividade vai reiniciar. Se o sistema pedir, digite sua senha.',
        error: state?.text ?? 'Não foi possível verificar agora. Confira sua conexão com a internet.',
    }[state?.phase]

    return (
        <div className={`task-overlay ${open ? 'is-open' : ''}`} onMouseDown={() => !busy && onClose()}>
            <div className="task-modal menu-modal" onMouseDown={e => e.stopPropagation()}>
                <h2>Atualização</h2>
                <p className="menu-modal-text">Versão instalada: {version}</p>
                {text && (
                    <p className={`menu-modal-status ${state.phase === 'error' ? 'is-error' : ''}`} role="status">
                        {text}
                    </p>
                )}
                {state?.phase === 'download' && (
                    <div className="menu-modal-bar"><span style={{ width: `${state.percent ?? 0}%` }} /></div>
                )}
                <div className="task-actions">
                    <button type="button" className="task-btn" disabled={busy} onClick={onClose}>
                        {state?.phase === 'available' ? 'Agora não' : 'Fechar'}
                    </button>
                    {state?.phase === 'available' && (
                        <button type="button" className="task-btn is-primary" onClick={install}>
                            Baixar e instalar
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
