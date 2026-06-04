import { useState } from 'react'
import { Sparkles, Printer, X, Camera } from 'lucide-react'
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
import { motion, AnimatePresence } from 'framer-motion'
import { useEffect } from 'react'

import { AnimatedBackground } from './components/AnimatedBackground'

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
    const [isVideoExpanded, setIsVideoExpanded] = useState(false)
    const [selectedDrapeColor, setSelectedDrapeColor] = useState(null)

    const clearImage = () => {
        setImage(null)
        setRecommendation(null)
        setSelectedDrapeColor(null)
        // Reset theme
        document.documentElement.style.setProperty('--primary-color', 'var(--primary-color)')
        document.documentElement.style.setProperty('--secondary-color', 'var(--secondary-color)')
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
                    fashion: data.prediction.fashion
                })
                // Trigger pulse animation
                setShowPulse(true);
                setTimeout(() => setShowPulse(false), 1500);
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
        }
    }, [recommendation])

    return (
        <div className="app-container">
            <AnimatedBackground />

            <AnimatePresence>
                {showPulse && (
                    <motion.div
                        initial={{ clipPath: 'circle(0% at 50% 50%)', opacity: 1 }}
                        animate={{ clipPath: 'circle(150% at 50% 50%)', opacity: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        style={{
                            position: 'fixed',
                            top: 0, left: 0, right: 0, bottom: 0,
                            background: 'var(--primary-color)',
                            zIndex: 9999,
                            pointerEvents: 'none'
                        }}
                    />
                )}
            </AnimatePresence>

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
                        <div className="welcome-logo-container">
                            <Sparkles size={64} className="welcome-logo-icon" />
                        </div>
                        <h1 className="hero-title">Chroma Sense</h1>
                        <p className="hero-subtitle">
                            Sube tu foto o usa la cámara para que nuestra IA analice tus rasgos, recomendándote tu paleta ideal y prendas clave.
                        </p>
                        <motion.button
                            className="btn-start"
                            onClick={() => setShowPrivacyModal(true)}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            Comenzar
                        </motion.button>
                    </div>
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
                        onShowVideo={() => setIsVideoExpanded(true)}
                    />

                    {showTutorial && (
                        <TutorialOverlay
                            targetId="sidebar-toggle-group"
                            text="Usa estos botones para elegir tu método de captura. Puedes subir una imagen o usar la cámara para que nuestra IA te evalúe."
                            onClose={() => {
                                setShowTutorial(false);
                                setTutorialFinished(true);
                            }}
                        />
                    )}

                    <main className="content-area">
                        {loading && <AnalysisLoader />}

                        {!loading && !recommendation && (
                            <div className="capture-container scale-in">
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
                                    <div className="results-actions" style={{ textAlign: 'center', marginTop: '3rem', padding: '2.5rem', background: 'color-mix(in srgb, var(--primary-color) 8%, transparent)', borderRadius: '24px', border: '1px solid color-mix(in srgb, var(--primary-color) 20%, transparent)', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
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
                                    className="image-fixed-sidebar fade-in"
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
                                    if (sessionId) {
                                        await submitFeedback(sessionId, rating, comments);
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
                    <PrintTemplate userName={userName} image={image} recommendation={recommendation} />
                </div>
            )}

            <AnimatePresence>
                {isVideoExpanded && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        style={{
                            position: 'fixed',
                            top: 0, left: 0, right: 0, bottom: 0,
                            background: 'rgba(0,0,0,0.85)',
                            backdropFilter: 'blur(10px)',
                            zIndex: 10000,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '1.5rem'
                        }}
                        onClick={() => setIsVideoExpanded(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.8, opacity: 0 }}
                            transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                            style={{
                                position: 'relative',
                                width: '100%',
                                maxWidth: '900px',
                                aspectRatio: '16/9',
                                background: '#000',
                                borderRadius: '24px',
                                overflow: 'hidden',
                                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px color-mix(in srgb, var(--primary-color) 40%, transparent)'
                            }}
                            onClick={e => e.stopPropagation()}
                        >
                            <button
                                onClick={() => setIsVideoExpanded(false)}
                                style={{
                                    position: 'absolute',
                                    top: '1.5rem', right: '1.5rem',
                                    background: 'rgba(255,255,255,0.1)',
                                    border: '1px solid rgba(255,255,255,0.2)',
                                    color: 'white',
                                    width: '44px', height: '44px',
                                    borderRadius: '50%',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    cursor: 'pointer', zIndex: 10,
                                    backdropFilter: 'blur(5px)',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = 'var(--primary-color)';
                                    e.currentTarget.style.transform = 'scale(1.1)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                                    e.currentTarget.style.transform = 'scale(1)';
                                }}
                            >
                                <X size={24} />
                            </button>
                            <video
                                autoPlay
                                controls
                                playsInline
                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                            >
                                <source src="/videos/tutorial.mp4" type="video/mp4" />
                            </video>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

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
