import { Palette, Shirt, Sparkles, Check, TrendingUp, Loader2, Layout } from 'lucide-react';
import { useEffect, useState } from 'react';

const PinterestBoard = ({ season }) => {
    // season vendrá directamente del backend como "Invierno Profundo", "Verano Claro", etc.
    const currentSeason = season || "Invierno Verdadero";

    useEffect(() => {
        // Carga y ejecución del script de Pinterest
        const loadPinterest = () => {
            if (window.PinUtils) {
                window.PinUtils.build();
            } else {
                const script = document.createElement('script');
                script.src = 'https://assets.pinterest.com/js/pinit.js';
                script.async = true;
                script.defer = true;
                script.dataset.pinBuild = "doBuild";
                document.body.appendChild(script);
            }
        };
        setTimeout(loadPinterest, 100);
    }, [currentSeason]);

    // Diccionario de 12 tableros por sub-estación (DEBEN SER MODIFICADOS POR TI)
    const boardUrls = {
        "Primavera Clara": "https://www.pinterest.com/hushell5/primavera-clara/",
        "Primavera Verdadera": "https://www.pinterest.com/hushell5/primavera-verdadera/",
        "Primavera Brillante": "https://www.pinterest.com/hushell5/primavera-brillante/",
        "Verano Claro": "https://www.pinterest.com/hushell5/verano-claro/",
        "Verano Verdadero": "https://www.pinterest.com/hushell5/verano-verdadero/",
        "Verano Suave": "https://www.pinterest.com/hushell5/verano-suave/",
        "Otoño Suave": "https://www.pinterest.com/hushell5/oto%C3%B1o-suave/",
        "Otoño Verdadero": "https://www.pinterest.com/hushell5/oto%C3%B1o-verdadero/",
        "Otoño Profundo": "https://www.pinterest.com/hushell5/oto%C3%B1o-profundo/",
        "Invierno Profundo": "https://www.pinterest.com/hushell5/invierno-profundo/",
        "Invierno Verdadero": "https://www.pinterest.com/hushell5/invierno-verdadero/",
        "Invierno Brillante": "https://www.pinterest.com/hushell5/invierno-brillante/"
    };

    const boardUrl = boardUrls[currentSeason] || boardUrls["Invierno Verdadero"];
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        setIsLoading(true);
        // Timeout para quitar el efecto de carga después de que Pinterest procese
        const timer = setTimeout(() => {
            setIsLoading(false);
        }, 1500);
        return () => clearTimeout(timer);
    }, [currentSeason]);

    return (
        <div className="result-card pinterest-card" style={{ paddingBottom: '2rem' }}>
            <h2 className="card-title" style={{ justifyContent: 'center' }}>
                <Layout size={24} color="var(--primary-color)" />
                Tu Moodboard Oficial
            </h2>
            <div style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-secondary)' }}>
                <p>Inspiración visual curada especialmente para tu sub-estación: <strong style={{color: '#fff'}}>{currentSeason}</strong>.</p>
            </div>

            <div className="pinterest-glass-container">
                {isLoading && (
                    <div className="pinterest-loader">
                        <Loader2 className="spinning-icon" size={40} color="var(--primary-color)" />
                        <p>Analizando estilos estacionales...</p>
                    </div>
                )}
                <div style={{ opacity: isLoading ? 0 : 1, transition: 'opacity 1s ease-in-out', display: 'flex', justifyContent: 'center', width: '100%' }} key={currentSeason}>
                    <a
                        data-pin-do="embedBoard"
                        data-pin-board-width="900"
                        data-pin-scale-height="600"
                        data-pin-scale-width="115"
                        href={boardUrl}
                    >
                        Cargando tablero...
                    </a>
                </div>
            </div>
        </div>
    );
};

export function Results({ recommendation }) {
    if (!recommendation) return null;

    return (
        <section className="results-grid">
            <div className="result-card">
                <h2 className="card-title">
                    <Sparkles size={24} color="var(--primary-color)" />
                    Tu Estación: {recommendation.season}
                </h2>
                <p style={{ color: 'var(--text-secondary)' }}>
                    Basado en el perfil matemático de luminosidad, temperatura y contraste de tu piel, ojos y cabello, tu colorimetría se clasifica oficialmente como <strong>{recommendation.season}</strong>.
                </p>
            </div>

            <div className="result-card">
                <h2 className="card-title">
                    <Palette size={24} color="var(--secondary-color)" />
                    Paleta Recomendada
                </h2>
                <div className="palette-display">
                    {recommendation.colors.map((color, index) => (
                        <div
                            key={index}
                            className="color-circle"
                            style={{ backgroundColor: color }}
                            title={color}
                        />
                    ))}
                </div>
            </div>

            <div className="result-card">
                <h2 className="card-title">
                    <Shirt size={24} color="var(--primary-color)" />
                    Sugerencias de Estilo
                </h2>
                <ul className="fashion-list">
                    {recommendation.clothes.map((item, index) => (
                        <li key={index} className="fashion-item">
                            <Check size={16} className="check-icon" />
                            {item}
                        </li>
                    ))}
                </ul>
            </div>

            {recommendation.fashion && (
                <>
                    <div className="result-card fashion-card">
                        <h2 className="card-title">
                            <TrendingUp size={24} color="var(--secondary-color)" />
                            Moda Inteligente
                        </h2>
                        <div className="fashion-insight">
                            <div className="insight-row">
                                <strong style={{ color: 'var(--text-secondary)' }}>Estilo Ideal:</strong>
                                <span className="highlight-text">{recommendation.fashion.style}</span>
                            </div>
                            <div className="insight-row">
                                <strong style={{ color: 'var(--text-secondary)' }}>Tendencia (Aesthetic):</strong>
                                <span className="highlight-text">{recommendation.fashion.trend}</span>
                            </div>
                            <p className="trend-desc">{recommendation.fashion.trend_desc}</p>

                            <div className="color-warning">
                                <Sparkles size={18} className="warning-icon" />
                                <p>{recommendation.fashion.color_warning}</p>
                            </div>
                        </div>
                    </div>

                    <PinterestBoard season={recommendation.season} />
                </>
            )}
        </section>
    )
}
