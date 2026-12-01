import { useLayoutEffect, useRef } from 'react'

// Single-line value that wraps visually: a textarea that grows with its text
// and never accepts line breaks.
export default function SubtopicInput({ value, onChange, ...props }) {
    const ref = useRef(null)

    useLayoutEffect(() => {
        const el = ref.current
        if (!el) return
        el.style.height = 'auto'
        el.style.height = `${el.scrollHeight}px`
    }, [value])

    return (
        <textarea
            {...props}
            ref={ref}
            rows={1}
            className="task-sub-input"
            value={value}
            onChange={e => onChange(e.target.value.replace(/[\r\n]+/g, ' '))}
            onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }}
        />
    )
}
