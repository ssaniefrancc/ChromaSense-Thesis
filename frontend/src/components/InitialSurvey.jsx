import React, { useState } from 'react';
import './InitialSurvey.css';

export const InitialSurvey = ({ onComplete, onSkip }) => {
    const [step, setStep] = useState(0);
    const [formData, setFormData] = useState({
        userName: '',
        hairColor: '',
        isDyed: '',
        eyeColor: '',
        favoriteColor: [],
        favoriteStyle: []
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
            title: '¿Qué familias de colores te gusta vestir?',
            subtitle: 'Puedes elegir más de uno',
            type: 'grid',
            multi: true,
            options: [
                { label: 'Neutros (Negro, Blanco, Gris)', value: 'neutros' },
                { label: 'Tonos Tierra (Marrón, Beige)', value: 'tierra' },
                { label: 'Rojos y Cálidos', value: 'rojos' },
                { label: 'Azules y Fríos', value: 'azules' },
                { label: 'Verdes', value: 'verdes' },
                { label: 'Morados y Púrpura', value: 'morados' },
                { label: 'Pasteles suaves', value: 'pasteles' },
                { label: 'Colores neón o vibrantes', value: 'vibrantes' }
            ]
        },
        {
            id: 'favoriteStyle',
            title: 'Elige tus Estilos de Moda Favoritos',
            subtitle: 'Puedes elegir más de uno',
            type: 'grid',
            multi: true,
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
        if (currentQuestion.multi) {
            // Toggle en array para selección múltiple
            const current = Array.isArray(pendingValue) ? pendingValue : 
                (Array.isArray(formData[currentQuestion.id]) ? [...formData[currentQuestion.id]] : []);
            const updated = current.includes(value)
                ? current.filter(v => v !== value)
                : [...current, value];
            setPendingValue(updated);
        } else {
            setPendingValue(value);
        }
    };

    const handleGridNext = () => {
        const value = (pendingValue !== '' && pendingValue !== undefined && !(Array.isArray(pendingValue) && pendingValue.length === 0))
            ? pendingValue
            : formData[currentQuestion.id];
        const isValid = Array.isArray(value) ? value.length > 0 : !!value;
        if (isValid) {
            handleNext(value);
        }
    };

    const currentGridValue = (pendingValue !== '' && pendingValue !== undefined)
        ? pendingValue
        : formData[currentQuestion.id] ?? (currentQuestion.multi ? [] : '');

    const handleTextSubmit = (e) => {
        e.preventDefault();
        if (formData.userName.trim() !== '') {
            handleNext(formData.userName);
        }
    };

    const isSelected = (value) => {
        if (currentQuestion.multi) {
            return Array.isArray(currentGridValue) && currentGridValue.includes(value);
        }
        return currentGridValue === value;
    };

    const isNextEnabled = () => {
        if (currentQuestion.multi) {
            return Array.isArray(currentGridValue) && currentGridValue.length > 0;
        }
        return !!currentGridValue;
    };

    return (
        <div className="survey-modal-overlay">
            <div className="survey-modal">
                <h2 className="survey-title">{currentQuestion.title}</h2>
                {currentQuestion.subtitle && (
                    <p className="survey-subtitle">{currentQuestion.subtitle}</p>
                )}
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
                                        className={`grid-btn${isSelected(opt.value) ? ' selected' : ''}`}
                                        onClick={() => handleOptionSelect(opt.value)}
                                    >
                                        {currentQuestion.multi && isSelected(opt.value) && (
                                            <span className="grid-btn-check">✓ </span>
                                        )}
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
                                    disabled={!isNextEnabled()}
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
