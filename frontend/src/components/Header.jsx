import { Sparkles } from 'lucide-react'

export function Header() {
    return (
        <header className="app-header">
            <div className="logo">
                <Sparkles size={24} style={{ display: 'inline', marginRight: '8px' }} />
                ChromaSense
            </div>
            <nav>
                {/* Placeholder for nav items if needed */}
            </nav>
        </header>
    )
}
