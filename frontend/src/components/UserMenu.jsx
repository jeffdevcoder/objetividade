import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import AccountModal from './AccountModal'
import Avatar from './Avatar'
import DataModal from './DataModal'

export default function UserMenu() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()
    const [open, setOpen] = useState(false)
    const [account, setAccount] = useState(false)
    const [data, setData] = useState(null)
    const importInput = useRef(null)

    useEffect(() => {
        if (!open) return
        const onKey = e => {
            if (e.key === 'Escape') setOpen(false)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open])

    async function pickImportFile(e) {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        try {
            const parsed = JSON.parse(await file.text())
            if (parsed?.app !== 'objetividade') throw new Error()
            setData({ kind: 'import', name: file.name, data: parsed })
        } catch {
            setData({ kind: 'invalid' })
        }
    }

    async function handleLogout() {
        setOpen(false)
        await logout()
        navigate('/login')
    }

    return (
        <div className="user-menu">
            <button
                type="button"
                className="user-trigger"
                onClick={() => setOpen(o => !o)}
                aria-haspopup="menu"
                aria-expanded={open}
            >
                <Avatar user={user} className="user-avatar" />
                <span className="user-name">{user?.name}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                     strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                </svg>
            </button>

            {open && (
                <>
                    <div className="calendar-backdrop" onMouseDown={() => setOpen(false)} />

                    <div className="user-pop" role="menu">
                        <button
                            type="button"
                            role="menuitem"
                            className="user-pop-item"
                            onClick={() => {
                                setOpen(false)
                                navigate('/profile')
                            }}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M3 3v18h18" />
                                <path d="M7 15l4-4 3 3 5-6" />
                            </svg>
                            Perfil
                        </button>

                        <button
                            type="button"
                            role="menuitem"
                            className="user-pop-item"
                            onClick={() => {
                                setOpen(false)
                                setAccount(true)
                            }}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <circle cx="12" cy="12" r="3" />
                                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
                            </svg>
                            Configurações de conta
                        </button>

                        <button
                            type="button"
                            role="menuitem"
                            className="user-pop-item"
                            onClick={() => {
                                setOpen(false)
                                setData({ kind: 'export' })
                            }}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M12 3v12" />
                                <path d="M7 10l5 5 5-5" />
                                <path d="M5 21h14" />
                            </svg>
                            Salvar informações
                        </button>

                        <button
                            type="button"
                            role="menuitem"
                            className="user-pop-item"
                            onClick={() => {
                                setOpen(false)
                                importInput.current?.click()
                            }}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M12 15V3" />
                                <path d="M7 8l5-5 5 5" />
                                <path d="M5 21h14" />
                            </svg>
                            Importar dados
                        </button>

                        <div className="user-pop-sep" />

                        <button type="button" role="menuitem" className="user-pop-item" onClick={handleLogout}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                <path d="M16 17l5-5-5-5" />
                                <path d="M21 12H9" />
                            </svg>
                            Sair
                        </button>
                    </div>
                </>
            )}

            <input
                ref={importInput}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={pickImportFile}
            />
            <AccountModal open={account} onClose={() => setAccount(false)} />
            <DataModal request={data} onClose={() => setData(null)} />
        </div>
    )
}