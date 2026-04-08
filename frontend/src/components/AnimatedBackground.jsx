import React from 'react';
import './AnimatedBackground.css';

export const AnimatedBackground = () => {
  const particleCount = 20;
  // Colores mucho más oscuros y sutiles
  const colors = ['#29154a', '#3b1c5c', '#1e103c', '#4a1e4e'];

  const particles = Array.from({ length: particleCount }).map((_, i) => {
    // Escogemos un color al azar de la paleta
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    // Posición aleatoria
    const top = Math.random() * 100;
    const left = Math.random() * 100;
    
    // (random($animationDuration * 10) / 10) * 1s + 10s; -> duration min 10s, max 16s
    const duration = (Math.random() * 6) + 10; 
    
    // random(($animationDuration + 10s) * 10) / 10 * -1s;
    const delay = (Math.random() * 16) * -1;
    
    // (random(50) - 25) * 1vw (random(50) - 25) * 1vh;
    const transformOriginX = (Math.random() * 50) - 25;
    const transformOriginY = (Math.random() * 50) - 25;
    
    // blurRadius: (random() + 0.5) * $particleSize * 0.5;
    const blurRadius = (Math.random() + 0.5) * 20 * 0.5; // 20vmin es el tamaño
    
    // x: if(random() > 0.5, -1, 1);
    const x = Math.random() > 0.5 ? -1 : 1;
    
    // box-shadow: ($particleSize * 2 * $x) 0 $blurRadius currentColor;
    const boxShadow = `${40 * x}vmin 0 ${blurRadius}vmin currentColor`;

    return (
      <span 
        key={i}
        style={{
          color: color,
          top: `${top}%`,
          left: `${left}%`,
          animationDuration: `${duration}s`,
          animationDelay: `${delay}s`,
          transformOrigin: `${transformOriginX}vw ${transformOriginY}vh`,
          boxShadow: boxShadow,
          opacity: (Math.random() * 0.4) + 0.1 // Opcidad sutil entre 10% y 50%
        }}
      />
    );
  });

  return (
    <div className="animated-background">
      {particles}
    </div>
  );
};
