import { useEffect, useState } from 'react'
import { api, downloadFile } from '../api'

/**
 * "Salvar informações" e "Importar dados" (menu do perfil).
 * request: { kind: 'export' } | { kind: 'import', name, data } | { kind: 'invalid' } | null
 */
export default function DataModal({ request, onClose }) {
    const [state, setState] = useState(null)
    const [current, setCurrent] = useState(null)
    // Mantém o último pedido enquanto a janela some (animação de saída).
    const [shown, setShown] = useState(null)

    if (request !== current) {
        setCurrent(request)
        if (request) {
            setShown(request)
            setState(request.kind === 'export' ? 'saving' : request.kind === 'invalid' ? 'invalid' : 'confirm')
        }
    }

    useEffect(() => {
        if (request?.kind !== 'export') return
        let active = true
        downloadFile('/data/export', 'objetividade-dados.json')
            .then(() => active && setState('saved'))
            .catch(() => active && setState('error'))
        return () => { active = false }
    }, [request])

    const busy = state === 'saving' || state === 'importing' || state === 'imported'
    const open = Boolean(request)

    useEffect(() => {
        if (!open || busy) return
        const onKey = e => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open, busy, onClose])

    async function confirmImport() {
        setState('importing')
        try {
            await api('/data/import', { method: 'POST', body: shown.data })
            setState('imported')
            setTimeout(() => window.location.reload(), 1200)
        } catch (err) {
            setState({ error: err.message || 'Não foi possível importar o arquivo.' })
        }
    }

    const isImport = shown?.kind === 'import'
    const error = typeof state === 'object' && state?.error

    const text = {
        saving: 'Salvando…',
        saved: 'Arquivo salvo na pasta de downloads.',
        error: 'Não foi possível salvar o arquivo.',
        invalid: 'Este arquivo não é um arquivo de dados do Objetividade.',
        importing: 'Importando…',
        imported: 'Dados importados! Recarregando…',
    }[state] ?? error

    return (
        <div className={`task-overlay ${open ? 'is-open' : ''}`} onMouseDown={() => !busy && onClose()}>
            <div className="task-modal menu-modal" onMouseDown={e => e.stopPropagation()}>
                <h2>{shown?.kind === 'export' ? 'Salvar informações' : 'Importar dados'}</h2>

                {isImport && (state === 'confirm' || error) && (
                    <p className="menu-modal-text">
                        Importar <strong>{shown.name}</strong> vai substituir todos os seus dados atuais.
                    </p>
                )}
                {text && (
                    <p className={`menu-modal-status ${['error', 'invalid'].includes(state) || error ? 'is-error' : ''}`}
                       role="status">
                        {text}
                    </p>
                )}

                <div className="task-actions">
                    {isImport && (state === 'confirm' || error) ? (
                        <>
                            <button type="button" className="task-btn" onClick={onClose}>Cancelar</button>
                            <button type="button" className="task-btn is-primary" onClick={confirmImport}>
                                Substituir e importar
                            </button>
                        </>
                    ) : (
                        <button type="button" className="task-btn" disabled={busy} onClick={onClose}>Fechar</button>
                    )}
                </div>
            </div>
        </div>
    )
}
