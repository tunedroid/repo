import React, { useEffect, useRef, useState } from 'react';

export default function AudioWave({ isListening, isSpeaking, onActivate }) {
  const [rings, setRings] = useState([]);
  const animationRef = useRef();
  const timeRef = useRef(0);

  useEffect(() => {
    const ringData = [];
    for (let i = 0; i < 4; i++) {
      ringData.push({
        radius: 70 + (i * 25), // Adjusted initial radius
        opacity: 0.8 - (i * 0.15),
        speed: 1.5 + (i * 0.4),
        phase: (i * Math.PI) / 2,
        thickness: 2.5 - (i * 0.4)
      });
    }
    setRings(ringData);
  }, []);

  useEffect(() => {
    const animate = () => {
      timeRef.current += 0.025;
      animationRef.current = requestAnimationFrame(animate);
    };
    
    animate();
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  const getIntensity = () => {
    if (isSpeaking) return 2.0;
    if (isListening) return 1.8;
    return 1;
  };

  const getGlowIntensity = () => {
    if (isListening) return 0.8;
    if (isSpeaking) return 0.6;
    return 0.3;
  };

  const getRingStyle = (ring, index) => {
    const intensity = getIntensity();
    const glowIntensity = getGlowIntensity();
    const time = timeRef.current;
    const scale = 1 + Math.sin(time * ring.speed + ring.phase) * 0.15 * intensity;
    const opacity = ring.opacity * (0.4 + Math.sin(time * 1.5 + index) * 0.3 * intensity);
    
    return {
      width: `${ring.radius * 2}px`,
      height: `${ring.radius * 2}px`,
      borderRadius: '50%',
      border: `${ring.thickness}px solid rgba(96, 165, 250, ${opacity})`,
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: `translate(-50%, -50%) scale(${scale})`,
      transition: 'all 0.2s ease',
      pointerEvents: 'none',
      boxShadow: `0 0 ${20 * glowIntensity}px rgba(96, 165, 250, ${opacity * glowIntensity})`
    };
  };

  return (
    <div className="relative flex items-center justify-center w-64 h-64" style={{ opacity: 0.75 }}>
      {rings.map((ring, index) => (
        <div
          key={index}
          style={getRingStyle(ring, index)}
          className="transition-all duration-300"
        />
      ))}
      
      <div 
        onClick={onActivate}
        className="absolute z-10 w-28 h-28 rounded-full cursor-pointer transition-all duration-300 group"
      >
        <div className={`
          absolute inset-0 rounded-full transition-all duration-300
          ${isListening ? 'animate-pulse-slow' : ''}
          `} 
          style={{
            background: 'radial-gradient(ellipse at center, rgba(147, 197, 253, 0.2) 0%, rgba(30, 64, 175, 0.4) 100%)',
            boxShadow: `
              inset 0 0 10px rgba(147, 197, 253, 0.3), 
              0 0 15px rgba(96, 165, 250, ${isListening ? 0.7 : 0.4})
            `,
          }}
        />
        <div 
          className="absolute inset-[6px] rounded-full animate-spin-slow"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(30, 64, 175, 1) 0%, rgba(13, 22, 46, 1) 70%)',
          }}
        />
        <div 
          className="absolute inset-[8px] rounded-full opacity-50 animate-spin-sideways"
          style={{
            backgroundSize: '200% 100%',
            backgroundImage: 'linear-gradient(90deg, transparent 50%, rgba(147, 197, 253, 0.3) 55%, transparent 60%)',
          }}
        />
      </div>
    </div>
  );
}