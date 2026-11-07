import { useEffect, useState } from 'react'
import { Shield, X } from 'lucide-react'
import { analyticsRequest } from '../api'
import { formatDate, seasonColor } from '../utils'
import { ModalOverlay } from '../../components/ModalOverlay'
import Swatches from './Swatches'

export default function SessionDetail({ id, onClose, onUnauthorized }) {
    const [record, setRecord] = useState(null)
    const [error, setError] = useState('')
    useEffect(() => {
        const controller = new AbortController()
        analyticsRequest(`/records/${encodeURIComponent(id)}`, { signal: controller.signal })
            .then((data) => setRecord(data.record))
            .catch((e) => {
                if (e.name === 'AbortError') return
                if (e.status === 401) onUnauthorized()
                else setError(e.message)
            })
        return () => controller.abort()
    }, [id, onUnauthorized])
    return (
        <ModalOverlay className="an-detail-overlay" onDismiss={onClose}>
            <section
                className="an-detail-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="detail-title"
                tabIndex={-1}
            >
                <div className="an-detail-top">
                    <span className="an-eyebrow">DETALLE / {id}</span>
                    <button
                        className="an-icon-button"
                        onClick={onClose}
                        aria-label="Cerrar detalle"
                    >
                        <X size={20} />
                    </button>
                </div>
                <h2 id="detail-title">{record?.name || 'Detalle del análisis'}</h2>
                {error ? (
                    <div className="an-alert" role="alert">
                        {error}
                    </div>
                ) : !record ? (
                    <p role="status">Cargando registro…</p>
                ) : (
                    <>
                        <div className="an-detail-meta">
                            <span>{formatDate(record.createdAt)}</span>
                            <span>
                                {record.kind === 'reference' ? 'Muestra de referencia' : 'Sesión'}
                            </span>
                            {record.participantId && <span>{record.participantId}</span>}
                            <span>
                                {record.rating != null ? `${record.rating} / 5` : 'Sin calificar'}
                                {record.ratingSource === 'simulated' ? ' · Simulada' : ''}
                            </span>
                        </div>
                        <div className="an-detail-season">
                            <span
                                className="an-dot"
                                style={{ background: seasonColor(record.season) }}
                            />
                            {record.season || 'Sin estación'}
                        </div>
                        {record.origin === 'reference_import' && (
                            <p className="an-notice">
                                Sesión de participante registrada a partir de una imagen existente.
                                {record.ratingSource === 'simulated'
                                    ? ' La puntuación mostrada fue generada y no corresponde a una respuesta de encuesta.'
                                    : ''}
                            </p>
                        )}
                        {record.kind === 'reference' && (
                            <p className="an-notice">
                                {record.labelStatus === 'heuristic_unvalidated'
                                    ? 'Predicción heurística pendiente de validación.'
                                    : 'Muestra de referencia.'}{' '}
                                {record.rating == null
                                    ? 'Esta muestra no tiene una calificación registrada.'
                                    : 'Su valoración simulada se incluye en el promedio combinado; no proviene de una encuesta.'}
                            </p>
                        )}
                        <div className="an-detail-grid">
                            <div className="an-privacy">
                                <Shield size={32} strokeWidth={1.2} />
                                <h3>La imagen es personal.</h3>
                                <p>
                                    Las fotografías permanecen ocultas para proteger la privacidad
                                    de cada persona.
                                </p>
                            </div>
                            <div>
                                <h3>Colores individuales</h3>
                                <div className="an-detected-colors">
                                    {['skin', 'eyes', 'hair']
                                        .filter((key) => record.colors.detected[key])
                                        .map((key) => (
                                            <div key={key}>
                                                <span>
                                                    {
                                                        {
                                                            skin: 'Piel',
                                                            eyes: 'Ojos',
                                                            hair: 'Cabello',
                                                        }[key]
                                                    }
                                                </span>
                                                <Swatches
                                                    colors={[record.colors.detected[key]]}
                                                    labels
                                                />
                                            </div>
                                        ))}
                                </div>
                                <h3>Paleta estacional</h3>
                                <Swatches colors={record.colors.seasonal} labels />
                            </div>
                        </div>
                        <div className="an-detail-advice">
                            <h3>Recomendaciones de estilo</h3>
                            {record.advice ? (
                                record.advice
                                    .split('|')
                                    .map((part, i) => <p key={i}>{part.trim()}</p>)
                            ) : (
                                <p className="an-muted">No hay recomendaciones registradas.</p>
                            )}
                            {record.comments && (
                                <>
                                    <h3>Comentarios de la experiencia</h3>
                                    <p>{record.comments}</p>
                                </>
                            )}
                        </div>
                    </>
                )}
            </section>
        </ModalOverlay>
    )
}
