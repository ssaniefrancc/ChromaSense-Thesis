import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import './index.css'
import { Sidebar } from './components/Sidebar'
import { UploadZone } from './components/UploadZone'
import { Results } from './components/Results'
import { AnalysisLoader } from './components/AnalysisLoader'
import { WebcamCapture } from './components/WebcamCapture'
import { InitialSurvey } from './components/InitialSurvey'
import { FinalSurvey } from './components/FinalSurvey'
import { PrintTemplate } from './components/PrintTemplate'
import { analyzeImage, createSession, submitFeedback } from './services/api'

import { AnimatedBackground } from './components/AnimatedBackground'

function App() {
    const [hasStarted, setHasStarted] = useState(false)
    const [image, setImage] = useState(null)
    const [recommendation, setRecommendation] = useState(null)
    const [loading, setLoading] = useState(false)
    const [inputMode, setInputMode] = useState('upload')
    const [showInitialSurvey, setShowInitialSurvey] = useState(false)
    const [showFinalSurvey, setShowFinalSurvey] = useState(false)
    const [sessionId, setSessionId] = useState(null)
    const [userName, setUserName] = useState('')

    const clearImage = () => {
        setImage(null)
        setRecommendation(null)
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
            }
        } catch (error) {
            console.error('Error:', error)
            alert('Hubo un error al procesar la imagen. Asegúrate que el backend esté corriendo.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="app-container">
            <AnimatedBackground />
            {!hasStarted ? (
                <div className="welcome-screen slide-up">
                    <div className="welcome-content">
                        <div className="welcome-logo-container">
                            <Sparkles size={64} className="welcome-logo-icon" />
                        </div>
                        <h1 className="hero-title">Descubre tu Potencial</h1>
                        <p className="hero-subtitle">
                            Sube tu foto o usa la cámara para que nuestra IA analice tus rasgos, recomendándote tu paleta ideal y prendas clave.
                        </p>
                        <button 
                            className="btn-start"
                            onClick={() => setShowInitialSurvey(true)}
                        >
                            Comenzar
                        </button>
                    </div>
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
                            }}
                            onSkip={() => {
                                setShowInitialSurvey(false);
                                setHasStarted(true);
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
                    />

                    <main className="content-area">
                        {loading && <AnalysisLoader />}

                        {!loading && !recommendation && (
                            <div className="capture-container scale-in">
                                {inputMode === 'upload' ? (
                                    <UploadZone
                                        onFileSelected={processFile}
                                        image={image}
                                        clearImage={clearImage}
                                    />
                                ) : (
                                    <WebcamCapture onPhotoTaken={processFile} />
                                )}
                            </div>
                        )}

                        {!loading && recommendation && (
                            <div className="analysis-layout slide-up">
                                <div className="results-scrollable">
                                    <Results recommendation={recommendation} />
                                    <div className="results-actions" style={{textAlign: 'center', marginTop: '2rem'}}>
                                        <button className="btn-action-glow" onClick={() => setShowFinalSurvey(true)}>
                                            Finalizar y Valorar Experiencia
                                        </button>
                                    </div>
                                </div>
                                <div className="image-fixed-sidebar fade-in">
                                    <h3 className="sidebar-title">Fotografía Analizada</h3>
                                    <img src={image} alt="Usuario" className="fixed-preview-img" />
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
                                }}
                                onCancel={() => setShowFinalSurvey(false)}
                            />
                        )}
                    </main>
                    <PrintTemplate userName={userName} image={image} recommendation={recommendation} />
                </div>
            )}
        </div>
    )
}

export default App
