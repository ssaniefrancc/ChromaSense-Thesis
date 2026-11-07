import { Sparkles, Upload, Camera, HelpCircle } from 'lucide-react'

export function Sidebar({ inputMode, onModeChange, hasRecommendation, tutorialFinished, onShowTutorial }) {
    return (
        <aside className="left-sidebar slide-in-left">
            <div className="sidebar-logo">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <Sparkles size={28} style={{ display: 'inline', marginRight: '12px', color: 'var(--primary-color)' }} />
                    <span>ChromaSense</span>
                </div>
                
                {tutorialFinished && (
                    <button type="button" className="mobile-tutorial-icon" onClick={onShowTutorial} title="Ver Tutorial" aria-label="Ver tutorial">
                        <HelpCircle size={22} />
                    </button>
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
                    <button type="button" className="sidebar-tutorial-hover-container tutorial-help" onClick={onShowTutorial}>
                        <span className="tutorial-hover-icon"><HelpCircle size={20} /><span>Ver Tutorial</span></span>
                    </button>
                )}
            </div>
        </aside>
    )
}
