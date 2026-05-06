import { Palette, Shirt, Sparkles, Check, TrendingUp, Layout, Scroll, Gem, Star, CalendarDays, Search, Flower2, Grid, Cloud, Shield, Droplets, Feather } from 'lucide-react';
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

const getSmartIcon = (keyword) => {
    const text = keyword.toLowerCase();
    if (text.includes('flor') || text.includes('hoja') || text.includes('follaje')) return <Flower2 size={14} />;
    if (text.includes('cuadro') || text.includes('tartán') || text.includes('raya') || text.includes('geométrico') || text.includes('blocking') || text.includes('poule')) return <Grid size={14} />;
    if (text.includes('gamuza') || text.includes('lana') || text.includes('terciopelo') || text.includes('pana')) return <Cloud size={14} />;
    if (text.includes('brillo') || text.includes('satinado') || text.includes('seda') || text.includes('lúrex') || text.includes('charol') || text.includes('luminoso')) return <Sparkles size={14} />;
    if (text.includes('cuero') || text.includes('piel') || text.includes('rígida') || text.includes('gruesa') || text.includes('sarga') || text.includes('tweed') || text.includes('brocado')) return <Shield size={14} />;
    if (text.includes('acuarela') || text.includes('difuminado') || text.includes('tie-dye') || text.includes('mármol')) return <Droplets size={14} />;
    if (text.includes('lino') || text.includes('algodón') || text.includes('gasa') || text.includes('ligera') || text.includes('fina')) return <Feather size={14} />;
    return <Search size={14} />; // Default
};

const containerAnim = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: { staggerChildren: 0.1 }
    }
};

const itemAnim = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

const SearchTag = ({ item, queryPrefix }) => {
    const icon = getSmartIcon(item);
    const query = encodeURIComponent(`${queryPrefix} ${item}`);
    
    return (
        <motion.a 
            variants={itemAnim}
            href={`https://www.google.com/search?tbm=isch&q=${query}`}
            target="_blank"
            rel="noopener noreferrer"
            className="material-tag interactive-tag"
            title={`Ver ejemplos de "${item}"`}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
        >
            <span className="tag-icon">{icon}</span>
            {item}
            <Search size={12} className="search-hint-icon" />
        </motion.a>
    );
};

const MaterialDetails = ({ data }) => {
    return (
        <div className="material-details">
            <div className="material-group">
                <h3 className="material-subtitle">
                    <Scroll size={18} color="var(--primary-color)" />
                    Estampados Recomendados
                </h3>
                <motion.div 
                    className="tag-container"
                    variants={containerAnim}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, margin: "-50px" }}
                >
                    {data.patterns.map((item, index) => (
                        <SearchTag key={index} item={item} queryPrefix="Estampado ropa" />
                    ))}
                </motion.div>
            </div>
            <div className="material-group">
                <h3 className="material-subtitle">
                    <Gem size={18} color="var(--secondary-color)" />
                    Texturas y Telas
                </h3>
                <motion.div 
                    className="tag-container"
                    variants={containerAnim}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, margin: "-50px" }}
                >
                    {data.textures.map((item, index) => (
                        <SearchTag key={index} item={item} queryPrefix="Tela ropa" />
                    ))}
                </motion.div>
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
                <div className="palette-image-wrapper">
                    <div className="palette-glow"></div>
                    <div className="palette-image-container">
                        <motion.img 
                            animate={{ y: [-3, 3, -3] }} 
                            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                            src={data.palette} 
                            alt={`Paleta ${currentSeason}`} 
                            className="visual-palette-img" 
                        />
                        <div className="palette-badge-overlay">Paleta de Referencia</div>
                    </div>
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
