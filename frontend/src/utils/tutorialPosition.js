// Coordinates are viewport-relative, matching the portaled tutorial and SVG mask.
export function placeTutorial(rect, vw, vh, measuredHeight) {
    const margin = 16, gap = 20
    const width = Math.min(344, vw - margin * 2)
    const height = Math.min(measuredHeight, vh - margin * 2)
    const hole = rect ? {
        x: Math.max(8, rect.left - 8), y: Math.max(8, rect.top - 8),
        right: Math.min(vw - 8, rect.right + 8), bottom: Math.min(vh - 8, rect.bottom + 8),
    } : null
    let x = (vw - width) / 2, y = (vh - height) / 2
    if (hole) {
        if (vw > 720 && vw - hole.right >= width + gap + margin) {
            x = hole.right + gap; y = hole.y
        } else if (vw > 720 && hole.x >= width + gap + margin) {
            x = hole.x - width - gap; y = hole.y
        } else if (vh - hole.bottom >= height + gap + margin) {
            y = hole.bottom + gap
        } else if (hole.y >= height + gap + margin) {
            y = hole.y - height - gap
        } else {
            y = vh - height - margin
        }
    }
    return { vw, vh, hole, width, x: Math.max(margin, Math.min(x, vw - width - margin)), y: Math.max(margin, Math.min(y, vh - height - margin)) }
}
