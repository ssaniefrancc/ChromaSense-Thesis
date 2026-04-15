import React from 'react';
import './PrintTemplate.css';
import { seasonData, trendColors2025, seasonTrendFit } from '../data/seasons';

export const PrintTemplate = ({ userName, image, recommendation }) => {
    if (!recommendation) return null;

    const extraData = seasonData[recommendation.season] || null;
    const trendFit = seasonTrendFit[recommendation.season] || null;

    return (
        <div className="print-template">
            <div className="print-header">
                <div className="print-name-section">
                    <h1 className="print-name">{userName || 'Usuario Analizado'}</h1>
                    <div className="print-divider"></div>
                </div>
                <div className="print-photo-section">
                    {image && <img src={image} alt="Perfil" className="print-photo" />}
                </div>
            </div>
            
            <div className="print-body">
                <div className="print-data-row">
                    <h2>Estación Detectada:</h2>
                    <p className="print-text-large">{recommendation.season}</p>
                </div>
                
                <div className="print-data-row">
                    <h2>Paleta Ideal:</h2>
                    <div className="print-palette">
                        {recommendation.colors.map(color => (
                            <div key={color} className="print-color-swatch-wrapper">
                                <div className="print-color-swatch" style={{backgroundColor: color}}></div>
                                <span className="print-color-hex">{color}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {trendFit && (
                    <div className="print-data-row">
                        <h2>Colores Recomendados por Temporada:</h2>
                        <div className="print-trend-container">
                            {['ss25', 'aw25'].map(period => (
                                <div key={period} className="print-trend-season">
                                    <h3>{trendColors2025[period].label}:</h3>
                                    <div className="print-trend-grid">
                                        {trendFit[period].map(({ idx, fit }) => {
                                            const color = trendColors2025[period].colors[idx];
                                            return (
                                                <div key={idx} className="print-trend-item">
                                                    <div className="print-trend-swatch" style={{ backgroundColor: color.hex }}></div>
                                                    <span className="print-trend-name">{color.name}</span>
                                                    <div className="print-trend-stars">
                                                        {'★'.repeat(fit)}{'☆'.repeat(3-fit)}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="print-data-row">
                    <div className="print-flex-row">
                        <div className="print-flex-col">
                            <h2>Estilo Sugerido:</h2>
                            <p>{recommendation.fashion?.style} - {recommendation.fashion?.trend}</p>
                            <p className="print-trend-desc">{recommendation.fashion?.trend_desc}</p>
                        </div>
                        
                        {extraData && (
                            <div className="print-flex-col">
                                <h2>Materiales y Estampados:</h2>
                                <p><strong>Telas:</strong> {extraData.textures.join(', ')}</p>
                                <p><strong>Estampados:</strong> {extraData.patterns.join(', ')}</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="print-data-row">
                    <h2>Prendas Diarias Recomendadas:</h2>
                    <ul className="print-clothes-list">
                        {recommendation.clothes.map((item, i) => (
                            <li key={i}>{item}</li>
                        ))}
                    </ul>
                </div>

                {recommendation.fashion?.color_warning && (
                    <div className="print-data-row print-warning-box">
                        <h2>Consejo Estrella ✨:</h2>
                        <p>{recommendation.fashion.color_warning}</p>
                    </div>
                )}
            </div>

            <div className="print-footer">
                <p>&copy; ChromaSense</p>
            </div>
        </div>
    );
};
