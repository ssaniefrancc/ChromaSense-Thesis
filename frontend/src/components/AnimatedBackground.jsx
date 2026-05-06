import React from 'react';
import './AnimatedBackground.css';

export const AnimatedBackground = () => {
  // En lugar de muchas partículas pequeñas, usamos orbes grandes y suaves
  // que actúan como "Mesh Gradients" en 3D
  
  return (
    <div className="animated-background">
      <div 
        className="mesh-orb orb-1" 
        style={{ 
          background: 'radial-gradient(circle at center, var(--primary-color) 0%, transparent 70%)',
          width: '80vw', height: '80vw',
          top: '-20%', left: '-10%',
          animation: 'float 20s ease-in-out infinite alternate',
          opacity: 0.15
        }} 
      />
      <div 
        className="mesh-orb orb-2" 
        style={{ 
          background: 'radial-gradient(circle at center, var(--secondary-color) 0%, transparent 70%)',
          width: '60vw', height: '60vw',
          bottom: '-10%', right: '-10%',
          animation: 'float 25s ease-in-out infinite alternate-reverse',
          opacity: 0.15
        }} 
      />
      <div 
        className="mesh-orb orb-3" 
        style={{ 
          background: 'radial-gradient(circle at center, var(--primary-color) 0%, transparent 60%)',
          width: '50vw', height: '50vw',
          top: '30%', left: '30%',
          animation: 'float 30s ease-in-out infinite alternate',
          opacity: 0.1
        }} 
      />
    </div>
  );
};
