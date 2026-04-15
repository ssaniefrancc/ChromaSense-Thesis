import { Sparkles, Upload, Camera } from 'lucide-react'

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
            </div>
        </aside>
    )
}
