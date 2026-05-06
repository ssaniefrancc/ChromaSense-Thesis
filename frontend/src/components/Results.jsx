import { Palette, Shirt, Sparkles, Check, TrendingUp, Layout, Scroll, Gem, Star, CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { seasonData, trendColors2025, seasonTrendFit } from '../data/seasons';
import { motion } from 'framer-motion';

// Componente base para tarjetas con efecto Tilt y Bento
const BentoCard = ({ children, className = '', delay = 0 }) => (
    <motion.div
        className={`result-card ${className}`}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay }}
        whileHover={{ 
            y: -2, 
            boxShadow: "0 8px 30px color-mix(in srgb, var(--primary-color) 40%, transparent)",
            borderColor: "var(--primary-color)",
            zIndex: 10 
        }}
        style={{
            transition: 'border-color 0.3s ease, box-shadow 0.3s ease'
        }}
    >
        {children}
    </motion.div>
);

const MaterialDetails = ({ data }) => {
    return (
        <div className="material-details">
            <div className="material-group">
                <h3 className="material-subtitle">
                    <Scroll size={18} color="var(--primary-color)" />
                    Estampados Recomendados
                </h3>
                <div className="tag-container">
                    {data.patterns.map((item, index) => (
                        <span key={index} className="material-tag">{item}</span>
                    ))}
                </div>
            </div>
            <div className="material-group">
                <h3 className="material-subtitle">
                    <Gem size={18} color="var(--secondary-color)" />
                    Texturas y Telas
                </h3>
                <div className="tag-container">
                    {data.textures.map((item, index) => (
                        <span key={index} className="material-tag">{item}</span>
                    ))}
                </div>
            </div>
        </div>
    );
};

const VisualGuide = ({ season }) => {
    const currentSeason = season || "Invierno Verdadero";
    const data = seasonData[currentSeason] || seasonData["Invierno Verdadero"];

    return (
        <BentoCard className="visual-guide-card bento-full" delay={0.5}>
            <h2 className="card-title" style={{ justifyContent: 'center' }}>
                <Layout size={24} color="var(--primary-color)" />
                Guía Visual de Estilo
            </h2>
            <div style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
                <p>Análisis de materiales y paleta para: <strong style={{ color: '#fff' }}>{currentSeason}</strong>.</p>
            </div>

            <div className="visual-guide-content">
                <div className="palette-image-container">
                    <img src={data.palette} alt={`Paleta ${currentSeason}`} className="visual-palette-img" />
                    <div className="palette-label">Paleta de Referencia</div>
                </div>
                
                <MaterialDetails data={data} />
            </div>
        </BentoCard>
    );
};

// Determina la temporada de moda actual según el mes (hemisferio sur)
const getCurrentFashionSeason = () => {
    const month = new Date().getMonth() + 1; // 1-12
    // En el hemisferio sur: Mar-Ago → AW25 es la temporada en uso
    return (month >= 3 && month <= 8) ? 'aw25' : 'ss25';
};

const FitStars = ({ fit }) => (
    <span className="trend-fit-stars">
        {[1, 2, 3].map(i => (
            <Star
                key={i}
                size={10}
                fill={i <= fit ? '#fbbf24' : 'transparent'}
                color={i <= fit ? '#fbbf24' : '#4b5563'}
            />
        ))}
    </span>
);

const TrendColors = ({ season }) => {
    const currentFashionSeason = getCurrentFashionSeason();
    const [activeTab, setActiveTab] = useState(currentFashionSeason);

    const fitData = seasonTrendFit[season] || seasonTrendFit["Invierno Verdadero"];
    const tabColors = trendColors2025[activeTab];
    const fitItems = fitData[activeTab];

    const swatches = fitItems.map(({ idx, fit }) => ({
        ...tabColors.colors[idx],
        fit
    }));

    return (
        <BentoCard className="trend-card bento-full" delay={0.2}>
            <h2 className="card-title">
                <CalendarDays size={24} color="var(--secondary-color)" />
                Colores Recomendados por Temporada
            </h2>
            <p className="trend-card-desc">
                Colores de pasarela que armonizan con tu colorimetría <strong>{season}</strong>, organizados por temporada de moda.
            </p>

            {/* Tabs */}
            <div className="trend-tabs">
                {(['ss25', 'aw25']).map(tab => (
                    <button
                        key={tab}
                        className={`trend-tab${activeTab === tab ? ' active' : ''}`}
                        onClick={() => setActiveTab(tab)}
                    >
                        {trendColors2025[tab].label}
                        {tab === currentFashionSeason && (
                            <span className="trend-tab-badge">Actual</span>
                        )}
                    </button>
                ))}
            </div>

            {/* Swatches grid */}
            <div className="trend-swatch-grid">
                {swatches.map((color, i) => (
                    <div key={i} className="trend-swatch" title={`${color.hex}`}>
                        <div
                            className="trend-swatch-circle"
                            style={{ backgroundColor: color.hex }}
                        />
                        <span className="trend-swatch-name">{color.name}</span>
                        <FitStars fit={color.fit} />
                    </div>
                ))}
            </div>

            <p className="trend-legend">
                <Star size={11} fill="#fbbf24" color="#fbbf24" /> compatibilidad con tu sub-estación
            </p>
        </BentoCard>
    );
};

export function Results({ recommendation }) {
    if (!recommendation) return null;

    return (
        <section className="results-grid">
            <BentoCard className="bento-large" delay={0.0}>
                <h2 className="card-title">
                    <Sparkles size={24} color="var(--primary-color)" />
                    Tu Estación: {recommendation.season}
                </h2>
                <p style={{ color: 'var(--text-secondary)' }}>
                    Basado en el perfil matemático de luminosidad, temperatura y contraste de tu piel, ojos y cabello, tu colorimetría se clasifica oficialmente como <strong>{recommendation.season}</strong>.
                </p>
            </BentoCard>

            <BentoCard className="" delay={0.1}>
                <h2 className="card-title">
                    <Palette size={24} color="var(--secondary-color)" />
                    Paleta Recomendada
                </h2>
                <div className="palette-display">
                    {recommendation.colors.map((color, index) => (
                        <motion.div
                            key={index}
                            className="color-circle"
                            style={{ backgroundColor: color }}
                            title={color}
                            whileHover={{ scale: 1.2, zIndex: 20 }}
                        />
                    ))}
                </div>
            </BentoCard>

            {/* Nueva sección: Tendencias 2025 */}
            <TrendColors season={recommendation.season} />

            <BentoCard className="bento-full" delay={0.3}>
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
            </BentoCard>

            {recommendation.fashion && (
                <>
                    <BentoCard className="fashion-card bento-full" delay={0.4}>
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
                    </BentoCard>

                    <VisualGuide season={recommendation.season} />
                </>
            )}
        </section>
    );
}
