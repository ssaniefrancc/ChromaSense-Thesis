import { useState } from 'react'
import { Sparkles, Printer, Camera, ArrowUpRight, Palette, ScanFace, Shirt } from 'lucide-react'
import './index.css'
import { Sidebar } from './components/Sidebar'
import { UploadZone } from './components/UploadZone'
import { Results } from './components/Results'
import { AnalysisLoader } from './components/AnalysisLoader'
import { WebcamCapture } from './components/WebcamCapture'
import { InitialSurvey } from './components/InitialSurvey'
import { FinalSurvey } from './components/FinalSurvey'
import { PrintTemplate } from './components/PrintTemplate'
import { PrivacyModal } from './components/PrivacyModal'
import { TutorialOverlay } from './components/TutorialOverlay'
import { ErrorModal } from './components/ErrorModal'
import { analyzeImage, createSession, submitFeedback } from './services/api'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { createPortal } from 'react-dom'
import { useEffect } from 'react'

import { Header } from './components/Header'

function App() {
    const [hasStarted, setHasStarted] = useState(false)
    const [image, setImage] = useState(null)
    const [recommendation, setRecommendation] = useState(null)
    const [loading, setLoading] = useState(false)
    const [inputMode, setInputMode] = useState('camera')
    const [showInitialSurvey, setShowInitialSurvey] = useState(false)
    const [showFinalSurvey, setShowFinalSurvey] = useState(false)
    const [showPrivacyModal, setShowPrivacyModal] = useState(false)
    const [showTutorial, setShowTutorial] = useState(false)
    const [sessionId, setSessionId] = useState(null)
    const [userName, setUserName] = useState('')
    const [showPulse, setShowPulse] = useState(false)
    const [errorMsg, setErrorMsg] = useState(null)
    const [tutorialFinished, setTutorialFinished] = useState(false)
    const reduceMotion = useReducedMotion()
    const [selectedDrapeColor, setSelectedDrapeColor] = useState(null)

    const clearImage = () => {
        setShowPulse(false)
        setImage(null)
        setRecommendation(null)
        setSelectedDrapeColor(null)
        // Reset theme
        document.documentElement.style.removeProperty('--primary-color')
        document.documentElement.style.removeProperty('--secondary-color')
    }


    const handleModeChange = (mode) => {
        setInputMode(mode)
        clearImage()
    }

    const processFile = async (file) => {
        setImage(URL.createObjectURL(file))
        setLoading(true)
        setRecommendation(null)

        try {
            const data = await analyzeImage(file, sessionId)

            if (data.success && data.prediction) {
                setRecommendation({
                    season: data.prediction.season,
                    colors: data.prediction.palette,
                    clothes: data.prediction.clothes,
                    fashion: data.prediction.fashion,
                    chromaticProfile: data.prediction.chromatic_profile
                })

            }
        } catch (error) {
            console.error('Error:', error)
            setErrorMsg(error.message || 'Hubo un error al procesar la imagen. Asegúrate que el backend esté corriendo.')
        } finally {
            setLoading(false)
        }
    }

    // Generative UI: Theme adapts to the result
    useEffect(() => {
        if (recommendation && recommendation.colors && recommendation.colors.length >= 2) {
            document.documentElement.style.setProperty('--primary-color', recommendation.colors[0])
            document.documentElement.style.setProperty('--secondary-color', recommendation.colors[1])
            setSelectedDrapeColor(recommendation.colors[0])
            setShowPulse(true)
        }
        return () => {
            document.documentElement.style.removeProperty('--primary-color')
            document.documentElement.style.removeProperty('--secondary-color')
        }
    }, [recommendation])

    return (
        <div className="app-container">
            <Header showAnalytics={!hasStarted} />

            {createPortal(<AnimatePresence>
                {showPulse && recommendation && (
                    <motion.div className="palette-pulse" aria-hidden="true"
                        initial={{ clipPath: reduceMotion ? 'none' : 'circle(0% at 50% 50%)', opacity: reduceMotion ? 0.12 : 0.9 }}
                        animate={{ clipPath: reduceMotion ? 'none' : 'circle(150% at 50% 50%)', opacity: 0 }}
                        transition={{ duration: reduceMotion ? 0.25 : 1.5, ease: 'easeOut' }}
                        style={{ backgroundColor: recommendation.colors[0] }}
                        onAnimationComplete={() => setShowPulse(false)} />
                )}
            </AnimatePresence>, document.body)}

            {errorMsg && (
                <ErrorModal 
                    message={errorMsg} 
                    onClose={() => {
                        setErrorMsg(null);
                        clearImage();
                    }} 
                />
            )}

            {!hasStarted ? (
                <div className="welcome-screen slide-up">
                    <div className="welcome-content">
                        <span className="eyebrow">TU COLOR. TU IDENTIDAD.</span>
                        <h1 className="hero-title">Tu esencia.<br /><span>En perfecta armonía.</span></h1>
                        <p className="hero-subtitle">Descubre los colores que conectan con tus rasgos.<br />Una fotografía es el comienzo de un estilo más tuyo.</p>
                        <motion.button className="btn-start" onClick={() => setShowPrivacyModal(true)} whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>Descubrir mis colores <ArrowUpRight size={18} /></motion.button>
                        <span className="hero-footnote">Colorimetría personal, con inteligencia artificial.</span>
                    </div>
                    <div className="color-showcase" aria-label="Las etapas de tu análisis de color">
                        <article className="showcase-card showcase-left"><span className="showcase-label"><ScanFace size={16} /> TU PUNTO DE PARTIDA</span><div className="face-study"><ScanFace size={72} strokeWidth={.7} /></div><h2>Todo empieza contigo.</h2><p>Una foto con luz natural.<br />Tus rasgos, sin filtros.</p><span className="showcase-tag">01 / Fotografía</span></article>
                        <article className="showcase-card showcase-center"><span className="showcase-label"><Sparkles size={16} /> TU ARMONÍA PERSONAL</span><div className="color-orbit"><span /><span /><span /><span /></div><h2>Cada matiz cuenta.</h2><p>Temperatura, luminosidad y contraste.<br />Explora lo que te hace brillar.</p><div className="sample-spectrum" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div><span className="showcase-tag">02 / Tu paleta</span></article>
                        <article className="showcase-card showcase-right"><span className="showcase-label"><Shirt size={16} /> UN ESTILO MÁS TUYO</span><div className="style-study"><Shirt size={64} strokeWidth={.8} /></div><h2>Llévalo a tu día a día.</h2><p>Colores, prendas y combinaciones.<br />Un informe para volver a consultar.</p><span className="showcase-tag">03 / Inspiración</span></article>
                    </div>
                    <div className="journey-grid">
                        <article><ScanFace size={22} /><h2>Captura tu esencia</h2><p>Usa tu cámara o sube una fotografía con luz natural.</p></article>
                        <article><Palette size={22} /><h2>Explora tus colores</h2><p>Conoce tu estación y prueba cada tono sobre tu fotografía.</p></article>
                        <article><Shirt size={22} /><h2>Encuentra tu armonía</h2><p>Descubre prendas y guarda tu informe personalizado.</p></article>
                    </div>
                    <footer className="welcome-footer"><span>ChromaSense®</span><span>Tu identidad, desde otra perspectiva.</span><span>COLORIMETRÍA + IA</span></footer>
                    {showPrivacyModal && (
                        <PrivacyModal
                            onAccept={() => {
                                setShowPrivacyModal(false);
                                setShowInitialSurvey(true);
                            }}
                            onDecline={() => setShowPrivacyModal(false)}
                        />
                    )}
                    {showInitialSurvey && (
                        <InitialSurvey
                            onComplete={async (name, surveyData) => {
                                setUserName(name);
                                const response = await createSession(name, surveyData);
                                if (response.success) {
                                    setSessionId(response.sessionId);
                                }
                                setShowInitialSurvey(false);
                                setHasStarted(true);
                                setShowTutorial(true);
                            }}
                            onSkip={() => {
                                setShowInitialSurvey(false);
                                setHasStarted(true);
                                setShowTutorial(true);
                            }}
                        />
                    )}
                </div>
            ) : (
                <div className="main-layout fade-in">
                    <Sidebar
                        inputMode={inputMode}
                        onModeChange={handleModeChange}
                        hasRecommendation={recommendation !== null}
                        tutorialFinished={tutorialFinished}
                        onShowTutorial={() => setShowTutorial(true)}
                    />

                    {showTutorial && (
                        <TutorialOverlay
                            hasRecommendation={Boolean(recommendation)}
                            onClose={() => {
                                setShowTutorial(false);
                                setTutorialFinished(true);
                            }}
                        />
                    )}

                    <main className="content-area authkit-studio" >
                        <div className="studio-heading">
                            <span className="eyebrow">COLORIMETRÍA PERSONAL</span>
                            <h1>{recommendation ? 'Tu esencia, en color.' : 'Una nueva forma de verte.'}</h1>
                            <p>{recommendation ? 'Una paleta que conecta con tus rasgos. Explora, combina y encuentra lo que te hace brillar.' : 'Descubre la armonía de tus rasgos y los colores que la acompañan.'}</p>
                        </div>
                        <ol className="studio-progress" aria-label="Progreso del análisis">
                            <li className={!loading && !recommendation ? 'current' : 'complete'} aria-current={!loading && !recommendation ? 'step' : undefined}><span>01</span> Tu fotografía</li>
                            <li className={loading ? 'current' : recommendation ? 'complete' : ''} aria-current={loading ? 'step' : undefined}><span>02</span> El análisis</li>
                            <li className={recommendation ? 'current' : ''} aria-current={recommendation ? 'step' : undefined}><span>03</span> Tus colores</li>
                        </ol>
                        {loading && <AnalysisLoader />}

                        {!loading && !recommendation && (
                            <div id="capture-workspace" className="capture-container scale-in">
                                <AnimatePresence mode="wait">
                                    {inputMode === 'upload' ? (
                                        <motion.div
                                            key="upload"
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 20 }}
                                            transition={{ duration: 0.3, ease: 'easeOut' }}
                                            style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}
                                        >
                                            <UploadZone
                                                onFileSelected={processFile}
                                                image={image}
                                                clearImage={clearImage}
                                            />
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            key="webcam"
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 20 }}
                                            transition={{ duration: 0.3, ease: 'easeOut' }}
                                            style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}
                                        >
                                            <WebcamCapture onPhotoTaken={processFile} />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        )}

                        {!loading && recommendation && (
                            <div className="analysis-layout slide-up">
                                <div className="results-scrollable">
                                    <Results 
                                        recommendation={recommendation} 
                                        selectedDrapeColor={selectedDrapeColor}
                                        setSelectedDrapeColor={setSelectedDrapeColor}
                                    />
                                    <div id="report-actions" className="results-actions" style={{ textAlign: 'center', marginTop: '3rem', padding: '2.5rem', background: 'color-mix(in srgb, var(--primary-color) 8%, transparent)', borderRadius: '24px', border: '1px solid color-mix(in srgb, var(--primary-color) 20%, transparent)', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
                                        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>¿Terminaste de revisar tu informe?</h3>
                                        <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: '2rem', maxWidth: '600px', margin: '0 auto', lineHeight: '1.6' }}>
                                            Te recomendamos descargar el <strong style={{ color: 'var(--secondary-color)' }}>Reporte PDF</strong> para guardarlo. Al finalizar, nos ayudarías muchísimo dejando una breve reseña de tu experiencia para seguir mejorando.
                                        </p>

                                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '2rem' }}>
                                            <motion.button
                                                className="btn-action-glow pulse-border-glow"
                                                style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', border: '1px solid var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                                                onClick={() => window.print()}
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                            >
                                                <Printer size={20} />
                                                Descargar PDF
                                            </motion.button>

                                            <motion.button
                                                className="btn-action-glow pulse-border-glow"
                                                style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', border: '1px solid var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                                                onClick={clearImage}
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                            >
                                                <Camera size={20} />
                                                Retomar Foto
                                            </motion.button>

                                            <motion.button
                                                className="btn-action-glow pulse-glow"
                                                onClick={() => setShowFinalSurvey(true)}
                                                whileHover={{ scale: 1.05 }}
                                                whileTap={{ scale: 0.95 }}
                                            >
                                                Finalizar y Valorar
                                            </motion.button>
                                        </div>
                                    </div>
                                </div>
                                <div 
                                    id="analysis-photo" className="image-fixed-sidebar fade-in"
                                    style={{
                                        '--drape-color': selectedDrapeColor
                                    }}
                                >
                                    <h3 className="sidebar-title">Fotografía Analizada</h3>
                                    <div className="drape-container">
                                        <img src={image} alt="Usuario" className="fixed-preview-img" />
                                        {selectedDrapeColor && (
                                            <div className="drape-overlay">
                                                <svg 
                                                    version="1.1" 
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    x="0px" 
                                                    y="0px" 
                                                    width="100%" 
                                                    height="100%" 
                                                    viewBox="0 0 1600 900" 
                                                    preserveAspectRatio="xMidYMax slice"
                                                    className="drape-svg"
                                                >
                                                    <defs>
                                                        <linearGradient id="drape-wave-bg" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" className="drape-stop-1" />
                                                            <stop offset="50%" className="drape-stop-2" />
                                                            <stop offset="100%" className="drape-stop-3" />
                                                        </linearGradient>
                                                        <path 
                                                            id="wave" 
                                                            fill="url(#drape-wave-bg)" 
                                                            d="M-363.852,502.589c0,0,236.988-41.997,505.475,0 s371.981,38.998,575.971,0s293.985-39.278,505.474,5.859s493.475,48.368,716.963-4.995v560.106H-363.852V502.589z" 
                                                        />
                                                    </defs>
                                                    <g>
                                                        <use href='#wave' opacity=".3">
                                                            <animateTransform
                                                                attributeName="transform"
                                                                attributeType="XML"
                                                                type="translate"
                                                                dur="10s"
                                                                calcMode="spline"
                                                                values="270 230; -334 180; 270 230"
                                                                keyTimes="0; .5; 1"
                                                                keySplines="0.42, 0, 0.58, 1.0;0.42, 0, 0.58, 1.0"
                                                                repeatCount="indefinite" 
                                                            />
                                                        </use>
                                                        <use href='#wave' opacity=".6">
                                                            <animateTransform
                                                                attributeName="transform"
                                                                attributeType="XML"
                                                                type="translate"
                                                                dur="8s"
                                                                calcMode="spline"
                                                                values="-270 230;243 220;-270 230"
                                                                keyTimes="0; .6; 1"
                                                                keySplines="0.42, 0, 0.58, 1.0;0.42, 0, 0.58, 1.0"
                                                                repeatCount="indefinite" 
                                                            />
                                                        </use>
                                                        <use href='#wave' opacity=".9">
                                                            <animateTransform
                                                                attributeName="transform"
                                                                attributeType="XML"
                                                                type="translate"
                                                                dur="6s"
                                                                calcMode="spline"
                                                                values="0 230;-140 200;0 230"
                                                                keyTimes="0; .4; 1"
                                                                keySplines="0.42, 0, 0.58, 1.0;0.42, 0, 0.58, 1.0"
                                                                repeatCount="indefinite" 
                                                            />
                                                        </use>
                                                    </g>
                                                </svg>
                                                <div 
                                                    className="drape-badge"
                                                    style={{ border: `1px solid ${selectedDrapeColor}`, zIndex: 10 }}
                                                >
                                                    Drapeado: {selectedDrapeColor.toUpperCase()}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {showFinalSurvey && (
                            <FinalSurvey
                                onSubmit={async (rating, comments) => {
                                    if (!sessionId) {
                                        throw new Error('No hay una sesión activa. Guarda tu informe e inicia un nuevo análisis para enviar una valoración.');
                                    }
                                    const result = await submitFeedback(sessionId, rating, comments);
                                    if (!result?.success) {
                                        throw new Error('No se pudo guardar la valoración. Inténtalo nuevamente.');
                                    }
                                }}
                                onClose={() => {
                                    setShowFinalSurvey(false);
                                    setHasStarted(false); // Volver al inicio
                                    clearImage();
                                    setSessionId(null);
                                    setShowTutorial(false);
                                    setTutorialFinished(false);
                                }}
                                onCancel={() => setShowFinalSurvey(false)}
                            />
                        )}
                    </main>
                </div>
            )}

            {recommendation && createPortal(
                <PrintTemplate userName={userName} image={image} recommendation={recommendation} />,
                document.body,
            )}

            <AnimatePresence>
                {recommendation && (
                    <motion.button
                        initial={{ scale: 0, opacity: 0, y: 50 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0, opacity: 0, y: 50 }}
                        onClick={() => window.print()}
                        className="btn-floating-print"
                        title="Descargar PDF de Reporte"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                    >
                        <Printer size={22} />
                    </motion.button>
                )}
            </AnimatePresence>
        </div>
    )
}

export default App
