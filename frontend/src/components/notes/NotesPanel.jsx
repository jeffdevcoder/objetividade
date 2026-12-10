import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { NOTE_EMOJI_GROUPS, NOTE_EMOJI_PLACEHOLDER } from '../../emojis'
import { countdown, daysUntil, formatDate } from '../../notes'
import EmojiPicker from '../EmojiPicker'
import NoteModal from './NoteModal'
import DragGrip from '../DragGrip'
import useDragReorder from '../../useDragReorder'
import { playCheck } from '../../sound'
import '../../styles/notes.css'

const sortNotes = list => [...list].sort((a, b) => {
    if (!a.doneOn !== !b.doneOn) return a.doneOn ? 1 : -1
    if (a.position !== b.position) return a.position - b.position
    if (a.date && b.date) return a.date.localeCompare(b.date) || b.id - a.id
    if (a.date) return -1
    if (b.date) return 1
    return b.id - a.id
})

export default function NotesPanel() {
    const [notes, setNotes] = useState([])
    const [loaded, setLoaded] = useState(false)
    const [error, setError] = useState('')
    const [modal, setModal] = useState({ open: false, note: null })
    const [emojiFor, setEmojiFor] = useState(null)
    const closeModal = useCallback(() => setModal(m => ({ ...m, open: false })), [])
    const closeEmoji = useCallback(() => setEmojiFor(null), [])

    const pending = useMemo(() => notes.filter(n => !n.doneOn), [notes])
    const done = useMemo(() => notes.filter(n => n.doneOn), [notes])
    const commitOrder = ids =>
        api('/notes/reorder', { method: 'PUT', body: { ids } }).catch(err => setError(err.message))
    // Cada lista reordena só o seu grupo, mantendo o outro intacto.
    const setGroup = isDone => update => setNotes(all => {
        const mine = all.filter(n => !n.doneOn === !isDone)
        const rest = all.filter(n => !n.doneOn !== !isDone)
        const next = typeof update === 'function' ? update(mine) : update
        return isDone ? [...rest, ...next] : [...next, ...rest]
    })
    const [showDone, setShowDone] = useState(false)
    const shown = showDone ? done : pending
    const { listRef, dragId, startDrag } = useDragReorder(shown, setGroup(showDone), commitOrder)

    useEffect(() => {
        let ignore = false
        api('/notes')
            .then(list => { if (!ignore) { setNotes(list); setError('') } })
            .catch(err => { if (!ignore) setError(err.message) })
            .finally(() => { if (!ignore) setLoaded(true) })
        return () => { ignore = true }
    }, [])

    function handleDeleted(id) {
        setNotes(list => list.filter(n => n.id !== id))
    }

    const replace = saved => setNotes(list => sortNotes([...list.filter(n => n.id !== saved.id), saved]))

    async function toggleDone(note) {
        const markDone = !note.doneOn
        if (markDone) playCheck()
        replace({ ...note, doneOn: markDone ? new Date().toLocaleDateString('sv') : null, position: 0 })
        try {
            replace(await api(`/notes/${note.id}/done`, { method: 'PATCH', body: { done: markDone } }))
        } catch (err) {
            replace(note)
            setError(err.message)
        }
    }

    async function saveEmoji(note, emoji) {
        const old = note.emoji
        const set = value => setNotes(list => list.map(n => (n.id === note.id ? { ...n, emoji: value } : n)))
        set(emoji)
        setEmojiFor(null)
        try {
            await api(`/notes/${note.id}/emoji`, { method: 'PATCH', body: { emoji } })
        } catch (err) {
            set(old)
            setError(err.message)
        }
    }

    function renderNote(note) {
        const isDone = Boolean(note.doneOn)
        const days = note.date && !isDone ? daysUntil(note.date) : null
        const state = isDone ? 'is-done' : days === null ? '' : days < 0 ? 'is-past' : days <= 3 ? 'is-soon' : ''
        return (
            <li
                key={note.id}
                data-drag-id={note.id}
                className={`task-item note-item ${state} ${dragId === note.id ? 'is-dragging' : ''}`}
            >
                <DragGrip onPointerDown={e => startDrag(e, note.id)} />

                <input
                    className="task-check"
                    type="checkbox"
                    checked={isDone}
                    onChange={() => toggleDone(note)}
                    aria-label={isDone
                        ? `Desmarcar "${note.title}" como colocada em prática`
                        : `Marcar "${note.title}" como colocada em prática`}
                    title={isDone ? 'Voltar para Minhas ideias' : 'Coloquei em prática'}
                />

                <div className="task-emoji-anchor">
                    <button
                        type="button"
                        className="task-emoji"
                        aria-label={note.emoji ? 'Trocar emoji' : 'Escolher emoji'}
                        title={note.emoji ? 'Trocar emoji' : 'Escolher emoji'}
                        aria-haspopup="dialog"
                        aria-expanded={emojiFor === note.id}
                        onClick={() => setEmojiFor(id => (id === note.id ? null : note.id))}
                    >
                        <span className={note.emoji ? '' : 'emoji-empty'}>
                            {note.emoji || NOTE_EMOJI_PLACEHOLDER}
                        </span>
                    </button>

                    {emojiFor === note.id && (
                        <EmojiPicker
                            groups={NOTE_EMOJI_GROUPS}
                            value={note.emoji}
                            onSave={e => saveEmoji(note, e)}
                            onClose={closeEmoji}
                        />
                    )}
                </div>

                <button
                    type="button"
                    className="task-body"
                    onClick={() => setModal({ open: true, note })}
                >
                    <span className="task-text">
                        <span className="task-title">{note.title}</span>
                        {note.description && (
                            <small className="task-desc note-desc">{note.description}</small>
                        )}
                    </span>
                </button>

                {isDone ? (
                    <button
                        type="button"
                        className="note-when"
                        title={`Colocada em prática em ${formatDate(note.doneOn)}`}
                        onClick={() => setModal({ open: true, note })}
                    >
                        <span className="note-count">Na prática ✅</span>
                        <span className="note-day">em {formatDate(note.doneOn)}</span>
                    </button>
                ) : note.date && (
                    <button
                        type="button"
                        className="note-when"
                        title={formatDate(note.date)}
                        onClick={() => setModal({ open: true, note })}
                    >
                        <span className="note-count">{countdown(note.date)}</span>
                        <span className="note-day">{formatDate(note.date)}</span>
                    </button>
                )}
            </li>
        )
    }

    return (
        <section className="dashboard-panel">
            <div className="panel-header">
                <div>
                    <div className="note-views" role="tablist" aria-label="Ideias">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={!showDone}
                            className={`note-view ${showDone ? '' : 'is-active'}`}
                            onClick={() => setShowDone(false)}
                        >
                            Minhas ideias
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={showDone}
                            className={`note-view ${showDone ? 'is-active' : ''}`}
                            onClick={() => setShowDone(true)}
                        >
                            Colocadas em prática
                        </button>
                    </div>
                    <p className="panel-description">
                        {shown.length === 1 ? '1 ideia' : `${shown.length} ideias`}
                    </p>
                </div>

                <button
                    className="task-add"
                    type="button"
                    onClick={() => setModal({ open: true, note: null })}
                    aria-label="Nova ideia"
                >
                    <span className="task-add-icon">+</span>
                    <span className="task-add-text"> Nova ideia</span>
                </button>
            </div>

            {error && <p className="task-error">{error}</p>}

            {shown.length > 0 ? (
                <ul className="task-list note-list" ref={listRef}>
                    {shown.map(renderNote)}
                </ul>
            ) : (
                loaded && !error && (
                    <p className="note-empty">
                        {showDone
                            ? 'Nenhuma ideia colocada em prática ainda. Marque a caixinha quando tirar uma do papel.'
                            : done.length > 0
                                ? 'Todas as suas ideias já foram colocadas em prática. Que tal uma nova?'
                                : 'Nenhuma ideia ainda. Que tal começar com “+ Nova ideia”?'}
                    </p>
                )
            )}

            <NoteModal
                open={modal.open}
                note={modal.note}
                onClose={closeModal}
                onSaved={replace}
                onDeleted={handleDeleted}
            />
        </section>
    )
}
