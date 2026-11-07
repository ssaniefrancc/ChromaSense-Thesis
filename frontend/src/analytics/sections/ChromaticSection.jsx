import { Plot } from '../Charts'
import { boxOptions } from '../chartOptions'
import Swatches from '../components/Swatches'

export default function ChromaticSection({ charts, sceneOptions, visible, setSelected }) {
    return (
        <>
            <article className="an-card">
                <div className="an-card-heading">
                    <div>
                        <span className="an-eyebrow">EXPLORA CADA MATIZ</span>
                        <h2>Mapa 3D de tonos de piel</h2>
                        <p>Gira el mapa para observar los colores detectados en el espacio RGB.</p>
                    </div>
                    <span className="an-tag">RGB · Interactivo</span>
                </div>
                {charts.scatter.length ? (
                    <Plot
                        data={charts.scatter}
                        options={sceneOptions}
                        height={560}
                        label="Mapa tridimensional de tonos de piel por estación"
                    />
                ) : (
                    <p className="an-notice">No hay muestras de piel válidas para estos filtros.</p>
                )}
            </article>
            {charts.boxes.length > 0 && (
                <article className="an-card">
                    <div className="an-card-heading">
                        <div>
                            <h2>Canal verde por estación</h2>
                            <p>
                                Distribución de la intensidad G de las muestras. No representa una
                                medición calibrada de luminosidad.
                            </p>
                        </div>
                    </div>
                    <Plot
                        data={charts.boxes}
                        options={boxOptions}
                        height={400}
                        label="Distribución del canal verde RGB por estación"
                    />
                </article>
            )}
            <article className="an-card">
                <div className="an-card-heading">
                    <div>
                        <h2>Colores detectados recientes</h2>
                        <p>Piel, ojos y cabello, tal como se registraron.</p>
                    </div>
                </div>
                <div className="an-palette-gallery">
                    {[...visible]
                        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
                        .filter((r) => Object.keys(r.colors.detected).length)
                        .slice(0, 8)
                        .map((row) => (
                            <button key={row.id} onClick={() => setSelected(row.id)}>
                                <span>{row.name}</span>
                                <small>{row.season || 'Sin estación'}</small>
                                <Swatches
                                    colors={['skin', 'eyes', 'hair']
                                        .map((k) => row.colors.detected[k])
                                        .filter(Boolean)}
                                />
                            </button>
                        ))}
                </div>
            </article>
        </>
    )
}
