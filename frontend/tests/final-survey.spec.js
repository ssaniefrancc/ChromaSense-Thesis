import { test, expect } from '@playwright/test'

test('la valoración se abre sobre los resultados y permite reintentar el envío', async ({ page }) => {
    await page.route('**/api/sessions', (route) => route.fulfill({ json: { success: true, sessionId: 42 } }))
    await page.route('**/api/analyze', (route) => route.fulfill({
        json: {
            success: true,
            prediction: {
                season: 'Primavera Clara',
                palette: ['#FAD8CC', '#789ABC'],
                clothes: ['Camisa clara'],
                fashion: {},
            },
        },
    }))
    const feedback = []
    await page.route('**/api/sessions/42/feedback', async (route) => {
        feedback.push(route.request().postDataJSON())
        const success = feedback.length > 1
        await route.fulfill({ status: success ? 200 : 500, json: { success } })
    })

    await page.goto('/')
    await page.getByRole('button', { name: 'Descubrir mis colores' }).click()
    await page.getByRole('button', { name: 'Aceptar y Continuar' }).click()
    await page.getByPlaceholder('Escribe tu nombre...').fill('Persona de prueba')
    await page.getByRole('button', { name: 'Siguiente' }).click()
    for (const choice of ['Negro', 'No, es natural', 'Marrón Oscuro', 'Neutros', 'Minimalista']) {
        const survey = page.getByRole('dialog')
        await survey.getByRole('button', { name: choice, exact: choice !== 'Neutros' }).click()
        await survey.getByRole('button', { name: choice === 'Minimalista' ? 'Finalizar' : 'Siguiente' }).click()
    }

    await page.getByRole('button', { name: 'Cerrar tutorial' }).click()
    await page.getByRole('button', { name: 'Subir Imagen' }).click()
    await page.locator('input[type=file]').setInputFiles({
        name: 'foto.png',
        mimeType: 'image/png',
        buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=', 'base64'),
    })

    const open = page.getByRole('button', { name: 'Finalizar y Valorar' })
    await open.click()
    const dialog = page.getByRole('dialog', { name: '¿Qué te parecieron los resultados?' })
    await expect(dialog).toBeInViewport({ ratio: 1 })
    await dialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(open).toBeFocused()
    await open.click()

    const send = dialog.getByRole('button', { name: 'Enviar Valoración Final' })
    await expect(send).toBeDisabled()
    await dialog.getByRole('button', { name: '4 estrellas' }).click()
    await dialog.getByRole('textbox').fill('Me gustó el informe.')
    await send.click()
    await expect(dialog.getByRole('alert')).toContainText('No se pudo guardar')
    await expect(dialog.getByRole('textbox')).toHaveValue('Me gustó el informe.')
    await send.click()
    await expect(page.getByRole('status')).toContainText('Tu valoración se guardó')
    await expect(page.getByRole('button', { name: 'Descubrir mis colores' })).toBeVisible()
    expect(feedback).toEqual(Array(2).fill({ rating: 4, comments: 'Me gustó el informe.' }))
})
