import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import './ModalOverlay.css'

// Portals keep fixed dialogs independent from animated/transformed page sections.
export function ModalOverlay({ className, onDismiss, children }) {
    const overlayRef = useRef(null)
    const dismissRef = useRef(onDismiss)
    dismissRef.current = onDismiss

    useEffect(() => {
        const previousFocus = document.activeElement
        const previousOverflow = document.body.style.overflow
        const previousPadding = document.body.style.paddingRight
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
        const padding = parseFloat(getComputedStyle(document.body).paddingRight) || 0
        document.body.style.overflow = 'hidden'
        if (scrollbarWidth > 0) document.body.style.paddingRight = `${padding + scrollbarWidth}px`

        const dialog = overlayRef.current.querySelector('[role="dialog"]')
        if (!dialog.contains(document.activeElement)) dialog.focus()
        const handleKey = (event) => {
            if (event.key === 'Escape' && dismissRef.current) {
                event.preventDefault()
                dismissRef.current()
            }
            if (event.key !== 'Tab') return
            const focusable = [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]')]
                .filter(element => element.getClientRects().length > 0)
            const first = focusable[0], last = focusable.at(-1)
            if (!first) { event.preventDefault(); dialog.focus(); return }
            if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
                event.preventDefault(); last.focus()
            } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog)) {
                event.preventDefault(); first.focus()
            }
        }
        overlayRef.current.addEventListener('keydown', handleKey)
        const overlay = overlayRef.current
        return () => {
            overlay.removeEventListener('keydown', handleKey)
            document.body.style.overflow = previousOverflow
            document.body.style.paddingRight = previousPadding
            if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
        }
    }, [])

    return createPortal(<div ref={overlayRef} className={`modal-overlay ${className}`}>{children}</div>, document.body)
}
