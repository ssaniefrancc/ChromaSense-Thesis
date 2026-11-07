import { SEASONS, seasonColor, dailyActivity, rgb } from './utils'

const plain = (text) =>
    String(text ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')

export function makeCharts(records) {
    const activity = dailyActivity(records)
    const categories = [
        ...new Set([...SEASONS, ...records.map((r) => r.season || 'Sin estación')]),
    ].filter((s) => records.some((r) => (r.season || 'Sin estación') === s))
    const count = categories.map(
        (s) => records.filter((r) => (r.season || 'Sin estación') === s).length,
    )
    const scatter = []
    const boxes = []
    for (const season of categories) {
        const group = records.filter(
            (r) => (r.season || 'Sin estación') === season && rgb(r.colors?.detected?.skin),
        )
        if (!group.length) continue
        const values = group.map((r) => rgb(r.colors.detected.skin))
        scatter.push({
            type: 'scatter3d',
            mode: 'markers',
            name: season,
            x: values.map((v) => v[0]),
            y: values.map((v) => v[1]),
            z: values.map((v) => v[2]),
            text: group.map((r) => `${plain(r.name)}<br>${r.colors.detected.skin}`),
            marker: {
                size: 5.5,
                opacity: 0.95,
                color: seasonColor(season),
                line: { color: '#e3edff', width: 0.7 },
            },
            hovertemplate: '%{text}<br>R %{x} · G %{y} · B %{z}<extra>%{fullData.name}</extra>',
        })
        boxes.push({
            type: 'box',
            name: season,
            y: values.map((v) => v[1]),
            marker: { color: seasonColor(season) },
            line: { width: 1.5 },
            boxpoints: 'outliers',
            fillcolor: seasonColor(season),
            opacity: 0.8,
        })
    }
    const grid3d = {
        showbackground: true,
        showgrid: true,
        gridcolor: '#50647e',
        gridwidth: 1.5,
        showline: true,
        linecolor: '#9ab4d4',
        linewidth: 2,
        zeroline: false,
        ticks: 'outside',
        tickfont: { color: '#c7d3ea', size: 11 },
        nticks: 6,
    }
    return {
        activity: [
            {
                type: 'scatter',
                mode: 'lines+markers',
                x: activity.x,
                y: activity.y,
                line: { color: '#98c0ef', width: 2.5 },
                marker: { size: 5 },
                fill: 'tozeroy',
                fillcolor: 'rgba(152,192,239,.07)',
                hovertemplate: '%{x|%d/%m/%Y}<br>%{y} sesiones<extra></extra>',
            },
        ],
        distribution: [
            {
                type: 'pie',
                labels: categories,
                values: count,
                hole: 0.68,
                sort: false,
                textinfo: 'percent',
                textfont: { size: 11 },
                marker: {
                    colors: categories.map(seasonColor),
                    line: { color: '#0c101b', width: 3 },
                },
                hovertemplate: '%{label}<br>%{value} registros · %{percent}<extra></extra>',
            },
        ],
        scatter,
        boxes,
        scene: {
            bgcolor: '#080d17',
            aspectmode: 'cube',
            camera: { eye: { x: 1.55, y: 1.45, z: 1.15 } },
            xaxis: {
                ...grid3d,
                title: { text: 'Rojo (R)', font: { color: '#d1e4fa', size: 12 } },
                backgroundcolor: '#142033',
            },
            yaxis: {
                ...grid3d,
                title: { text: 'Verde (G)', font: { color: '#d1e4fa', size: 12 } },
                backgroundcolor: '#111b2b',
            },
            zaxis: {
                ...grid3d,
                title: { text: 'Azul (B)', font: { color: '#d1e4fa', size: 12 } },
                backgroundcolor: '#0d1625',
            },
        },
    }
}
