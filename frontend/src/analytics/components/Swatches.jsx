export default function Swatches({ colors, labels = false }) {
    if (!colors?.length) return <span className="an-muted">Sin colores registrados</span>
    return (
        <div className={`an-swatches ${labels ? 'with-labels' : ''}`}>
            {colors.map((value, index) => (
                <span key={`${value}-${index}`} title={value}>
                    <i style={{ background: value }} />
                    {labels && <code>{value.toUpperCase()}</code>}
                </span>
            ))}
        </div>
    )
}
