import React, { useState } from 'react';
import './InitialSurvey.css';

export const InitialSurvey = ({ onComplete, onSkip }) => {
    const [step, setStep] = useState(0);
    const [formData, setFormData] = useState({
        userName: '',
        hairColor: '',
        isDyed: '',
        eyeColor: '',
        favoriteColor: '',
        favoriteStyle: ''
    });
    const [pendingValue, setPendingValue] = useState('');

    const questions = [
        {
            id: 'userName',
            title: '¿Cómo te llamas?',
            type: 'text'
        },
        {
            id: 'hairColor',
            title: 'Color de Cabello (Natural)',
            type: 'grid',
            options: [
                { label: 'Negro', value: 'negro' },
                { label: 'Castaño Oscuro', value: 'castano_oscuro' },
                { label: 'Castaño Claro', value: 'castano_claro' },
                { label: 'Rubio', value: 'rubio' },
                { label: 'Pelirrojo / Cobrizo', value: 'pelirrojo' },
                { label: 'Canoso / Blanco', value: 'canoso' }
            ]
        },
        {
            id: 'isDyed',
            title: '¿Tienes el cabello teñido actualmente?',
            type: 'grid',
            options: [
                { label: 'No, es natural', value: 'no' },
                { label: 'Sí, está teñido', value: 'si' }
            ]
        },
        {
            id: 'eyeColor',
            title: 'Color de Ojos',
            type: 'grid',
            options: [
                { label: 'Marrón Oscuro', value: 'marron_oscuro' },
                { label: 'Marrón Claro / Miel', value: 'marron_claro' },
                { label: 'Verde', value: 'verde' },
                { label: 'Azul', value: 'azul' },
                { label: 'Gris', value: 'gris' }
            ]
        },
        {
            id: 'favoriteColor',
            title: '¿Cuál es la familia de colores que más te gusta vestir?',
            type: 'grid',
            options: [
                { label: 'Neutros (Negro, Blanco, Gris)', value: 'neutros' },
                { label: 'Tonos Tierra (Marrón, Beige)', value: 'tierra' },
                { label: 'Rojos y Calidos', value: 'rojos' },
                { label: 'Azules y Fríos', value: 'azules' },
                { label: 'Verdes', value: 'verdes' },
                { label: 'Morados y Púrpura', value: 'morados' },
                { label: 'Pasteles suaves', value: 'pasteles' },
                { label: 'Colores neón o vibrantes', value: 'vibrantes' }
            ]
        },
        {
            id: 'favoriteStyle',
            title: 'Elige tu Estilo de Moda Favorito',
            type: 'grid',
            options: [
                { label: 'Minimalista', value: 'minimalista' },
                { label: 'Streetwear', value: 'streetwear' },
                { label: 'Grunge / Alternativo', value: 'grunge' },
                { label: 'Boho / Casual', value: 'boho' },
                { label: 'Clásico / Formal', value: 'clasico' },
                { label: 'Romántico', value: 'romantico' },
                { label: 'Vintage / Retro', value: 'vintage' },
                { label: 'Aesthetic / Y2K', value: 'y2k' },
                { label: 'Deportivo / Athleisure', value: 'deportivo' },
                { label: 'Oversize / Relaxed', value: 'oversize' }
            ]
        }
    ];

    const currentQuestion = questions[step];

    const handleNext = (value) => {
        const newData = { ...formData, [currentQuestion.id]: value };
        setFormData(newData);
        setPendingValue('');
        
        if (step < questions.length - 1) {
            setStep(step + 1);
        } else {
            // Finalizó la encuesta
            onComplete(newData.userName, {
                hairColor: newData.hairColor,
                isDyed: newData.isDyed,
                eyeColor: newData.eyeColor,
                favoriteColor: newData.favoriteColor,
                favoriteStyle: newData.favoriteStyle
            });
        }
    };

    const handleBack = () => {
        if (step > 0) {
            setPendingValue(formData[questions[step - 1].id] || '');
            setStep(step - 1);
        }
    };

    const handleOptionSelect = (value) => {
        setPendingValue(value);
    };

    const handleGridNext = () => {
        const value = pendingValue || formData[currentQuestion.id];
        if (value) {
            handleNext(value);
        }
    };

    const currentGridValue = pendingValue || formData[currentQuestion.id] || '';

    const handleTextSubmit = (e) => {
        e.preventDefault();
        if (formData.userName.trim() !== '') {
            handleNext(formData.userName);
        }
    };

    return (
        <div className="survey-modal-overlay">
            <div className="survey-modal">
                <h2 className="survey-title">{currentQuestion.title}</h2>
                <div className="survey-progress">Paso {step + 1} de {questions.length}</div>
                
                <div className="survey-content fade-in-step" key={step}>
                    {currentQuestion.type === 'text' ? (
                        <form onSubmit={handleTextSubmit} className="text-step-form">
                            <input 
                                type="text" 
                                value={formData.userName}
                                onChange={(e) => setFormData({...formData, userName: e.target.value})}
                                placeholder="Escribe tu nombre..."
                                autoFocus
                                required
                            />
                            <div className="survey-actions">
                                <button type="button" className="btn-secondary" onClick={onSkip}>Omitir todo</button>
                                <button type="submit" className="btn-primary">Siguiente</button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <div className="grid-options">
                                {currentQuestion.options.map(opt => (
                                    <button 
                                        key={opt.value} 
                                        className={`grid-btn${currentGridValue === opt.value ? ' selected' : ''}`}
                                        onClick={() => handleOptionSelect(opt.value)}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                            <div className="survey-grid-actions">
                                {step > 0 && (
                                    <button type="button" className="btn-back" onClick={handleBack}>
                                        ← Atrás
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="btn-primary btn-next-grid"
                                    onClick={handleGridNext}
                                    disabled={!currentGridValue}
                                >
                                    {step === questions.length - 1 ? 'Finalizar' : 'Siguiente →'}
                                </button>
                            </div>
                        </>
                    )}
                </div>

                {currentQuestion.type === 'grid' && (
                    <button className="btn-skip-small" onClick={onSkip}>Saltar encuesta</button>
                )}
            </div>
        </div>
    );
};
