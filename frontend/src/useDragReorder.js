import { useEffect, useLayoutEffect, useRef, useState } from 'react'

// Drag-to-reorder for a <ul ref={listRef}> whose <li>s carry data-drag-id.
// Mirrors the task list behaviour: the dragged row follows the pointer and
// neighbours slide out of the way (FLIP). onCommit receives the final order.
export default function useDragReorder(items, setItems, onCommit, canSwap = () => true) {
    const listRef = useRef(null)
    const [dragId, setDragId] = useState(null)
    const prevTops = useRef(new Map())
    const swapping = useRef(false)
    const grab = useRef(0)
    const lastY = useRef(0)

    function rows() {
        return listRef.current ? [...listRef.current.querySelectorAll(':scope > [data-drag-id]')] : []
    }

    function placeDragged() {
        const list = listRef.current
        if (!list || dragId === null) return
        const el = rows().find(r => r.dataset.dragId === String(dragId))
        if (!el) return
        const y = lastY.current - list.getBoundingClientRect().top + list.scrollTop
        el.style.transform = `translateY(${y - grab.current - el.offsetTop}px) scale(1.015)`
    }

    function recordTops() {
        rows().forEach(el => prevTops.current.set(el.dataset.dragId, el.offsetTop))
    }

    useLayoutEffect(() => {
        if (!listRef.current) return
        swapping.current = false
        placeDragged()

        rows().forEach(el => {
            const id = el.dataset.dragId
            const top = el.offsetTop
            const prev = prevTops.current.get(id)
            if (prev !== undefined && prev !== top && id !== String(dragId)) {
                el.animate(
                    [{ transform: `translateY(${prev - top}px)` }, { transform: 'none' }],
                    { duration: 200, easing: 'ease' }
                )
            }
            prevTops.current.set(id, top)
        })
    }, [items]) // eslint-disable-line react-hooks/exhaustive-deps

    function startDrag(e, id) {
        e.preventDefault()
        const list = listRef.current
        const li = e.currentTarget.closest('[data-drag-id]')
        const y = e.clientY - list.getBoundingClientRect().top + list.scrollTop
        grab.current = y - li.offsetTop
        lastY.current = e.clientY
        recordTops()
        setDragId(id)
    }

    function moveDrag(clientY) {
        lastY.current = clientY
        placeDragged()
        if (swapping.current) return
        const list = listRef.current
        if (!list) return

        const y = clientY - list.getBoundingClientRect().top + list.scrollTop
        const els = rows()
        const from = items.findIndex(t => t.id === dragId)
        if (from < 0) return

        let to = from
        if (from < items.length - 1) {
            const next = els[from + 1]
            if (y > next.offsetTop + next.offsetHeight / 2) to = from + 1
        }
        if (to === from && from > 0) {
            const prev = els[from - 1]
            if (y < prev.offsetTop + prev.offsetHeight / 2) to = from - 1
        }
        if (to === from || !canSwap(items[from], items[to])) return

        swapping.current = true
        setItems(list => {
            const next = [...list]
            const [item] = next.splice(from, 1)
            next.splice(to, 0, item)
            return next.map((t, i) => ({ ...t, position: i + 1 }))
        })
    }

    function endDrag() {
        if (dragId === null) return
        const el = rows().find(r => r.dataset.dragId === String(dragId))
        if (el) el.style.transform = ''
        setDragId(null)
        onCommit(items.map(t => t.id))
    }

    useEffect(() => {
        if (dragId === null) return
        const onMove = e => moveDrag(e.clientY)
        const onUp = () => endDrag()
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
        return () => {
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
            window.removeEventListener('pointercancel', onUp)
        }
    })

    return { listRef, dragId, startDrag }
}
