import { ScanFace, Star, Palette, Users } from 'lucide-react'

export default function AnalyticsMetrics({ kpis, visible }) {
    return (
        <div className="an-kpis">
            {[
                [
                    ScanFace,
                    'Análisis registrados',
                    kpis.total,
                    `${visible.filter((r) => r.kind === 'session').length} sesiones · ${visible.filter((r) => r.kind === 'reference').length} referencias`,
                ],
                [
                    Star,
                    'Valoración media',
                    kpis.rating === null ? '—' : `${kpis.rating.toFixed(1)} / 5`,
                    `${kpis.rated} valoraciones`,
                ],
                [
                    Palette,
                    'Estación predominante',
                    kpis.top || '—',
                    'Mayor presencia en la muestra',
                ],
                [Users, 'Usuarios únicos', kpis.users, 'Identificados por código de participante'],
            ].map(([Icon, title, value, note]) => (
                <article className="an-kpi" key={title}>
                    <div>
                        <span>{title}</span>
                        <Icon size={17} strokeWidth={1.4} />
                    </div>
                    <strong className={title === 'Estación predominante' ? 'an-kpi-season' : ''}>
                        {value}
                    </strong>
                    <small>{note}</small>
                </article>
            ))}
        </div>
    )
}
