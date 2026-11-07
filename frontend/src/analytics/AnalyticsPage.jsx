import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    ArrowUpRight,
    BarChart3,
    Palette,
    ListFilter,
    RefreshCw,
    Download,
    Search,
    ScanFace,
} from 'lucide-react'
import { analyticsRequest } from './api'
import { defaultFilters, filterRecords, filterQuery, metrics, SEASONS } from './utils'
import { makeCharts } from './chartData'
import Login from './components/Login'
import SessionDetail from './components/SessionDetail'
import AnalyticsSidebar from './components/AnalyticsSidebar'
import AnalyticsMetrics from './components/AnalyticsMetrics'
import OverviewSection from './sections/OverviewSection'
import ChromaticSection from './sections/ChromaticSection'
import SessionsSection from './sections/SessionsSection'

const initialSessionError =
    'No se pudo conectar con el servidor. Comprueba que el proyecto esté iniciado e inténtalo de nuevo.'

export default function AnalyticsPage() {
    // Estado de acceso y datos del dashboard.
    const [session, setSession] = useState(null)
    const [checking, setChecking] = useState(true)
    const [sessionError, setSessionError] = useState('')
    const [records, setRecords] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [updated, setUpdated] = useState(null)
    const [filters, setFilters] = useState(defaultFilters)
    const [tab, setTab] = useState('overview')
    const [autoRefresh, setAutoRefresh] = useState(true)
    const [selected, setSelected] = useState(null)
    const [page, setPage] = useState(0)
    const [sort, setSort] = useState({ key: 'createdAt', direction: -1 })
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [exporting, setExporting] = useState(false)
    const requestRef = useRef(null)

    // Autenticación, carga inicial y actualización periódica.
    const clearSession = useCallback(() => {
        requestRef.current?.abort()
        setSession(null)
        setRecords([])
        setSelected(null)
        setError('')
        setSessionError('Tu sesión terminó. Inicia sesión nuevamente.')
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        analyticsRequest('/session', { signal: controller.signal })
            .then(setSession)
            .catch((e) => {
                if (e.name !== 'AbortError' && e.status !== 401)
                    setSessionError(e.status === 503 ? e.message : initialSessionError)
            })
            .finally(() => {
                if (!controller.signal.aborted) setChecking(false)
            })
        return () => controller.abort()
    }, [])

    const refresh = useCallback(async () => {
        requestRef.current?.abort()
        const controller = new AbortController()
        requestRef.current = controller
        setLoading(true)
        setError('')
        try {
            const data = await analyticsRequest('/records', { signal: controller.signal })
            setRecords(data.records)
            setUpdated(new Date())
        } catch (e) {
            if (e.name === 'AbortError') return
            if (e.status === 401) clearSession()
            else setError(e.message)
        } finally {
            if (!controller.signal.aborted) setLoading(false)
        }
    }, [clearSession])

    useEffect(() => {
        if (!session) return
        refresh()
        return () => requestRef.current?.abort()
    }, [session?.username, refresh])

    useEffect(() => {
        if (!session || !autoRefresh) return
        const timer = setInterval(refresh, 30000)
        return () => clearInterval(timer)
    }, [session?.username, autoRefresh, refresh])

    useEffect(() => {
        if (!session) return
        const timer = setTimeout(clearSession, Math.max(0, session.expiresAt * 1000 - Date.now()))
        return () => clearTimeout(timer)
    }, [session, clearSession])

    useEffect(() => {
        setPage(0)
    }, [filters])

    useEffect(() => {
        document.title = 'ChromaSense · Analítica'
    }, [])

    // Datos derivados: filtros, indicadores, gráficos y paginación.
    const visible = useMemo(() => filterRecords(records, filters), [records, filters])
    const kpis = useMemo(() => metrics(visible), [visible])
    const charts = useMemo(() => makeCharts(visible), [visible])
    const seasons = useMemo(
        () =>
            [...new Set([...SEASONS, ...records.map((r) => r.season || 'Sin estación')])].filter(
                (s) => records.some((r) => (r.season || 'Sin estación') === s),
            ),
        [records],
    )
    const sceneOptions = useMemo(
        () => ({
            scene: charts.scene,
            margin: { l: 0, r: 0, t: 20, b: 0 },
            legend: { orientation: 'h', y: -0.08, font: { size: 10, color: '#c7d3ea' } },
        }),
        [charts],
    )
    const sorted = useMemo(
        () =>
            [...visible].sort((a, b) => {
                const av = a[sort.key] ?? ''
                const bv = b[sort.key] ?? ''
                return (
                    (typeof av === 'number' && typeof bv === 'number'
                        ? av - bv
                        : String(av).localeCompare(String(bv), 'es')) * sort.direction
                )
            }),
        [visible, sort],
    )
    const pageCount = Math.max(1, Math.ceil(sorted.length / 12))
    const safePage = Math.min(page, pageCount - 1)
    const pageRows = sorted.slice(safePage * 12, safePage * 12 + 12)

    // Acciones de filtros, sesión y exportación.
    const setFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
    const toggleSeason = (season) =>
        setFilters((current) => {
            const chosen = current.seasons ?? seasons
            return {
                ...current,
                seasons: chosen.includes(season)
                    ? chosen.filter((s) => s !== season)
                    : [...chosen, season],
            }
        })

    const logout = async () => {
        try {
            await analyticsRequest('/logout', {
                method: 'POST',
                headers: { 'X-CSRF-Token': session.csrfToken },
            })
            setSession(null)
            setRecords([])
            setSelected(null)
            setSessionError('')
            setFilters(defaultFilters)
        } catch (e) {
            if (e.status === 401) clearSession()
            else setError(e.message)
        }
    }

    const download = async () => {
        setExporting(true)
        try {
            const response = await fetch(`/api/analytics/export?${filterQuery(filters)}`, {
                credentials: 'same-origin',
            })
            if (!response.ok) {
                if (response.status === 401) {
                    clearSession()
                    return
                }
                const body = await response.json().catch(() => ({}))
                throw new Error(body.error || 'No se pudo descargar el archivo.')
            }
            const url = URL.createObjectURL(await response.blob())
            const link = document.createElement('a')
            link.href = url
            link.download = `chromasense_${new Date().toISOString().slice(0, 10)}.csv`
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 1000)
        } catch (e) {
            setError(e.message)
        } finally {
            setExporting(false)
        }
    }

    // Pantallas de espera, acceso y contenido principal.
    if (checking || !session)
        return (
            <Login
                checking={checking}
                onLogin={(value) => {
                    setSessionError('')
                    setSession(value)
                }}
                error={sessionError}
            />
        )
    const invalidDates = filters.start && filters.end && filters.start > filters.end
    const emptyState = !visible.length ? (
        <div className="an-empty" role="status">
            <Search size={30} />
            <h2>{records.length ? 'No hay coincidencias.' : 'Todavía no hay análisis.'}</h2>
            <p>
                {records.length
                    ? 'Prueba otra búsqueda o ajusta los filtros.'
                    : 'Las sesiones aparecerán aquí cuando se registren en la aplicación.'}
            </p>
            {records.length > 0 && (
                <button className="an-button" onClick={() => setFilters(defaultFilters)}>
                    Restablecer filtros
                </button>
            )}
        </div>
    ) : null
    return (
        <div className="an-app">
            <AnalyticsSidebar
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
                logout={logout}
                filters={filters}
                setFilter={setFilter}
                seasons={seasons}
                toggleSeason={toggleSeason}
                setFilters={setFilters}
                refresh={refresh}
                loading={loading}
                autoRefresh={autoRefresh}
                setAutoRefresh={setAutoRefresh}
            />
            {sidebarOpen && (
                <button
                    className="an-mobile-backdrop"
                    aria-label="Cerrar filtros"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
            <main className="an-main">
                <div className="an-topline">
                    <span>CHROMASENSE / ANALÍTICA</span>
                    <span className="an-connection">
                        <i />
                        {updated
                            ? `Actualizado ${updated.toLocaleTimeString('es-PY', { hour: '2-digit', minute: '2-digit' })}`
                            : 'Conectado'}
                    </span>
                    <button
                        className="an-button an-mobile-only"
                        onClick={() => setSidebarOpen(true)}
                    >
                        <ListFilter size={15} /> Filtros
                    </button>
                </div>
                <header className="an-page-heading">
                    <div>
                        <span className="an-eyebrow">UNA PERSPECTIVA MÁS CLARA</span>
                        <h1>Una mirada a tus datos.</h1>
                        <p>
                            Explora las sesiones, descubre patrones de color
                            <br className="an-desktop-break" /> y conoce cada análisis en
                            profundidad.
                        </p>
                    </div>
                    <button
                        className="an-button an-export"
                        onClick={download}
                        disabled={exporting || !visible.length || invalidDates || Boolean(error)}
                    >
                        <Download size={16} />
                        {exporting ? 'Preparando…' : 'Exportar datos'}
                        <ArrowUpRight size={15} />
                    </button>
                </header>
                <div className="an-tablist" role="tablist" aria-label="Secciones de analítica">
                    {[
                        ['overview', 'Vista general', BarChart3],
                        ['colors', 'Análisis cromático', Palette],
                        ['sessions', 'Explorar sesiones', ScanFace],
                    ].map(([key, label, Icon]) => (
                        <button
                            key={key}
                            id={`tab-${key}`}
                            role="tab"
                            aria-selected={tab === key}
                            aria-controls={`panel-${key}`}
                            tabIndex={tab === key ? 0 : -1}
                            onKeyDown={(event) => {
                                if (
                                    ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
                                ) {
                                    event.preventDefault()
                                    const keys = ['overview', 'colors', 'sessions']
                                    const index =
                                        event.key === 'Home'
                                            ? 0
                                            : event.key === 'End'
                                              ? 2
                                              : (keys.indexOf(tab) +
                                                    (event.key === 'ArrowRight' ? 1 : 2)) %
                                                3
                                    setTab(keys[index])
                                    document.getElementById(`tab-${keys[index]}`)?.focus()
                                }
                            }}
                            onClick={() => setTab(key)}
                        >
                            <Icon size={15} />
                            {label}
                        </button>
                    ))}
                </div>
                {error && (
                    <div className="an-alert an-fetch-error" role="alert">
                        <span>{error}</span>
                        <button className="an-text-link" onClick={refresh}>
                            Reintentar
                        </button>
                    </div>
                )}
                {invalidDates && (
                    <div className="an-alert" role="alert">
                        La fecha inicial debe ser anterior o igual a la fecha final.
                    </div>
                )}
                {loading && !updated ? (
                    <div className="an-empty" role="status">
                        <RefreshCw className="an-spin" />
                        <h2>Cargando análisis…</h2>
                        <p>Estamos reuniendo tus datos.</p>
                    </div>
                ) : (
                    <section
                        role="tabpanel"
                        id={`panel-${tab}`}
                        aria-labelledby={`tab-${tab}`}
                        tabIndex={0}
                        className="an-tabpanel"
                    >
                        <AnalyticsMetrics kpis={kpis} visible={visible} />
                        {tab === 'sessions' ? (
                            <SessionsSection
                                filters={filters}
                                setFilter={setFilter}
                                sort={sort}
                                setSort={setSort}
                                setPage={setPage}
                                pageRows={pageRows}
                                setSelected={setSelected}
                                safePage={safePage}
                                sorted={sorted}
                                pageCount={pageCount}
                                emptyState={emptyState}
                            />
                        ) : (
                            emptyState ||
                            (tab === 'overview' ? (
                                <OverviewSection charts={charts} />
                            ) : (
                                <ChromaticSection
                                    charts={charts}
                                    sceneOptions={sceneOptions}
                                    visible={visible}
                                    setSelected={setSelected}
                                />
                            ))
                        )}
                    </section>
                )}
                <footer className="an-page-footer">
                    <span>ChromaSense® · Estudio de datos</span>
                    <span>
                        Las valoraciones simuladas se identifican y se incluyen en la media
                        combinada; no son respuestas de usuarios.
                    </span>
                </footer>
            </main>
            {selected && (
                <SessionDetail
                    id={selected}
                    onClose={() => setSelected(null)}
                    onUnauthorized={clearSession}
                />
            )}
        </div>
    )
}
