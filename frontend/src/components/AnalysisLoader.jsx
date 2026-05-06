import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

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
        }, 2500);
        return () => clearInterval(interval);
    }, []);

    return (
        <div style={{ textAlign: 'center', margin: '4rem 0', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            
            {/* AI Orb */}
            <div style={{ position: 'relative', width: 120, height: 120, marginBottom: '2rem', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <motion.div
                    animate={{ 
                        scale: [1, 1.2, 1],
                        rotate: [0, 180, 360],
                        borderRadius: ["50%", "40%", "50%"]
                    }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                    style={{
                        position: 'absolute',
                        width: '100%', height: '100%',
                        background: 'linear-gradient(45deg, var(--primary-color), var(--secondary-color))',
                        filter: 'blur(10px)',
                        opacity: 0.6
                    }}
                />
                <motion.div
                    animate={{ 
                        scale: [1, 0.8, 1],
                        rotate: [360, 180, 0]
                    }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    style={{
                        position: 'absolute',
                        width: '70%', height: '70%',
                        background: 'linear-gradient(-45deg, var(--secondary-color), #fff)',
                        borderRadius: '50%',
                        boxShadow: '0 0 20px rgba(255,255,255,0.5)'
                    }}
                />
            </div>

            <AnimatePresence mode="wait">
                <motion.p 
                    key={msgIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.4 }}
                    style={{ 
                        color: 'var(--text-secondary)', 
                        fontSize: '1.1rem',
                        fontWeight: 500,
                        letterSpacing: '0.5px'
                    }}
                >
                    {LOADING_MESSAGES[msgIndex]}
                </motion.p>
            </AnimatePresence>
        </div>
    )
}
