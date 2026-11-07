import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterRecords, metrics, defaultFilters, dailyActivity, filterQuery, rgb } from './utils.js'
const rows = [
    {
        id: 'S-1',
        kind: 'session',
        participantId: 'P-001',
        name: 'Ana',
        season: 'Verano Suave',
        rating: 5,
        createdAt: '2026-06-01T12:00:00',
    },
    {
        id: 'R-1',
        kind: 'reference',
        name: 'Muestra 1',
        season: 'Otoño Suave',
        rating: null,
        createdAt: '2026-06-03T12:00:00',
    },
    {
        id: 'S-2',
        kind: 'session',
        name: 'Ana',
        season: 'Verano Suave',
        rating: null,
        createdAt: '2026-06-03T12:00:00',
    },
]
test('unrated reference samples do not add users or ratings', () => {
    const result = metrics(rows)
    assert.equal(result.total, 3)
    assert.equal(result.users, 1)
    assert.equal(result.rating, 5)
    assert.equal(result.rated, 1)
    assert.equal(result.top, 'Verano Suave')
})
test('date, season, rating and search filters compose', () => {
    assert.deepEqual(
        filterRecords(rows, {
            ...defaultFilters,
            start: '2026-06-01',
            end: '2026-06-01',
            minRating: 4,
            seasons: ['Verano Suave'],
            search: 'ana',
        }).map((r) => r.id),
        ['S-1'],
    )
    assert.equal(filterRecords(rows, { ...defaultFilters, seasons: [] }).length, 0)
    assert.equal(filterRecords(rows, { ...defaultFilters, kind: 'reference' }).length, 1)
})
test('activity includes days without records', () =>
    assert.deepEqual(dailyActivity(rows), {
        x: ['2026-06-01', '2026-06-02', '2026-06-03'],
        y: [1, 0, 2],
    }))
test('empty states and invalid colors are handled', () => {
    assert.equal(metrics([]).rating, null)
    assert.deepEqual(dailyActivity([]), { x: [], y: [] })
    assert.equal(rgb(null), null)
    assert.equal(rgb('PERLA'), null)
    assert.deepEqual(rgb('#cc9977'), [204, 153, 119])
})
test('CSV filters use the same parameters and preserve empty season selection', () => {
    const query = new URLSearchParams(
        filterQuery({ ...defaultFilters, seasons: [], search: 'Ana', minRating: 4 }),
    )
    assert.equal(query.get('season'), '__none__')
    assert.equal(query.get('q'), 'Ana')
    assert.equal(query.get('min_rating'), '4')
})

test('average includes stored ratings from every record type, excluding missing or invalid values', () => {
    const all = [
        ...rows,
        { id: 'R-2', kind: 'reference', name: 'Muestra 2', rating: 3 },
        { kind: 'session', name: 'Ana', rating: NaN },
        { kind: 'reference', rating: 0 },
        { kind: 'reference', rating: 6 },
    ]
    const result = metrics(all)
    assert.equal(result.rating, 4)
    assert.equal(result.rated, 2)
    assert.equal(result.users, 1)
    assert.equal(metrics(filterRecords(all, { ...defaultFilters, minRating: 4 })).rating, 5)
})

test('combined mean exposes how many ratings are simulated', () => {
    const values = [...rows, { id: 'R-2', kind: 'reference', rating: 3, ratingSource: 'simulated' }]
    const result = metrics(values)
    assert.equal(result.rating, 4)
    assert.equal(result.simulated, 1)
    assert.equal(result.rated - result.simulated, 1)
})

test('unique participants use stable identifiers instead of deduplicating names', () => {
    const source = [
        { kind: 'session', participantId: 'P-001', name: 'Ana' },
        { kind: 'session', participantId: 'P-002', name: 'Ana' },
        { kind: 'session', participantId: 'P-001', name: 'Ana López' },
        { kind: 'session', name: 'Sesión antigua' },
        { kind: 'reference', name: 'Referencia' },
    ]
    assert.equal(metrics(source).users, 2)
})
