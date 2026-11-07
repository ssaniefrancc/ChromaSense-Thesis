import { Plot } from '../Charts'
import { chartOptions, pieOptions } from '../chartOptions'
import { seasonColor } from '../utils'

export default function OverviewSection({ charts }) {
    return (
        <div className="an-overview-grid">
            <article className="an-card an-activity-card">
                <div className="an-card-heading">
                    <div>
                        <span className="an-eyebrow">EL RITMO DE TU MUESTRA</span>
                        <h2>Actividad de las sesiones</h2>
                    </div>
                    <span className="an-tag">Por día</span>
                </div>
                <Plot data={charts.activity} options={chartOptions} label="Registros por día" />
            </article>
            <article className="an-card an-distribution-card">
                <div className="an-card-heading">
                    <div>
                        <span className="an-eyebrow">ARMONÍAS QUE CONECTAN</span>
                        <h2>Distribución por estación</h2>
                    </div>
                </div>
                <Plot
                    data={charts.distribution}
                    options={pieOptions}
                    height={280}
                    label="Distribución de registros por estación"
                />
                <div className="an-legend">
                    {charts.distribution[0].labels.map((season, index) => (
                        <span key={season}>
                            <i style={{ background: seasonColor(season) }} />
                            <span>{season}</span>
                            <b>{charts.distribution[0].values[index]}</b>
                        </span>
                    ))}
                </div>
            </article>
        </div>
    )
}
