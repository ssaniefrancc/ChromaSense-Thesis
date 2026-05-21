import React, { useEffect, useState } from 'react';
import './TutorialOverlay.css';
import { Camera } from 'lucide-react';

export function TutorialOverlay({ targetId, text, onClose }) {
    const [rect, setRect] = useState(null);
    const [windowSize, setWindowSize] = useState({ w: window.innerWidth, h: window.innerHeight });

    useEffect(() => {
        const checkRect = () => {
            const el = document.getElementById(targetId);
            if (el) {
                setRect(el.getBoundingClientRect());
            }
            setWindowSize({ w: window.innerWidth, h: window.innerHeight });
        };
        checkRect();
        window.addEventListener('resize', checkRect);
        window.addEventListener('scroll', checkRect, true);

        // Polling during the initial animation so it tracks perfectly
        const interval = setInterval(checkRect, 100);
        const timeout = setTimeout(() => clearInterval(interval), 2000);

        return () => {
            window.removeEventListener('resize', checkRect);
            window.removeEventListener('scroll', checkRect, true);
            clearInterval(interval);
            clearTimeout(timeout);
        };
    }, [targetId]);

    // Prevent body scroll and handle Escape key
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    if (!rect) return null;

    const padding = 12;
    const borderThick = 4; // Asegura margen para que el brillo no se salga de la pantalla
    const t = Math.max(borderThick, rect.top - padding);
    const l = Math.max(borderThick, rect.left - padding);

    // Clamp ancho y alto para que `right` y `bottom` caigan firmemente DENTRO de la pantalla
    const w = Math.min(windowSize.w - l - borderThick, rect.width + padding * 2);
    const h = Math.min(windowSize.h - t - borderThick, rect.height + padding * 2);

    const r = l + w;
    const b = t + h;

    // Lógica de posicionamiento inteligente para el tooltip
    // Si hay poco espacio a la derecha (> 70% de la pantalla), ponerlo a la izquierda
    const showOnLeft = r > windowSize.w * 0.7;
    const tooltipLeft = showOnLeft ? (l - 350) : (r + 30); // 350px es un ancho estimado del tooltip

    const maskStyle = {
        background: 'rgba(0, 0, 0, 0.4)', /* Más transparente para que pase la luz del fondo */
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)', /* Soporte para Safari/iOS */
        position: 'fixed',
        zIndex: 9998
    };

    return (
        <div className="tutorial-container fade-in">
            {/* 4 dark panels to create the hole */}
            <div style={{ ...maskStyle, top: 0, left: 0, width: '100%', height: t }} />
            <div style={{ ...maskStyle, top: b, left: 0, width: '100%', height: windowSize.h - b }} />
            <div style={{ ...maskStyle, top: t, left: 0, width: l, height: h }} />
            <div style={{ ...maskStyle, top: t, left: r, width: windowSize.w - r, height: h }} />

            {/* Glowing border around the hole */}
            <div
                className="tutorial-spotlight"
                style={{
                    position: 'fixed',
                    top: t,
                    left: l,
                    width: w,
                    height: h,
                    zIndex: 9999
                }}
            />

            {/* Tooltip */}
            <div
                className={`tutorial-tooltip ${showOnLeft ? 'slide-in-right' : 'slide-in-left'}`}
                style={{
                    position: 'fixed',
                    top: Math.max(20, t + (h / 2) - 80),
                    left: tooltipLeft,
                    zIndex: 10000
                }}
            >

                {/* Video Tutorial */}
                <div className="tutorial-video-container">
                    <video
                        className="tutorial-video"
                        autoPlay
                        loop
                        muted
                        playsInline
                    >
                        {/* video del tutorial */}
                        <source src="/videos/tutorial.mp4" type="video/mp4" />
                        Tu navegador no soporta el formato de video.
                    </video>
                </div>

                <div className="tooltip-header">
                    <Camera size={24} className="tooltip-icon" />
                    <h3>Importante</h3>
                </div>
                <p>{text}</p>
                <button className="btn-tutorial-ok" onClick={onClose}>
                    ¡Entendido!
                </button>
            </div>
        </div>
    );
}
