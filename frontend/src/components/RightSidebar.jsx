import { Sparkles, Upload, Camera } from 'lucide-react'

export function RightSidebar({ inputMode, setInputMode }) {
    return (
        <aside className="right-sidebar slide-in-right">
            <div className="sidebar-logo">
                <Sparkles size={28} style={{ display: 'inline', marginRight: '12px', color: 'var(--primary-color)' }} />
                <span>Chroma Sense</span>
            </div>

            <div className="sidebar-content">
                <p className="sidebar-description">
                    Selecciona el método de captura para analizar tu colorimetría.
                </p>

                <div className="sidebar-toggle">
                    <button
                        className={`sidebar-btn ${inputMode === 'upload' ? 'active' : ''}`}
                        onClick={() => setInputMode('upload')}
                    >
                        <Upload size={20} />
                        <span>Subir Imagen</span>
                    </button>
                    <button
                        className={`sidebar-btn ${inputMode === 'camera' ? 'active' : ''}`}
                        onClick={() => setInputMode('camera')}
                    >
                        <Camera size={20} />
                        <span>Usar Cámara</span>
                    </button>
                </div>
            </div>
        </aside>
    )
}
