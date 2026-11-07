export async function analyticsRequest(path, options = {}) {
    const response = await fetch(`/api/analytics${path}`, {
        credentials: 'same-origin',
        ...options,
        headers: {
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...options.headers,
        },
    })
    if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        const error = new Error(
            body.error || 'No se pudo completar la solicitud. Inténtalo nuevamente.',
        )
        error.status = response.status
        throw error
    }
    return response.json()
}
