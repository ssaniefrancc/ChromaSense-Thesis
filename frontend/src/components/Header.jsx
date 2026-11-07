import { Sparkles, ArrowUpRight } from 'lucide-react'

export function Header({ showAnalytics = false }) {
    return (
        <header className="app-header">
            <a className="brand" href="/" aria-label="ChromaSense, inicio">
                <Sparkles size={27} />
                <span>chroma<span className="brand-light">sense</span><sup>®</sup></span>
            </a>
            {showAnalytics && <a className="analytics-link" href="/analytics/">Analítica <ArrowUpRight size={16} /></a>}
        </header>
    )
}
