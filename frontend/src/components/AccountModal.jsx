import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../AuthContext'
import { api, downloadFile } from '../api'
import { useNavigate } from 'react-router-dom'
import AvatarCarousel from './AvatarCarousel'
import PasswordStrength from './PasswordStrength'
import PasswordInput from './PasswordInput'
import { isStrongPassword } from '../password'
import { ADD_AVATAR, prepareAvatarImage, UPLOADED_AVATAR } from '../avatars'
import { IS_DESKTOP } from '../features'
import UpdateSection from './UpdateSection'

export default function AccountModal({ open, onClose }) {
    const { user, updateUser } = useAuth()
    const navigate = useNavigate()
    const [name, setName] = useState('')
    const [avatar, setAvatar] = useState(null)
    const [email, setEmail] = useState('')
    const [emailPwd, setEmailPwd] = useState('')
    const [curPwd, setCurPwd] = useState('')
    const [newPwd, setNewPwd] = useState('')
    const [confirmPwd, setConfirmPwd] = useState('')
    const [busy, setBusy] = useState('')
    const [status, setStatus] = useState(null)
    const [wasOpen, setWasOpen] = useState(false)
    const [importFile, setImportFile] = useState(null)
    const fileInput = useRef(null)
    const photoInput = useRef(null)
    const [carouselKey, setCarouselKey] = useState(0)
    const [confirmDeletePhoto, setConfirmDeletePhoto] = useState(false)

    if (open !== wasOpen) {
        setWasOpen(open)
        if (open) {
            setName(user?.name ?? '')
            setAvatar(user?.avatar ?? null)
            setConfirmDeletePhoto(false)
            setEmail(user?.email ?? '')
            setEmailPwd('')
            setCurPwd('')
            setNewPwd('')
            setConfirmPwd('')
            setStatus(null)
            setImportFile(null)
        }
    }

    useEffect(() => {
        if (!open) return
        const onKey = e => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open, onClose])

    async function run(key, action, okText = 'Salvo com sucesso!') {
        setStatus(null)
        setBusy(key)

        try {
            await action()
            setStatus({ key, ok: true, text: okText })
        } catch (err) {
            setStatus({
                key,
                ok: false,
                text: err.message || 'Ocorreu um erro inesperado'
            })
        } finally {
            setBusy('')
        }
    }

    const saveAvatar = async () => {
        const data = await api('/auth/avatar', { method: 'PUT', body: { avatar } })
        updateUser(data)
    }

    const uploadPhoto = async e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        await run('avatar', async () => {
            let image
            try {
                image = await prepareAvatarImage(file)
            } catch {
                throw new Error('Não foi possível abrir essa imagem')
            }
            const data = await api('/auth/avatar/upload', { method: 'PUT', body: { image } })
            updateUser(data)
            setAvatar(UPLOADED_AVATAR)
            setCarouselKey(k => k + 1)
        })
    }

    const selectPhoto = file => {
        setAvatar(file)
        setConfirmDeletePhoto(false)
        setStatus(s => (s?.key === 'avatar' ? null : s))
    }

    const deletePhoto = async () => {
        if (!confirmDeletePhoto) {
            setConfirmDeletePhoto(true)
            return
        }
        setConfirmDeletePhoto(false)
        await run('avatar', async () => {
            const data = await api(`/auth/avatars/${encodeURIComponent(avatar)}`, { method: 'DELETE' })
            updateUser(data)
            setAvatar(data.avatar ?? null)
            setCarouselKey(k => k + 1)
        }, 'Foto excluída')
    }

    const saveName = async () => {
        const data = await api('/auth/profile', { method: 'PUT', body: { name: name.trim() } })
        updateUser(data)
    }

    const saveEmail = async () => {
        const data = await api('/auth/email', {
            method: 'PUT',
            body: { email: email.trim(), currentPassword: emailPwd },
        })
        updateUser(data)
        setEmail(data.email)
        setEmailPwd('')
    }

    const savePassword = async () => {
        await api('/auth/password', {
            method: 'PUT',
            body: { currentPassword: curPwd, newPassword: newPwd },
        })
        onClose()
        updateUser(null)
        navigate('/login', { replace: true, state: { notice: 'Senha alterada. Entre novamente com a nova senha.' } })
    }

    const exportData = async () => {
        await downloadFile('/data/export', 'objetividade-dados.json')
    }

    const pickImportFile = async e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        setStatus(null)
        try {
            const data = JSON.parse(await file.text())
            if (data?.app !== 'objetividade') throw new Error()
            setImportFile({ name: file.name, data })
        } catch {
            setImportFile(null)
            setStatus({ key: 'data', ok: false, text: 'Este arquivo não é um arquivo de dados do Objetividade' })
        }
    }

    const importData = async () => {
        await api('/data/import', { method: 'POST', body: importFile.data })
        setImportFile(null)
        setTimeout(() => window.location.reload(), 1200)
    }

    const message = key =>
        status?.key === key && status.text ? (
            <p className={`account-msg ${status.ok ? '' : 'is-error'}`}>{status.text}</p>
        ) : null

    const avatarChanged = avatar !== ADD_AVATAR && avatar !== (user?.avatar ?? null)
    const nameChanged = name.trim() && name.trim() !== user?.name
    const emailChanged = email.trim() && email.trim().toLowerCase() !== user?.email

    return (
        <div className={`task-overlay ${open ? 'is-open' : ''}`} onMouseDown={onClose}>
            <div className="task-modal" onMouseDown={e => e.stopPropagation()}>
                <h2>Configurações de conta</h2>

                <div className="task-modal-body">
                    <form
                        className="account-section account-avatar-section"
                        onSubmit={e => { e.preventDefault(); run('avatar', saveAvatar) }}
                    >
                        <span className="form-label">Foto de perfil</span>
                        {open && <AvatarCarousel key={carouselKey} user={user} value={avatar} onChange={selectPhoto} />}
                        <div className="account-avatar-actions">
                            {avatar === ADD_AVATAR ? (
                                <>
                                    <button
                                        type="button"
                                        className="task-btn is-primary"
                                        disabled={busy === 'avatar'}
                                        onClick={() => photoInput.current?.click()}
                                    >
                                        Enviar foto
                                    </button>
                                    <input
                                        ref={photoInput}
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
                                        hidden
                                        onChange={uploadPhoto}
                                    />
                                </>
                            ) : (
                                <>
                                    <button
                                        type="submit"
                                        className="task-btn is-primary"
                                        disabled={!avatarChanged || busy === 'avatar'}
                                    >
                                        Salvar
                                    </button>
                                    {avatar && (
                                        <button
                                            type="button"
                                            className={`task-btn is-danger ${confirmDeletePhoto ? 'is-confirming' : ''}`}
                                            disabled={busy === 'avatar'}
                                            onClick={deletePhoto}
                                            aria-label={confirmDeletePhoto ? 'Confirmar exclusão' : 'Excluir foto'}
                                            title="Excluir foto"
                                        >
                                            <span className="task-trash" aria-hidden="true">
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                                     strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M3 6h18" />
                                                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                                    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                                    <path d="M10 11v6M14 11v6" />
                                                </svg>
                                            </span>
                                            <span className="task-confirm-text">Tem certeza?</span>
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                        {message('avatar')}
                    </form>

                    <form
                        className="account-section"
                        onSubmit={e => { e.preventDefault(); run('name', saveName) }}
                    >
                        <label className="form-label" htmlFor="acc-name">Nome de usuário</label>
                        <div className="account-row">
                            <input
                                id="acc-name"
                                className="form-input"
                                value={name}
                                maxLength={100}
                                autoComplete="off"
                                onChange={e => setName(e.target.value)}
                            />
                            <button
                                type="submit"
                                className="task-btn is-primary"
                                disabled={!nameChanged || busy === 'name'}
                            >
                                Salvar
                            </button>
                        </div>
                        {message('name')}
                    </form>

                    <form
                        className="account-section"
                        onSubmit={e => { e.preventDefault(); run('email', saveEmail) }}
                    >
                        <label className="form-label" htmlFor="acc-email">E-mail</label>
                        <input
                            id="acc-email"
                            className="form-input"
                            type="email"
                            value={email}
                            autoComplete="off"
                            onChange={e => setEmail(e.target.value)}
                        />
                        {emailChanged && (
                            <div className="account-row task-fade">
                                <input
                                    className="form-input"
                                    type="password"
                                    placeholder="Senha atual"
                                    value={emailPwd}
                                    autoComplete="off"
                                    onChange={e => setEmailPwd(e.target.value)}
                                />
                                <button
                                    type="submit"
                                    className="task-btn is-primary"
                                    disabled={!emailPwd || busy === 'email'}
                                >
                                    Salvar
                                </button>
                            </div>
                        )}
                        {message('email')}
                    </form>

                    <form
                        className="account-section"
                        onSubmit={e => { e.preventDefault(); run('password', savePassword) }}
                    >
                        <span className="form-label">Senha</span>
                        <input
                            type="email"
                            name="username"
                            autoComplete="username"
                            value={user?.email ?? ''}
                            readOnly
                            hidden
                        />
                        <label className="account-sublabel" htmlFor="acc-cur-pwd">
                            Senha atual <span>(a que você usa hoje para entrar)</span>
                        </label>
                        <PasswordInput
                            id="acc-cur-pwd"
                            placeholder="Senha atual"
                            value={curPwd}
                            autoComplete="current-password"
                            onChange={e => setCurPwd(e.target.value)}
                        />

                        <label className="account-sublabel" htmlFor="acc-new-pwd">Nova senha</label>
                        <PasswordInput
                            id="acc-new-pwd"
                            placeholder="Nova senha"
                            value={newPwd}
                            autoComplete="new-password"
                            onChange={e => setNewPwd(e.target.value)}
                        />
                        <PasswordStrength password={newPwd} />

                        <label className="account-sublabel" htmlFor="acc-confirm-pwd">Confirme a nova senha</label>
                        <div className="account-row">
                            <PasswordInput
                                id="acc-confirm-pwd"
                                placeholder="Repita a nova senha"
                                value={confirmPwd}
                                autoComplete="new-password"
                                onChange={e => setConfirmPwd(e.target.value)}
                            />
                            <button
                                type="submit"
                                className="task-btn is-primary"
                                disabled={!curPwd || !isStrongPassword(newPwd) || newPwd !== confirmPwd || busy === 'password'}
                            >
                                Salvar
                            </button>
                        </div>
                        {confirmPwd && newPwd !== confirmPwd && (
                            <p className="account-msg is-error">As senhas não coincidem</p>
                        )}
                        {message('password')}
                    </form>

                    <section className="account-section">
                        <span className="form-label">Dados</span>
                        <div className="account-row">
                            <button
                                type="button"
                                className="task-btn is-primary"
                                disabled={busy === 'data'}
                                onClick={() => run('data', exportData, 'Arquivo salvo na pasta de downloads')}
                            >
                                Salvar informações
                            </button>
                            <button
                                type="button"
                                className="task-btn account-outline"
                                disabled={busy === 'data'}
                                onClick={() => fileInput.current?.click()}
                            >
                                Importar dados
                            </button>
                            <input
                                ref={fileInput}
                                type="file"
                                accept=".json,application/json"
                                hidden
                                onChange={pickImportFile}
                            />
                        </div>
                        {importFile && (
                            <div className="account-import task-fade">
                                <p className="account-msg is-error">
                                    Importar <strong>{importFile.name}</strong> vai substituir todos os seus dados atuais.
                                </p>
                                <div className="account-row">
                                    <button type="button" className="task-btn" onClick={() => setImportFile(null)}>
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        className="task-btn is-primary"
                                        disabled={busy === 'data'}
                                        onClick={() => run('data', importData, 'Dados importados! Recarregando…')}
                                    >
                                        Substituir e importar
                                    </button>
                                </div>
                            </div>
                        )}
                        {message('data')}
                    </section>

                    {IS_DESKTOP && open && <UpdateSection />}
                </div>

                <div className="task-actions">
                    <button type="button" className="task-btn" onClick={onClose}>Fechar</button>
                </div>
            </div>
        </div>
    )
}