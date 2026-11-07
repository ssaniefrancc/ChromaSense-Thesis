export const SEASONS = [
    'Primavera Clara',
    'Primavera Verdadera',
    'Primavera Brillante',
    'Verano Claro',
    'Verano Verdadero',
    'Verano Suave',
    'Otoño Suave',
    'Otoño Verdadero',
    'Otoño Profundo',
    'Invierno Profundo',
    'Invierno Verdadero',
    'Invierno Brillante',
]
export const COLORS = [
    '#f9d65c',
    '#ff8c69',
    '#85df69',
    '#79d7e8',
    '#6bafff',
    '#c4a4ed',
    '#c9b67a',
    '#e99a45',
    '#b76e52',
    '#df78bc',
    '#638cff',
    '#a78bfa',
]
export const seasonColor = (season) => COLORS[SEASONS.indexOf(season)] || '#9da7ba'
export const formatDate = (value) =>
    value
        ? new Intl.DateTimeFormat('es-PY').format(new Date(`${value.slice(0, 10)}T12:00:00`))
        : 'Sin fecha'
export const defaultFilters = {
    start: '',
    end: '',
    seasons: null,
    kind: 'all',
    minRating: 0,
    search: '',
}

export function filterRecords(records, filters) {
    return records.filter(
        (row) =>
            (!filters.start || row.createdAt?.slice(0, 10) >= filters.start) &&
            (!filters.end || row.createdAt?.slice(0, 10) <= filters.end) &&
            (filters.kind === 'all' || row.kind === filters.kind) &&
            (filters.seasons === null || filters.seasons.includes(row.season || 'Sin estación')) &&
            (row.rating || 0) >= Number(filters.minRating) &&
            (!filters.search.trim() ||
                `${row.name} ${row.id} ${row.season || ''}`
                    .toLocaleLowerCase('es')
                    .includes(filters.search.trim().toLocaleLowerCase('es'))),
    )
}
export function filterQuery(filters) {
    const q = new URLSearchParams({ kind: filters.kind, min_rating: String(filters.minRating) })
    if (filters.start) q.set('start', filters.start)
    if (filters.end) q.set('end', filters.end)
    if (filters.search.trim()) q.set('q', filters.search.trim())
    if (filters.seasons !== null)
        (filters.seasons.length ? filters.seasons : ['__none__']).forEach((s) =>
            q.append('season', s),
        )
    return q.toString()
}
export function metrics(records) {
    const rated = records.filter((r) => Number.isFinite(r.rating) && r.rating >= 1 && r.rating <= 5)
    const counts = records.reduce((result, row) => {
        if (row.season) result[row.season] = (result[row.season] || 0) + 1
        return result
    }, {})
    const top = Object.keys(counts).sort(
        (a, b) => counts[b] - counts[a] || a.localeCompare(b, 'es'),
    )[0]
    return {
        total: records.length,
        rating: rated.length ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : null,
        rated: rated.length,
        simulated: rated.filter((r) => r.ratingSource === 'simulated').length,
        top,
        users: new Set(records.map((r) => r.participantId).filter(Boolean)).size,
    }
}
export function dailyActivity(records) {
    const counts = {}
    for (const r of records)
        if (r.createdAt) {
            const key = r.createdAt.slice(0, 10)
            counts[key] = (counts[key] || 0) + 1
        }
    const dates = Object.keys(counts).sort()
    if (!dates.length) return { x: [], y: [] }
    const x = []
    const y = []
    const current = new Date(dates[0] + 'T00:00:00Z')
    const end = new Date(dates.at(-1) + 'T00:00:00Z')
    while (current <= end) {
        const day = current.toISOString().slice(0, 10)
        x.push(day)
        y.push(counts[day] || 0)
        current.setUTCDate(current.getUTCDate() + 1)
    }
    return { x, y }
}
export function rgb(hex) {
    return /^#[a-f\d]{6}$/i.test(hex || '')
        ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
        : null
}
