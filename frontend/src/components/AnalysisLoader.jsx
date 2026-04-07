import { Loader2 } from 'lucide-react'

export function AnalysisLoader() {
    return (
        <div style={{ textAlign: 'center', margin: '4rem 0' }}>
            <Loader2 className="loading-spinner" />
            <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>
                Analizando rasgos faciales...
            </p>
        </div>
    )
}
