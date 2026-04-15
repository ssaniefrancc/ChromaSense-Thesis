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

    useEffect(() => {
        const interval = setInterval(() => {
            setMsgIndex((prev) => (prev + 1 < LOADING_MESSAGES.length ? prev + 1 : prev));
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div style={{ textAlign: 'center', margin: '4rem 0' }} className="animate-fade-in">
            <Loader2 className="loading-spinner" size={40} style={{ margin: '0 auto' }} />
            <p style={{ marginTop: '1.5rem', color: 'var(--text-secondary)', transition: 'all 0.3s ease' }}>
                {LOADING_MESSAGES[msgIndex]}
            </p>
        </div>
    )
}
