import React from 'react';
import { Frown, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import './ErrorModal.css';

export function ErrorModal({ message, onClose }) {
    // Definimos si el error es sobre no detectar un rostro
    const isFaceError = message && message.toLowerCase().includes('rostro');

    return (
        <AnimatePresence>
            <div className="error-modal-overlay">
                <motion.div 
                    className="error-modal"
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                >
                    <div className="error-icon-container">
                        {isFaceError ? (
                            <Frown size={48} className="error-icon" />
                        ) : (
                            <AlertCircle size={48} className="error-icon" />
                        )}
                    </div>
                    
                    <h2 className="error-title">
                        {isFaceError ? "¡Oops! No encontramos un rostro" : "Algo salió mal"}
                    </h2>
                    
                    <p className="error-message">
                        {isFaceError 
                            ? "Nuestra inteligencia artificial no pudo detectar claramente un rostro en la foto. Intenta con una imagen donde tu cara esté bien iluminada y mirando al frente (x_x)." 
                            : message || "No se pudo procesar la imagen. Por favor, intenta de nuevo."}
                    </p>
                    
                    <button className="btn-error-close" onClick={onClose}>
                        Intentar de nuevo
                    </button>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
