import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'

const LOADING_MESSAGES = [
    "Mapeando geometría facial...",
    "Analizando contraste de luz y sombra...",
    "Evaluando subtonos de temperatura...",
    "Consultando estilos con la Inteligencia Artificial...",
    "Generando reporte de tendencias y recomendaciones...",
    "Afinando los detalles finales..."
];

export function AnalysisLoader() {
    const [msgIndex, setMsgIndex] = useState(0);
    const [fade, setFade] = useState(true);

    useEffect(() => {
        const interval = setInterval(() => {
            setFade(false); // Iniciar transición de salida
            setTimeout(() => {
                setMsgIndex((prev) => (prev + 1 < LOADING_MESSAGES.length ? prev + 1 : prev));
                setFade(true); // Iniciar transición de entrada con el nuevo texto
            }, 300); // Tiempo para el fade-out
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div style={{ textAlign: 'center', margin: '4rem 0' }} className="animate-fade-in">
            <Loader2 className="loading-spinner" size={40} style={{ margin: '0 auto' }} />
            <p style={{ 
                marginTop: '1.5rem', 
                color: 'var(--text-secondary)', 
                transition: 'opacity 0.3s ease-in-out',
                opacity: fade ? 1 : 0 
            }}>
                {LOADING_MESSAGES[msgIndex]}
            </p>
        </div>
    )
}
