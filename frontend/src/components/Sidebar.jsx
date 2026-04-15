import { Sparkles, Upload, Camera, Printer } from 'lucide-react'

export function Sidebar({ inputMode, onModeChange, hasRecommendation }) {
    return (
        <aside className="left-sidebar slide-in-left">
            <div className="sidebar-logo">
                <Sparkles size={28} style={{ display: 'inline', marginRight: '12px', color: 'var(--primary-color)' }} />
                <span>ChromaSense</span>
            </div>

            <div className="sidebar-content">
                <p className="sidebar-description">
                    Selecciona el método de captura para analizar tu colorimetría.
                </p>

                <div id="sidebar-toggle-group" className="sidebar-toggle">
                    <button
                        className={`sidebar-btn ${inputMode === 'upload' ? 'active' : ''}`}
                        onClick={() => onModeChange('upload')}
                    >
                        <Upload size={20} />
                        <span>Subir Imagen</span>
                    </button>
                    <button
                        className={`sidebar-btn ${inputMode === 'camera' ? 'active' : ''}`}
                        onClick={() => onModeChange('camera')}
                    >
                        <Camera size={20} />
                        <span>Usar Cámara</span>
                    </button>
                </div>

                {hasRecommendation && (
                    <div className="sidebar-actions slide-up" style={{marginTop: '2rem', borderTop: '1px solid rgba(255, 255, 255, 0.2)', paddingTop: '1.5rem'}}>
                        <p style={{ fontSize: '0.9rem', color: 'var(--secondary-color)', marginBottom: '1rem', textAlign: 'center', fontWeight: '500' }}>
                            ¡Guarda tus resultados! 👇
                        </p>
                        <button
                            className="sidebar-btn print-btn pulse-border-glow"
                            onClick={() => window.print()}
                        >
                            <Printer size={20} style={{minWidth: '20px'}} />
                            <span style={{fontWeight: '700'}}>Imprimir / Guardar PDF</span>
                        </button>
                    </div>
                )}
            </div>
        </aside>
    )
}
