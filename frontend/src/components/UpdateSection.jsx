import { useEffect, useState } from 'react'

const desktop = window.objetividadeDesktop

/** "Verificar atualização" — só no programa desktop; é a única parte que usa a internet. */
export default function UpdateSection() {
    const [version, setVersion] = useState('')
    const [state, setState] = useState(null)

    useEffect(() => {
        desktop.version().then(setVersion)
        return desktop.onUpdateProgress(p => setState(p))
    }, [])

    async function check() {
        setState({ phase: 'checking' })
        const result = await desktop.runUpdate()
        if (result.status === 'latest') setState({ phase: 'latest' })
        else if (result.status === 'installing') setState({ phase: 'install', version: result.version })
        else if (result.status === 'dev') setState({ phase: 'error', text: 'Disponível só no programa instalado.' })
        else if (result.status === 'error') setState({ phase: 'error' })
    }

    const busy = ['checking', 'download', 'install'].includes(state?.phase)

    const text = {
        checking: 'Verificando…',
        latest: 'Você já está na versão mais recente.',
        download: `Baixando a versão ${state?.version ?? 'nova'}… ${state?.percent ?? 0}%`,
        install: 'Instalando… o Objetividade vai reiniciar. Se o sistema pedir, digite sua senha.',
        error: state?.text ?? 'Não foi possível verificar agora. Confira sua conexão com a internet.',
    }[state?.phase]

    return (
        <section className="account-section">
            <span className="form-label">Atualização</span>
            <div className="account-row account-update-row">
                <span className="account-version">Versão {version}</span>
                <button type="button" className="task-btn account-outline" disabled={busy} onClick={check}>
                    Verificar atualização
                </button>
            </div>
            {text && (
                <p className={`account-msg ${state.phase === 'error' ? 'is-error' : ''}`} role="status">{text}</p>
            )}
        </section>
    )
}
