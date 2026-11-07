import { ArrowLeft, LogOut, RefreshCw, SlidersHorizontal, X } from 'lucide-react'
import { defaultFilters, seasonColor } from '../utils'
import Brand from './Brand'

export default function AnalyticsSidebar({
    sidebarOpen,
    setSidebarOpen,
    logout,
    filters,
    setFilter,
    seasons,
    toggleSeason,
    setFilters,
    refresh,
    loading,
    autoRefresh,
    setAutoRefresh,
}) {
    return (
        <aside
            className={`an-sidebar ${sidebarOpen ? 'is-open' : ''}`}
            aria-label="Filtros de analítica"
        >
            <div className="an-sidebar-brand">
                <Brand />
                <button
                    className="an-icon-button an-mobile-only"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="Cerrar filtros"
                >
                    <X size={18} />
                </button>
            </div>
            <p className="an-eyebrow">ESTUDIO DE DATOS</p>
            <nav className="an-side-nav">
                <a href="/" className="an-text-link">
                    <ArrowLeft size={15} /> Volver al inicio
                </a>
                <button onClick={logout} className="an-text-link">
                    <LogOut size={15} /> Cerrar sesión
                </button>
            </nav>
            <div className="an-filter-title">
                <SlidersHorizontal size={15} />
                <h2>Filtros de análisis</h2>
            </div>
            <label className="an-field">
                Tipo de registro
                <select value={filters.kind} onChange={(e) => setFilter('kind', e.target.value)}>
                    <option value="all">Todos los análisis</option>
                    <option value="session">Sesiones de usuarios</option>
                    <option value="reference">Muestras de referencia</option>
                </select>
            </label>
            <fieldset className="an-date-fields">
                <legend>Rango de fechas</legend>
                <label>
                    Desde
                    <input
                        type="date"
                        aria-label="Fecha inicial"
                        value={filters.start}
                        onChange={(e) => setFilter('start', e.target.value)}
                    />
                </label>
                <label>
                    Hasta
                    <input
                        type="date"
                        aria-label="Fecha final"
                        value={filters.end}
                        onChange={(e) => setFilter('end', e.target.value)}
                    />
                </label>
            </fieldset>
            <fieldset className="an-season-fields">
                <div className="an-filter-heading">
                    <legend>Estaciones</legend>
                    <button onClick={() => setFilter('seasons', null)}>Todas</button>
                    <button onClick={() => setFilter('seasons', [])}>Ninguna</button>
                </div>
                {seasons.length ? (
                    seasons.map((season) => (
                        <label key={season}>
                            <input
                                type="checkbox"
                                checked={
                                    filters.seasons === null || filters.seasons.includes(season)
                                }
                                onChange={() => toggleSeason(season)}
                            />
                            <span className="an-dot" style={{ background: seasonColor(season) }} />
                            {season}
                        </label>
                    ))
                ) : (
                    <span className="an-muted">Sin estaciones registradas</span>
                )}
            </fieldset>
            <label className="an-field an-rating-filter">
                Calificación mínima{' '}
                <span>{filters.minRating ? `${filters.minRating} / 5` : 'Todas'}</span>
                <input
                    type="range"
                    min="0"
                    max="5"
                    step="1"
                    value={filters.minRating}
                    onChange={(e) => setFilter('minRating', Number(e.target.value))}
                />
            </label>
            <button className="an-reset" onClick={() => setFilters(defaultFilters)}>
                Restablecer filtros
            </button>
            <div className="an-sidebar-bottom">
                <button className="an-button" onClick={refresh} disabled={loading}>
                    <RefreshCw size={15} className={loading ? 'an-spin' : ''} />{' '}
                    {loading ? 'Actualizando…' : 'Actualizar datos'}
                </button>
                <label className="an-auto-refresh">
                    <input
                        type="checkbox"
                        checked={autoRefresh}
                        onChange={(e) => setAutoRefresh(e.target.checked)}
                    />{' '}
                    Actualizar cada 30 segundos
                </label>
                <span className="an-sidebar-caption">ChromaSense · Analítica</span>
            </div>
        </aside>
    )
}
