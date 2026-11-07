export const chartOptions = {
    showlegend: false,
    xaxis: { gridcolor: 'rgba(186,215,247,.08)', tickformat: '%d/%m', zeroline: false },
    yaxis: {
        gridcolor: 'rgba(186,215,247,.08)',
        zeroline: false,
        rangemode: 'tozero',
        dtick: 1,
        title: { text: 'Registros', font: { size: 11 } },
    },
}

export const pieOptions = { showlegend: false, margin: { l: 12, r: 12, t: 16, b: 16 } }

export const boxOptions = {
    showlegend: false,
    xaxis: { tickangle: -25, automargin: true, gridcolor: 'rgba(186,215,247,.08)' },
    yaxis: {
        title: { text: 'Intensidad del canal verde (0–255)', font: { size: 11 } },
        gridcolor: 'rgba(186,215,247,.1)',
    },
    margin: { l: 60, r: 20, t: 24, b: 120 },
}
