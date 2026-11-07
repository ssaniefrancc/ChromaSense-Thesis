import { Search, ArrowUpRight, Star, ArrowLeft, ArrowRight } from 'lucide-react'
import { formatDate, seasonColor } from '../utils'

export default function SessionsSection({
    filters,
    setFilter,
    sort,
    setSort,
    setPage,
    pageRows,
    setSelected,
    safePage,
    sorted,
    pageCount,
    emptyState,
}) {
    return (
        <article className="an-card an-table-card">
            <div className="an-card-heading">
                <div>
                    <span className="an-eyebrow">CADA ANÁLISIS TIENE SU HISTORIA</span>
                    <h2>Explorar sesiones</h2>
                </div>
                <label className="an-search">
                    <Search size={16} />
                    <input
                        type="search"
                        placeholder="Buscar persona, registro o estación"
                        aria-label="Buscar registros"
                        value={filters.search}
                        onChange={(e) => setFilter('search', e.target.value)}
                    />
                </label>
            </div>
            {emptyState ?? (
                <>
                    <div className="an-table-scroll">
                        <table>
                            <thead>
                                <tr>
                                    {[
                                        ['id', 'Registro'],
                                        ['name', 'Persona / muestra'],
                                        ['kind', 'Tipo'],
                                        ['season', 'Estación'],
                                        ['rating', 'Valoración'],
                                        ['createdAt', 'Fecha'],
                                    ].map(([key, label]) => (
                                        <th
                                            key={key}
                                            scope="col"
                                            aria-sort={
                                                sort.key === key
                                                    ? sort.direction === 1
                                                        ? 'ascending'
                                                        : 'descending'
                                                    : 'none'
                                            }
                                        >
                                            <button
                                                onClick={() => {
                                                    setSort((current) => ({
                                                        key,
                                                        direction:
                                                            current.key === key
                                                                ? -current.direction
                                                                : 1,
                                                    }))
                                                    setPage(0)
                                                }}
                                            >
                                                {label}
                                                {sort.key === key
                                                    ? sort.direction === 1
                                                        ? ' ↑'
                                                        : ' ↓'
                                                    : ''}
                                            </button>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {pageRows.map((row) => (
                                    <tr key={row.id}>
                                        <td>
                                            <button
                                                className="an-record-id"
                                                onClick={() => setSelected(row.id)}
                                            >
                                                {row.id}
                                            </button>
                                        </td>
                                        <td>
                                            <button
                                                className="an-record-name"
                                                onClick={() => setSelected(row.id)}
                                            >
                                                {row.name}
                                                <ArrowUpRight size={12} />
                                            </button>
                                        </td>
                                        <td>
                                            <span className="an-tag">
                                                {row.kind === 'reference' ? 'Referencia' : 'Sesión'}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="an-season-name">
                                                <i
                                                    style={{ background: seasonColor(row.season) }}
                                                />
                                                {row.season || 'Sin estación'}
                                            </span>
                                        </td>
                                        <td>
                                            {row.rating != null ? (
                                                <span className="an-table-rating">
                                                    <Star size={11} />
                                                    {row.rating} / 5
                                                    {row.ratingSource === 'simulated' && (
                                                        <small className="an-tag">Simulada</small>
                                                    )}
                                                </span>
                                            ) : (
                                                <span className="an-muted">Sin calificar</span>
                                            )}
                                        </td>
                                        <td>{formatDate(row.createdAt)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="an-pagination">
                        <span>
                            {safePage * 12 + 1}–{Math.min((safePage + 1) * 12, sorted.length)} de{' '}
                            {sorted.length} registros
                        </span>
                        <div>
                            <button
                                className="an-icon-button"
                                aria-label="Página anterior"
                                disabled={safePage === 0}
                                onClick={() => setPage(safePage - 1)}
                            >
                                <ArrowLeft size={16} />
                            </button>
                            <span>
                                {safePage + 1} / {pageCount}
                            </span>
                            <button
                                className="an-icon-button"
                                aria-label="Página siguiente"
                                disabled={safePage >= pageCount - 1}
                                onClick={() => setPage(safePage + 1)}
                            >
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    </div>
                </>
            )}
        </article>
    )
}
