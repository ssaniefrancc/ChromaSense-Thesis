import { useEffect, useState } from 'react';
import { ModalOverlay } from './ModalOverlay';
import './FinalSurvey.css';

export const FinalSurvey = ({ onSubmit, onClose, onCancel }) => {
    const [rating, setRating] = useState(0);
    const [comments, setComments] = useState('');
    const [saving, setSaving] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!submitted) return;
        const timer = setTimeout(onClose, 2000);
        return () => clearTimeout(timer);
    }, [submitted, onClose]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!rating || saving) return;
        setSaving(true);
        setError('');

        try {
            await onSubmit(rating, comments);
            setSubmitted(true);
        } catch (failure) {
            setError(failure.message || 'No se pudo guardar la valoración. Inténtalo nuevamente.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <ModalOverlay className="survey-modal-overlay" onDismiss={submitted ? onClose : saving ? undefined : onCancel}>
            <div className={submitted ? 'survey-modal thank-you' : 'survey-modal'} role="dialog" aria-modal="true" aria-labelledby="final-survey-title" tabIndex={-1}>
                {submitted ? (
                    <div role="status">
                        <h2 id="final-survey-title">¡Muchas gracias por tu evaluación!</h2>
                        <p>Tu valoración se guardó correctamente.</p>
                    </div>
                ) : (
                    <>
                        <h2 id="final-survey-title" className="survey-title">¿Qué te parecieron los resultados?</h2>
                        <p className="survey-subtitle">Ayúdanos a evaluar el rendimiento del motor de IA.</p>
                        <form onSubmit={handleSubmit} className="survey-form">
                            <div className="form-group">
                                <p id="rating-label">Del 1 al 5, ¿qué tan precisos sientes que fueron los resultados para ti?</p>
                                <div className="rating-stars" role="group" aria-labelledby="rating-label">
                                    {[1, 2, 3, 4, 5].map(star => (
                                        <button
                                            key={star}
                                            type="button"
                                            className={`star-btn${rating >= star ? ' active' : ''}`}
                                            aria-label={star === 1 ? '1 estrella' : `${star} estrellas`}
                                            aria-pressed={rating === star}
                                            disabled={saving}
                                            onClick={() => setRating(star)}
                                        >
                                            ★
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group">
                                <label htmlFor="final-survey-comments">¿Tienes algún comentario u observación adicional? (Opcional)</label>
                                <textarea
                                    id="final-survey-comments"
                                    value={comments}
                                    onChange={(event) => setComments(event.target.value)}
                                    disabled={saving}
                                    rows={4}
                                />
                            </div>
                            {error && <p role="alert">{error}</p>}
                            <div className="survey-actions final-survey-actions">
                                <button type="button" className="btn-back" disabled={saving} onClick={onCancel}>Cancelar</button>
                                <button type="submit" className="btn-primary" disabled={!rating || saving}>
                                    {saving ? 'Guardando…' : 'Enviar Valoración Final'}
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </div>
        </ModalOverlay>
    );
};
