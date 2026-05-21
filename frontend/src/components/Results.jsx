import { Palette, Shirt, Sparkles, Check, TrendingUp, Layout, Scroll, Gem, Star, CalendarDays, Search, Flower2, Grid, Cloud, Shield, Droplets, Feather, Sliders } from 'lucide-react';
import { useState, useRef } from 'react';
import { seasonData, trendColors2025, seasonTrendFit } from '../data/seasons';
import { motion, AnimatePresence } from 'framer-motion';

// Componente base para tarjetas con efecto Tilt, Bento y Spotlight cursor hover
const BentoCard = ({ children, className = '', delay = 0, style = {} }) => {
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const [isHovered, setIsHovered] = useState(false);
    const cardRef = useRef(null);

    const handleMouseMove = (e) => {
        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        setMousePos({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        });
    };

    return (
        <motion.div
            ref={cardRef}
            className={`result-card spotlight-card ${className}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay }}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            whileHover={{ 
                y: -2, 
                boxShadow: "0 8px 30px color-mix(in srgb, var(--card-drape-color, var(--primary-color)) 40%, transparent)",
                borderColor: "var(--card-drape-color, var(--primary-color))",
                zIndex: 10 
            }}
            style={{
                transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
                position: 'relative',
                overflow: 'hidden',
                ...style
            }}
        >
            <div 
                className="spotlight-glow"
                style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, bottom: 0,
                    background: `radial-gradient(400px circle at ${mousePos.x}px ${mousePos.y}px, color-mix(in srgb, var(--card-drape-color, var(--primary-color)) 10%, transparent) 0%, transparent 80%)`,
                    pointerEvents: 'none',
                    borderRadius: 'inherit',
                    zIndex: 0,
                    opacity: isHovered ? 1 : 0,
                    transition: 'opacity 0.5s ease'
                }}
            />
            <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
                {children}
            </div>
        </motion.div>
    );
};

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

const chromaticProfiles = {
    "Primavera Clara": { temp: 65, light: 85, chroma: 65 },
    "Primavera Verdadera": { temp: 90, light: 60, chroma: 80 },
    "Primavera Brillante": { temp: 60, light: 55, chroma: 90 },
    "Verano Claro": { temp: 35, light: 85, chroma: 35 },
    "Verano Verdadero": { temp: 10, light: 65, chroma: 20 },
    "Verano Suave": { temp: 40, light: 50, chroma: 15 },
    "Otoño Suave": { temp: 60, light: 45, chroma: 25 },
    "Otoño Verdadero": { temp: 90, light: 30, chroma: 35 },
    "Otoño Profundo": { temp: 65, light: 15, chroma: 40 },
    "Invierno Profundo": { temp: 35, light: 15, chroma: 65 },
    "Invierno Verdadero": { temp: 10, light: 30, chroma: 85 },
    "Invierno Brillante": { temp: 40, light: 45, chroma: 90 }
};

const ChromaticMetric = ({ label, leftLabel, rightLabel, value, colors }) => {
    const gradient = `linear-gradient(to right, ${colors.join(', ')})`;
    return (
        <div className="metric-row">
            <div className="metric-header">
                <span className="metric-title">{label}</span>
                <span className="metric-value">{value}%</span>
            </div>
            <div className="metric-slider-track" style={{ background: gradient }}>
                <div 
                    className="metric-slider-thumb"
                    style={{ left: `${value}%` }}
                />
            </div>
            <div className="metric-labels">
                <span>{leftLabel}</span>
                <span>{rightLabel}</span>
            </div>
        </div>
    );
};

const ScientificProfile = ({ season, selectedDrapeColor }) => {
    const profile = chromaticProfiles[season] || chromaticProfiles["Invierno Verdadero"];
    
    return (
        <BentoCard 
            className="metrics-card bento-full" 
            delay={0.25}
            style={{
                '--card-drape-color': selectedDrapeColor
            }}
        >
            <h2 className="card-title">
                <Sliders size={24} color={selectedDrapeColor || "var(--primary-color)"} style={{ transition: 'color 0.5s ease-in-out' }} />
                Perfil Cromático Científico
            </h2>
            <p className="trend-card-desc" style={{ marginBottom: '1.5rem' }}>
                Coordenadas analíticas basadas en el contraste de reflectancia y la temperatura del color medidos en tus rasgos.
            </p>
            <div className="metrics-container">
                <ChromaticMetric 
                    label="Temperatura (Calidez)" 
                    leftLabel="Frío (Cool)" 
                    rightLabel="Cálido (Warm)" 
                    value={profile.temp}
                    colors={['#3b82f6', 'rgba(59,130,246,0.1)', 'rgba(239,68,68,0.1)', '#ef4444']}
                />
                <ChromaticMetric 
                    label="Luminosidad" 
                    leftLabel="Oscuro (Deep)" 
                    rightLabel="Claro (Light)" 
                    value={profile.light}
                    colors={['#0f172a', 'rgba(255,255,255,0.1)', '#f8fafc']}
                />
                <ChromaticMetric 
                    label="Croma (Saturación/Contraste)" 
                    leftLabel="Suave (Muted)" 
                    rightLabel="Brillante (Bright)" 
                    value={profile.chroma}
                    colors={['#64748b', 'rgba(139,92,246,0.1)', '#8b5cf6']}
                />
            </div>
        </BentoCard>
    );
};

export function Results({ recommendation, selectedDrapeColor, setSelectedDrapeColor }) {
    if (!recommendation) return null;

    const [copiedColor, setCopiedColor] = useState(null);

    const handleColorClick = (color) => {
        if (setSelectedDrapeColor) {
            setSelectedDrapeColor(color);
        }
        navigator.clipboard.writeText(color);
        setCopiedColor(color);
        setTimeout(() => setCopiedColor(null), 1500);
    };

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
                        <div style={{ position: 'relative' }} key={index}>
                            <motion.button
                                className={`color-circle ${selectedDrapeColor === color ? 'active-drape' : ''}`}
                                style={{ backgroundColor: color }}
                                onClick={() => handleColorClick(color)}
                                title={`Haz clic para probar drapeado y copiar HEX: ${color}`}
                                whileHover={{ scale: 1.2, zIndex: 20 }}
                                whileTap={{ scale: 0.9 }}
                            />
                            <AnimatePresence>
                                {copiedColor === color && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.8 }}
                                        animate={{ opacity: 1, y: -45, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.8 }}
                                        style={{
                                            position: 'absolute',
                                            left: '50%',
                                            transform: 'translateX(-50%)',
                                            background: 'rgba(10, 10, 12, 0.9)',
                                            color: 'white',
                                            padding: '0.3rem 0.6rem',
                                            borderRadius: '6px',
                                            fontSize: '0.75rem',
                                            fontWeight: '600',
                                            pointerEvents: 'none',
                                            whiteSpace: 'nowrap',
                                            zIndex: 100,
                                            border: '1px solid rgba(255,255,255,0.15)',
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
                                        }}
                                    >
                                        ¡Copiado! 📋
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ))}
                </div>
            </BentoCard>

            {/* Nueva sección: Perfil Cromático Científico */}
            <ScientificProfile season={recommendation.season} />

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
