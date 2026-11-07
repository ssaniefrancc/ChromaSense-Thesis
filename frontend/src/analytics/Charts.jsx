import { useEffect, useRef, useState } from 'react'

let plotlyPromise
const getPlotly = () => (plotlyPromise ||= import('plotly.js-dist-min').then((m) => m.default || m))
const axis = {
    gridcolor: 'rgba(186,215,247,.1)',
    zeroline: false,
    tickfont: { color: '#9da7ba', size: 11 },
    title: { font: { color: '#9da7ba' } },
}
const layout = {
    autosize: true,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    font: { family: 'Inter, Arial, sans-serif', color: '#d1e4fa', size: 12 },
    margin: { l: 46, r: 20, t: 24, b: 44 },
    xaxis: axis,
    yaxis: axis,
    hoverlabel: { bgcolor: '#141b29', bordercolor: '#35435b', font: { color: '#d1e4fa' } },
    legend: { font: { color: '#c7d3ea', size: 11 } },
    uirevision: 'analytics',
}

export function Plot({ data, options = {}, height = 330, label }) {
    const host = useRef(null)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)
    useEffect(() => {
        let alive = true
        let plotly
        let observer
        const node = host.current
        setError('')
        setLoading(true)
        getPlotly()
            .then(async (lib) => {
                if (!alive) return
                plotly = lib
                await lib.react(
                    node,
                    data,
                    { ...layout, ...options, height },
                    {
                        responsive: true,
                        displaylogo: false,
                        scrollZoom: false,
                        modeBarButtonsToRemove: ['sendDataToCloud'],
                        toImageButtonOptions: {
                            format: 'png',
                            filename: 'chromasense_grafico',
                            scale: 2,
                        },
                    },
                )
                if (!alive) {
                    lib.purge(node)
                    return
                }
                observer = new ResizeObserver(() => {
                    if (node.isConnected) lib.Plots.resize(node).catch(() => {})
                })
                observer.observe(node)
                setLoading(false)
            })
            .catch(() => {
                if (alive) {
                    setError(
                        'No se pudo mostrar el gráfico. Recarga la página para intentarlo de nuevo.',
                    )
                    setLoading(false)
                }
            })
        return () => {
            alive = false
            observer?.disconnect()
            if (plotly) plotly.purge(node)
        }
    }, [data, options, height])
    return (
        <div className="an-plot" style={{ minHeight: height }} role="img" aria-label={label}>
            {loading && (
                <span className="an-chart-loading" role="status">
                    Preparando gráfico…
                </span>
            )}
            {error && (
                <p className="an-chart-error" role="alert">
                    {error}
                </p>
            )}
            <div ref={host} style={{ width: '100%', minWidth: 0, height }} />
        </div>
    )
}
