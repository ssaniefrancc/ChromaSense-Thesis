import React from 'react';
import { Shield, Check, X } from 'lucide-react';
import './PrivacyModal.css';
import { ModalOverlay } from './ModalOverlay';

export function PrivacyModal({ onAccept, onDecline }) {
    return (
        <ModalOverlay className="privacy-overlay" onDismiss={onDecline}>
            <div className="privacy-modal scale-in" role="dialog" aria-modal="true" aria-labelledby="privacy-title" tabIndex={-1}>
                <button className="btn-close-privacy" aria-label="Cerrar aviso de privacidad" onClick={onDecline}>
                    <X size={24} />
                </button>
                <div className="privacy-header">
                    <Shield size={48} className="privacy-icon" />
                    <h2 id="privacy-title">Privacidad y Condiciones de Uso</h2>
                </div>
                
                <div className="privacy-content">
                    <p className="privacy-intro">
                        Antes de comenzar el análisis de colorimetría, requerimos tu consentimiento sobre el tratamiento de tus datos:
                    </p>
                    
                    <ul className="privacy-list">
                        <li>
                            <div className="privacy-list-icon">📸</div>
                            <div className="privacy-list-text">
                                <strong>Uso de tu Imagen:</strong> El software requiere capturar o subir una fotografía tuya para analizar los rasgos faciales y el tono de piel.
                            </div>
                        </li>
                        <li>
                            <div className="privacy-list-icon">🔒</div>
                            <div className="privacy-list-text">
                                <strong>Privacidad Garantizada:</strong> Tus imágenes son procesadas de manera segura y exclusiva para determinar tu estación de color.
                            </div>
                        </li>
                        <li>
                            <div className="privacy-list-icon">🛡️</div>
                            <div className="privacy-list-text">
                                <strong>Cero Compartición:</strong> Ningún dato o fotografía será compartido con terceros ni utilizado para fines ajenos a este programa.
                            </div>
                        </li>
                    </ul>
                    
                    <p className="privacy-consent">
                        Al hacer clic en "Aceptar y Continuar", confirmas haber leído estos términos y autorizas el uso de tu imagen exclusivamente para este programa.
                    </p>
                </div>
                
                <div className="privacy-actions">
                    <button className="btn-decline" onClick={onDecline}>
                        Cancelar
                    </button>
                    <button className="btn-accept" onClick={onAccept}>
                        <Check size={20} />
                        Aceptar y Continuar
                    </button>
                </div>
            </div>
        </ModalOverlay>
    );
}
