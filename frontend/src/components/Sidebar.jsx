import { Sparkles, Upload, Camera, HelpCircle } from 'lucide-react'

export function Sidebar({ inputMode, onModeChange, hasRecommendation, tutorialFinished, onShowVideo }) {
    return (
        <aside className="left-sidebar slide-in-left">
            <div className="sidebar-logo">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <Sparkles size={28} style={{ display: 'inline', marginRight: '12px', color: 'var(--primary-color)' }} />
                    <span>ChromaSense</span>
                </div>
                
                {tutorialFinished && (
                    <div className="mobile-tutorial-icon" onClick={onShowVideo} title="Ver Tutorial">
                        <HelpCircle size={22} />
                    </div>
                )}
            </div>

            <div className="sidebar-content">
                <p className="sidebar-description">
                    Selecciona el método de captura para analizar tu colorimetría.
                </p>

                <div id="sidebar-toggle-group" className="sidebar-toggle">
                    <button
                        className={`sidebar-btn ${inputMode === 'upload' ? 'active' : ''} ${hasRecommendation ? 'disabled-btn' : ''}`}
                        onClick={() => !hasRecommendation && onModeChange('upload')}
                        style={{ opacity: hasRecommendation ? 0.5 : 1, cursor: hasRecommendation ? 'not-allowed' : 'pointer' }}
                    >
                        <Upload size={20} />
                        <span>Subir Imagen</span>
                    </button>
                    <button
                        className={`sidebar-btn ${inputMode === 'camera' ? 'active' : ''} ${hasRecommendation ? 'disabled-btn' : ''}`}
                        onClick={() => !hasRecommendation && onModeChange('camera')}
                        style={{ opacity: hasRecommendation ? 0.5 : 1, cursor: hasRecommendation ? 'not-allowed' : 'pointer' }}
                    >
                        <Camera size={20} />
                        <span>Usar Cámara</span>
                    </button>
                </div>

                {tutorialFinished && (
                    <div className="sidebar-tutorial-hover-container" onClick={onShowVideo}>
                        <div className="tutorial-hover-icon">
                            <HelpCircle size={20} />
                            <span>Ver Tutorial</span>
                        </div>
                        <div className="tutorial-hover-video-popup">
                            <video
                                autoPlay
                                loop
                                muted
                                playsInline
                                className="hover-video-element"
                            >
                                <source src="/videos/tutorial.mp4" type="video/mp4" />
                            </video>
                            <div className="tutorial-hover-text">¿Necesitas ayuda?</div>
                        </div>
                    </div>
                )}
            </div>
        </aside>
    )
}
