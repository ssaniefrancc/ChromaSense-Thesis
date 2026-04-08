import { Palette, Shirt, Sparkles, Check, TrendingUp, Loader2, Layout } from 'lucide-react';
import { useEffect, useState } from 'react';

const seasonImages = {
    "Primavera Clara": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones+Florales/Acuarela",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Seda/Lino+Fino"
    ],
    "Primavera Verdadera": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones+Florales/Acuarela",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Seda/Lino+Fino"
    ],
    "Primavera Brillante": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones+Abstractos+Claroscuros",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Satinados/Telas+Luminosas"
    ],
    "Verano Claro": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones+Pequeños/Orgánicos",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Algodón/Fluidos+Mate"
    ],
    "Verano Verdadero": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones+Pequeños/Orgánicos",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Algodón/Fluidos+Mate"
    ],
    "Verano Suave": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones+Difuminados/Tie-Dye+Suave",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Lana+Fría/Mate"
    ],
    "Otoño Suave": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones:+Cachemira+(Paisley)/Otoñales",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Gamuza/Pana/Terciopelo"
    ],
    "Otoño Verdadero": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones:+Cachemira+(Paisley)/Otoñales",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Gamuza/Pana/Terciopelo"
    ],
    "Otoño Profundo": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones:+Cuadros/Tartán/Densos",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Cuero/Lanas+Gruesas"
    ],
    "Invierno Profundo": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones:+Geométricos/Rayas+Contraste",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Cuero+Liso/Tweed+Contraste"
    ],
    "Invierno Verdadero": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones:+Geométricos/Color-Blocking",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Acabados+Pulidos/Rígidos"
    ],
    "Invierno Brillante": [
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Paleta+Extendida",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Patrones:+Abstractos+Alto+Contraste",
        "https://placehold.co/800x600/1e1e1e/8b5cf6?text=Texturas:+Charol/Superficies+Reflectantes"
    ]
};

const SeasonCarousel = ({ season }) => {
    const currentSeason = season || "Invierno Verdadero";
    
    // Obtenemos las imágenes para la estación actual
    const images = seasonImages[currentSeason] || seasonImages["Invierno Verdadero"];

    const [currentIndex, setCurrentIndex] = useState(0);

    // Efecto para deslizar de forma automática
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentIndex((prevIndex) => 
                prevIndex === images.length - 1 ? 0 : prevIndex + 1
            );
        }, 4000); // Cambia cada 4 segundos lentamente

        return () => clearInterval(interval);
    }, [images.length]);

    return (
        <div className="result-card carousel-card" style={{ paddingBottom: '2rem' }}>
            <h2 className="card-title" style={{ justifyContent: 'center' }}>
                <Layout size={24} color="var(--primary-color)" />
                Guía Visual de Estilo
            </h2>
            <div style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-secondary)' }}>
                <p>Paleta, patrones y texturas ideales para tu piel: <strong style={{color: '#fff'}}>{currentSeason}</strong>.</p>
            </div>

            <div className="carousel-glass-container">
                <div 
                    className="carousel-track" 
                    style={{ transform: `translateX(-${currentIndex * 100}%)` }}
                >
                    {images.map((img, index) => (
                        <div className="carousel-slide" key={index}>
                            <img src={img} alt={`Look ${currentSeason} ${index + 1}`} className="carousel-image" />
                        </div>
                    ))}
                </div>
            </div>
            
            {/* Indicadores */}
            <div className="carousel-dots">
                {images.map((_, index) => (
                    <div 
                        key={index} 
                        className={`carousel-dot ${currentIndex === index ? 'active' : ''}`}
                    />
                ))}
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

                    <SeasonCarousel season={recommendation.season} />
                </>
            )}
        </section>
    )
}
