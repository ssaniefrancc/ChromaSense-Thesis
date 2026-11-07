import { test, expect } from '@playwright/test'
const seasons = ['Verano Suave', 'Invierno Verdadero', 'Otoño Suave']
const records = Array.from({ length: 15 }, (_, i) => ({
    id: `${i < 12 ? 'S' : 'R'}-${i + 1}`,
    kind: i < 12 ? 'session' : 'reference',
    participantId: i < 12 ? `P-${i + 1}` : null,
    name: i < 12 ? `Persona ${i + 1}` : `Muestra de referencia ${i + 1}`,
    season: seasons[i % 3],
    rating: i < 12 ? (i % 5) + 1 : null,
    createdAt: `2026-06-${String(i + 1).padStart(2, '0')}T12:00:00`,
    colors: {
        seasonal: ['#98c0ef', '#ffffff', '#638cff'],
        detected: {
            skin: ['#cc9977', '#bbaa99', '#ba9876'][i % 3],
            hair: '#242424',
            eyes: '#665544',
        },
    },
    labelStatus: i < 12 ? null : 'heuristic_unvalidated',
}))
async function mockAPI(page, { expired = false } = {}) {
    let authenticated = false
    await page.route('**/api/analytics/**', async (route) => {
        const url = new URL(route.request().url()),
            path = url.pathname,
            body = route.request().postDataJSON()
        const auth = {
            username: 'test-admin',
            csrfToken: 'test-csrf',
            expiresAt: Date.now() / 1000 + 3600,
        }
        if (path.endsWith('/login')) {
            if (body.username === 'test-admin' && body.password === 'test-only-password') {
                authenticated = true
                return route.fulfill({ json: auth })
            }
            return route.fulfill({
                status: 401,
                json: { error: 'Usuario o contraseña incorrectos.' },
            })
        }
        if (!authenticated) return route.fulfill({ status: 401, json: { error: 'Inicia sesión.' } })
        if (path.endsWith('/session')) return route.fulfill({ json: auth })
        if (path.endsWith('/logout')) {
            authenticated = false
            return route.fulfill({ json: { success: true } })
        }
        if (expired && path.endsWith('/records'))
            return route.fulfill({ status: 401, json: { error: 'Sesión terminada.' } })
        if (path.endsWith('/export'))
            return route.fulfill({
                contentType: 'text/csv',
                body: 'Registro,Usuario\nS-1,Persona 1\n',
            })
        if (path.endsWith('/records')) return route.fulfill({ json: { records } })
        const record = records.find((r) => path.endsWith('/' + r.id))
        return route.fulfill({
            json: {
                record: {
                    ...record,
                    advice: 'Estilo: Casual | Prendas: camisa azul, abrigo gris',
                    comments: 'Una buena experiencia',
                },
            },
        })
    })
}
async function login(page) {
    await page.goto('/analytics/')
    await page.getByLabel('Usuario', { exact: true }).fill('test-admin')
    await page.getByLabel('Contraseña', { exact: true }).fill('test-only-password')
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Una mirada a tus datos.' })).toBeVisible()
    await expect(page.locator('.an-kpi').first().locator('strong')).toHaveText('15')
}
test('home link, login errors, dashboard charts and logout', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await mockAPI(page)
    await page.goto('/')
    await page.getByRole('link', { name: 'Analítica', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible()
    expect(await page.locator('script[src*="plotly"]').count()).toBe(0)
    await page.getByLabel('Usuario', { exact: true }).fill('test-admin')
    await page.getByLabel('Contraseña', { exact: true }).fill('wrong')
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('incorrectos')
    await page.getByLabel('Contraseña', { exact: true }).fill('test-only-password')
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
    await expect(page.locator('.an-kpi').first().locator('strong')).toHaveText('15')
    await expect(page.locator('.an-chart-loading')).toHaveCount(0, { timeout: 30000 })
    await page.screenshot({ path: 'test-results/analytics-desktop.png', fullPage: true })
    await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible()
    expect(errors).toEqual([])
})
test('filters, detail, pagination, CSV and empty state', async ({ page }) => {
    await mockAPI(page)
    await login(page)
    await page.getByLabel('Tipo de registro').selectOption('reference')
    await expect(page.locator('.an-kpi').first().locator('strong')).toHaveText('3')
    await expect(page.locator('.an-kpi').nth(1).locator('strong')).toHaveText('—')
    await expect(page.locator('.an-kpi').nth(3).locator('strong')).toHaveText('0')
    await page.getByRole('button', { name: 'Restablecer filtros', exact: true }).click()
    await page.getByRole('tab', { name: 'Explorar sesiones' }).click()
    await expect(page.locator('tbody tr')).toHaveCount(12)
    await page.getByRole('button', { name: 'Página siguiente' }).click()
    await expect(page.locator('tbody tr')).toHaveCount(3)
    await page.getByRole('searchbox', { name: 'Buscar registros' }).fill('Persona 1')
    await expect(page.locator('tbody tr')).toHaveCount(4)
    await page.getByRole('button', { name: 'Persona 1', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('Una buena experiencia')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Exportar datos' }).click()
    expect((await downloadPromise).suggestedFilename()).toMatch(/^chromasense_.*\.csv$/)
    const search = page.getByRole('searchbox', { name: 'Buscar registros' })
    await search.fill('no-existe')
    await expect(page.getByRole('heading', { name: 'No hay coincidencias.' })).toBeVisible()
    await expect(search).toBeFocused()
    await expect(search).toHaveValue('no-existe')
    await search.fill('Persona 1')
    await expect(page.locator('tbody tr')).toHaveCount(4)
})
test('3D chart renders with visible grid settings and survives tab navigation', async ({
    page,
}) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await mockAPI(page)
    await login(page)
    await page.getByRole('tab', { name: 'Análisis cromático' }).click()
    await expect(page.locator('.an-chart-loading')).toHaveCount(0, { timeout: 30000 })
    const plot = page.locator('.an-plot .js-plotly-plot').first()
    await expect(plot).toBeVisible()
    const grid = await plot.evaluate((node) => ({
        x: node._fullLayout.scene.xaxis.showgrid,
        y: node._fullLayout.scene.yaxis.showgrid,
        z: node._fullLayout.scene.zaxis.showgrid,
        bg: node._fullLayout.scene.xaxis.backgroundcolor,
        hasCanvas: node.querySelectorAll('canvas').length,
        title: node._fullLayout.scene.xaxis.title.text,
    }))
    expect(grid.x && grid.y && grid.z).toBe(true)
    expect(grid.hasCanvas).toBeGreaterThan(0)
    expect(grid.title).toBe('Rojo (R)')
    await page.screenshot({ path: 'test-results/analytics-3d.png', fullPage: true })
    await page.getByRole('tab', { name: 'Vista general' }).click()
    await expect(page.locator('.an-chart-loading')).toHaveCount(0, { timeout: 30000 })
    expect(errors).toEqual([])
})
test('mobile filters and details remain within viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAPI(page)
    await login(page)
    await page.getByRole('button', { name: 'Filtros', exact: true }).click()
    await expect(page.getByLabel('Tipo de registro')).toBeVisible()
    await page.getByRole('button', { name: 'Cerrar filtros', exact: true }).first().click()
    await page.getByRole('tab', { name: 'Explorar sesiones' }).click()
    await page.getByRole('button', { name: 'Persona 12', exact: true }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    const box = await page.getByRole('dialog').boundingBox()
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
    await page.getByRole('button', { name: 'Cerrar detalle' }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: 'test-results/analytics-mobile.png', fullPage: true })
})
test('expired session returns to login without leaving data visible', async ({ page }) => {
    await mockAPI(page, { expired: true })
    await page.goto('/analytics/')
    await page.getByLabel('Usuario', { exact: true }).fill('test-admin')
    await page.getByLabel('Contraseña', { exact: true }).fill('test-only-password')
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible()
    await expect(page.locator('.an-kpi')).toHaveCount(0)
})

test('real Flask API via Vite: cookies survive reload and logout revokes access', async ({
    page,
}) => {
    await page.goto('/analytics/')
    await page.getByLabel('Usuario', { exact: true }).fill('test-admin')
    await page.getByLabel('Contraseña', { exact: true }).fill('test-only-password')
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
    await expect(page.locator('.an-kpi').first().locator('strong')).toHaveText('2')
    await expect(page.locator('.an-kpi').nth(1).locator('strong')).toHaveText('5.0 / 5')
    const cookies = await page.context().cookies()
    const cookie = cookies.find((c) => c.name === 'chromasense_analytics')
    expect(cookie.httpOnly).toBe(true)
    expect(cookie.sameSite).toBe('Strict')
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Una mirada a tus datos.' })).toBeVisible()
    await expect(page.locator('.an-kpi').first().locator('strong')).toHaveText('2')
    const response = await page.request.get('/api/analytics/records')
    expect(response.status()).toBe(200)
    expect(response.headers()['access-control-allow-origin']).toBeUndefined()
    const records = (await response.json()).records
    expect(records.find((r) => r.kind === 'reference').rating).toBeNull()
    await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Iniciar sesión', exact: true })).toBeVisible()
    expect((await page.request.get('/api/analytics/records')).status()).toBe(401)
})

test('rating card shows total while table and detail retain provenance', async ({ page }) => {
    await mockAPI(page)
    const combined = records.map((r) =>
        r.kind === 'reference'
            ? { ...r, rating: 4, ratingSource: 'simulated' }
            : { ...r, ratingSource: 'survey' },
    )
    await page.route('**/api/analytics/records', (route) =>
        route.fulfill({ json: { records: combined } }),
    )
    await page.route('**/api/analytics/records/R-15', (route) =>
        route.fulfill({
            json: {
                record: { ...combined.find((r) => r.id === 'R-15'), advice: null, comments: null },
            },
        }),
    )
    await login(page)
    await expect(page.locator('.an-kpi').nth(1)).toContainText('Valoración media')
    await expect(page.locator('.an-kpi').nth(1)).toContainText('15 valoraciones')
    await page.getByLabel('Tipo de registro').selectOption('reference')
    await expect(page.locator('.an-kpi').nth(1).locator('strong')).toHaveText('4.0 / 5')
    await page.getByRole('tab', { name: 'Explorar sesiones' }).click()
    await expect(page.locator('tbody').getByText('Simulada', { exact: true })).toHaveCount(3)
    await page.getByRole('button', { name: 'R-15', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('no proviene de una encuesta')
})

test('fifty registered participants count once while legacy sessions stay visible', async ({
    page,
}) => {
    await mockAPI(page)
    const legacy = Array.from({ length: 20 }, (_, i) => ({
        ...records[i % 12],
        id: `S-${i + 1}`,
        name: `Nombre ${i % 8}`,
        participantId: null,
    }))
    const cohort = Array.from({ length: 52 }, (_, i) => ({
        ...records[i % 12],
        id: `${i < 50 ? 'P' : 'R'}-${i + 1}`,
        kind: i < 50 ? 'session' : 'reference',
        name: i < 50 ? `Participante P-${String(i + 1).padStart(3, '0')}` : `Referencia ${i + 1}`,
        participantId: i < 50 ? `P-${String(i + 1).padStart(3, '0')}` : null,
        rating: 4,
        ratingSource: 'simulated',
        origin: i < 50 ? 'reference_import' : 'reference',
    }))
    await page.route('**/api/analytics/records', (route) =>
        route.fulfill({ json: { records: [...legacy, ...cohort] } }),
    )
    await page.goto('/analytics/')
    await page.getByLabel('Usuario', { exact: true }).fill('test-admin')
    await page.getByLabel('Contraseña', { exact: true }).fill('test-only-password')
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
    await expect(page.locator('.an-kpi').first().locator('strong')).toHaveText('72')
    await expect(page.locator('.an-kpi').nth(3).locator('strong')).toHaveText('50')
    await page.getByLabel('Tipo de registro').selectOption('session')
    await expect(page.locator('.an-kpi').first().locator('strong')).toHaveText('70')
    await expect(page.locator('.an-kpi').nth(3).locator('strong')).toHaveText('50')
    await page.getByLabel('Tipo de registro').selectOption('reference')
    await expect(page.locator('.an-kpi').first().locator('strong')).toHaveText('2')
    await expect(page.locator('.an-kpi').nth(3).locator('strong')).toHaveText('0')
})
