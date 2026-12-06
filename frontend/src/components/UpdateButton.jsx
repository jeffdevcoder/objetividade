import { useState } from 'react'
import UpdateModal from './UpdateModal'
import { IS_DESKTOP } from '../features'

/** Botão do topo que abre a verificação de atualização (só no programa desktop). */
export default function UpdateButton() {
    const [open, setOpen] = useState(false)
    if (!IS_DESKTOP) return null

    return (
        <>
            <button type="button" className="update-trigger" title="Verificar se há atualização" onClick={() => setOpen(true)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                     strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 12a9 9 0 1 1-2.6-6.4" />
                    <path d="M21 3v6h-6" />
                </svg>
                <span>Verificar se há atualização</span>
            </button>
            <UpdateModal open={open} onClose={() => setOpen(false)} />
        </>
    )
}
