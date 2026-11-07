import { useEffect, useLayoutEffect, useRef, useState, useId } from 'react'
import { createPortal } from 'react-dom'
import { Camera, Palette, Shirt, X, ArrowRight, ArrowLeft } from 'lucide-react'
import './TutorialOverlay.css'
import { placeTutorial } from '../utils/tutorialPosition'

const captureSteps = [
    { target: 'sidebar-toggle-group', icon: Camera, title: 'Elige cómo comenzar', text: 'Selecciona «Subir Imagen» o «Usar Cámara» en este menú. Puedes cambiar de método antes de recibir tu resultado.' },
    { target: 'capture-workspace', icon: Camera, title: 'Prepara tu fotografía', text: 'Busca luz natural, mira al frente y evita filtros o lentes oscuros. Captura una foto o selecciona un archivo: el análisis comenzará automáticamente.' },
    { target: 'capture-workspace', icon: Palette, title: 'Descubre tu armonía', text: 'Al terminar, aparecerán tu estación y tu paleta. La página tomará sus colores y podrás seleccionar cada tono para probarlo sobre tu fotografía.' },
]
const resultSteps = [
    { target: 'recommended-palette', icon: Palette, title: 'Prueba tus colores', text: 'Selecciona un tono de tu paleta para verlo sobre tu fotografía. También puedes copiar su código HEX para usarlo después.' },
    { target: 'analysis-photo', icon: Shirt, title: 'Observa la diferencia', text: 'La fotografía permanece junto a tu informe. El drapeado cambia con cada tono que seleccionas para que puedas comparar su efecto.' },
    { target: 'report-actions', icon: Palette, title: 'Guarda tu informe', text: 'Descarga tu reporte PDF, retoma una foto o finaliza y comparte tu valoración desde estos botones.' },
]

export function TutorialOverlay({ hasRecommendation = false, onClose }) {
    const [stepIndex, setStepIndex] = useState(0)
    const [layout, setLayout] = useState(null)
    const cardRef = useRef(null)
    const closeRef = useRef(onClose)
    closeRef.current = onClose
    const maskId = useId().replace(/:/g, '')
    const steps = hasRecommendation ? resultSteps : captureSteps
    const step = steps[stepIndex]
    const Icon = step.icon

    useEffect(() => {
        const previousFocus = document.activeElement
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'

        const handleKey = (event) => {
            if (event.key === 'Escape') closeRef.current()
            if (event.key !== 'Tab') return
            const buttons = [...cardRef.current.querySelectorAll('button:not(:disabled)')]
            const first = buttons[0], last = buttons.at(-1)
            if (event.shiftKey && (document.activeElement === first || document.activeElement === cardRef.current)) {
                event.preventDefault(); last?.focus()
            } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === cardRef.current)) {
                event.preventDefault(); first?.focus()
            }
        }
        window.addEventListener('keydown', handleKey)
        return () => {
            document.body.style.overflow = previousOverflow
            window.removeEventListener('keydown', handleKey)
            if (previousFocus?.isConnected) previousFocus.focus()
        }
    }, [])

    const ready = Boolean(layout)
    useEffect(() => { if (ready) cardRef.current?.focus() }, [ready])

    useLayoutEffect(() => {
        const target = document.getElementById(step.target)
        // Show the actual current control rather than a recording of a previous UI.
        target?.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' })
        const measure = () => {
            setLayout(placeTutorial(target?.getBoundingClientRect(), window.innerWidth, window.innerHeight, cardRef.current?.getBoundingClientRect().height || 280))
        }
        measure()
        const observer = new ResizeObserver(measure)
        if (target) observer.observe(target)
        if (cardRef.current) observer.observe(cardRef.current)
        window.addEventListener('resize', measure)
        window.addEventListener('scroll', measure, true)
        // Track the short entrance animation of the capture/results workspace.
        const interval = setInterval(measure, 50)
        const timeout = setTimeout(() => clearInterval(interval), 650)
        return () => {
            observer.disconnect(); clearInterval(interval); clearTimeout(timeout)
            window.removeEventListener('resize', measure)
            window.removeEventListener('scroll', measure, true)
        }
    }, [step.target, stepIndex])

    return createPortal(
        <div className="tutorial-container">
            {layout && <svg className="tutorial-shade" width="100%" height="100%" aria-hidden="true">
                <defs><mask id={maskId}><rect width="100%" height="100%" fill="white" />{layout.hole && <rect x={layout.hole.x} y={layout.hole.y} width={Math.max(0, layout.hole.right - layout.hole.x)} height={Math.max(0, layout.hole.bottom - layout.hole.y)} rx="16" fill="black" />}</mask></defs>
                <rect width="100%" height="100%" fill="#02040c" opacity=".8" mask={`url(#${maskId})`} />
                {layout.hole && <rect className="tutorial-target-ring" x={layout.hole.x} y={layout.hole.y} width={Math.max(0, layout.hole.right - layout.hole.x)} height={Math.max(0, layout.hole.bottom - layout.hole.y)} rx="16" />}
            </svg>}
            <section ref={cardRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="tutorial-title" aria-describedby="tutorial-description" className="tutorial-tooltip" style={{ left: layout?.x ?? 16, top: layout?.y ?? 16, width: layout?.width ?? 'min(344px, calc(100vw - 32px))', visibility: layout ? 'visible' : 'hidden' }}>
                <div className="tutorial-topline"><span>GUÍA RÁPIDA · {stepIndex + 1} / {steps.length}</span><button className="tutorial-close" onClick={onClose} aria-label="Cerrar tutorial"><X size={17} /></button></div>
                <div className="tutorial-step-icon"><Icon size={23} strokeWidth={1.5} /></div>
                <h2 id="tutorial-title">{step.title}</h2>
                <p id="tutorial-description">{step.text}</p>
                <div className="tutorial-dots" aria-hidden="true">{steps.map((_, index) => <span key={index} className={index === stepIndex ? 'active' : ''} />)}</div>
                <div className="tutorial-actions">
                    <button className="tutorial-back" onClick={() => setStepIndex(stepIndex - 1)} disabled={stepIndex === 0}><ArrowLeft size={15} /> Atrás</button>
                    <button className="btn-tutorial-ok" onClick={() => stepIndex === steps.length - 1 ? onClose() : setStepIndex(stepIndex + 1)}>{stepIndex === steps.length - 1 ? '¡Entendido!' : 'Siguiente'}<ArrowRight size={15} /></button>
                </div>
            </section>
        </div>, document.body,
    )
}
