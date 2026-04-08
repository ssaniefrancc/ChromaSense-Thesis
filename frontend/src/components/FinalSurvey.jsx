import React, { useState } from 'react';
import './FinalSurvey.css';

export const FinalSurvey = ({ onSubmit, onClose, onCancel }) => {
    const [rating, setRating] = useState(0);
    const [comments, setComments] = useState('');
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitted(true);
        await onSubmit(rating, comments);
        setTimeout(() => onClose(), 2000); // Cerrar después de 2 segundos para ver el thank you
    };

    if (submitted) {
        return (
            <div className="survey-modal-overlay">
                <div className="survey-modal thank-you">
                    <h2>¡Muchas gracias por tu evaluación!</h2>
                    <p>Tus respuestas han sido guardadas y son invaluables para esta tesis.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="survey-modal-overlay">
            <div className="survey-modal" style={{position: 'relative'}}>
                <button 
                    type="button" 
                    onClick={onCancel} 
                    style={{position: 'absolute', top: '20px', right: '25px', background: 'transparent', border: 'none', color: '#71717a', fontSize: '1.5rem', cursor: 'pointer'}}
                >
                    ✕
                </button>
                <h2 className="survey-title">¿Qué te parecieron los resultados?</h2>
                <p className="survey-subtitle">Ayúdanos a evaluar el rendimiento del motor de IA.</p>
                
                <form onSubmit={handleSubmit} className="survey-form">
                    <div className="form-group">
                        <label>Del 1 al 5, ¿qué tan precisos sientes que fueron los resultados para ti?</label>
                        <div className="rating-stars">
                            {[1, 2, 3, 4, 5].map(star => (
                                <button 
                                    key={star} 
                                    type="button" 
                                    className={`star-btn ${rating >= star ? 'active' : ''}`}
                                    onClick={() => setRating(star)}
                                >
                                    ★
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="form-group">
                        <label>¿Tienes algún comentario u observación adicional? (Opcional)</label>
                        <textarea 
                            value={comments} 
                            onChange={(e) => setComments(e.target.value)} 
                            placeholder="Ej. Me gustó la recomendación, pero dudo que sea invierno oscuro porque..."
                            rows="4"
                        />
                    </div>

                    <div className="survey-actions">
                        <button type="submit" className="btn-primary" disabled={rating === 0}>
                            Enviar Valoración Final
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
