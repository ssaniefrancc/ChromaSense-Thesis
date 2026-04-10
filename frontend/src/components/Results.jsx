import { Palette, Shirt, Sparkles, Check, TrendingUp, Layout, Scroll, Gem } from 'lucide-react';
import { useState } from 'react';
import { seasonData } from '../data/seasons';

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
        <div className="result-card visual-guide-card">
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

                    <VisualGuide season={recommendation.season} />
                </>
            )}
        </section>
    );
}
