export default function DragGrip({ onPointerDown }) {
    return (
        <button
            type="button"
            className="task-grip"
            aria-label="Arrastar para reordenar"
            title="Arrastar"
            onPointerDown={onPointerDown}
        >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" />
                <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
                <circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
            </svg>
        </button>
    )
}
