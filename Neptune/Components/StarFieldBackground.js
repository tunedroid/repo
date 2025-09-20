import React, { useEffect, useRef } from 'react';

export default function StarfieldBackground({ isExploding, onExplosionComplete, isAudioActive }) {
  const canvasRef = useRef(null);
  const starsRef = useRef([]);
  const shootingStarsRef = useRef([]);
  const animationRef = useRef();
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const rippleStateRef = useRef({ active: false, progress: 0 });
  const onExplosionCompleteRef = useRef(onExplosionComplete);

  useEffect(() => {
    onExplosionCompleteRef.current = onExplosionComplete;
  }, [onExplosionComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    const handleMouseMove = (e) => {
      mouseRef.current = {
        x: e.clientX,
        y: e.clientY
      };
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    
    const generateStars = () => {
      if (starsRef.current.length > 0) return;
      starsRef.current = [];
      for (let i = 0; i < 300; i++) {
        starsRef.current.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          baseX: Math.random() * canvas.width,
          baseY: Math.random() * canvas.height,
          radius: Math.random() * 1.5 + 0.5,
          opacity: Math.random() * 0.8 + 0.2,
          color: Math.random() > 0.9 ? (Math.random() > 0.5 ? '#ef4444' : '#3b82f6') : '#ffffff',
          wigglePhase: Math.random() * Math.PI * 2,
          wiggleSpeed: Math.random() * 0.02 + 0.01,
          wiggleAmplitude: Math.random() * 0.5 + 0.2,
          orbitPhase: Math.random() * Math.PI * 2,
          orbitSpeed: Math.random() * 0.01 + 0.005,
          isOrbiting: false,
          orbitRadius: 0
        });
      }
    };
    
    const createShootingStar = () => {
      const side = Math.random() < 0.5 ? 'top' : 'left';
      let startX, startY, endX, endY;
      
      if (side === 'top') {
        startX = Math.random() * canvas.width;
        startY = -50;
        endX = startX + (Math.random() * 400 + 200) * (Math.random() > 0.5 ? 1 : -1);
        endY = Math.random() * canvas.height * 0.6;
      } else {
        startX = -50;
        startY = Math.random() * canvas.height;
        endX = Math.random() * canvas.width * 0.6;
        endY = startY + (Math.random() * 400 + 200) * (Math.random() > 0.5 ? 1 : -1);
      }
      
      shootingStarsRef.current.push({
        x: startX,
        y: startY,
        startX,
        startY,
        endX,
        endY,
        progress: 0,
        speed: Math.random() * 0.02 + 0.01,
        length: Math.random() * 80 + 40,
        brightness: Math.random() * 0.8 + 0.6,
        color: Math.random() > 0.8 ? '#60a5fa' : '#ffffff',
        fadeOut: false,
        fadeOpacity: 1
      });
    };
    
    generateStars();
    
    const animate = () => {
      animationRef.current = requestAnimationFrame(animate);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const rippleRadius = 120;

      // Neptune globe position (top-left)
      const neptuneX = 56; // Approximate position of Neptune globe
      const neptuneY = 56;
      const orbitInfluenceRadius = 100; // Radius within which stars start orbiting

      // Handle ripple animation state
      if (rippleStateRef.current.active) {
        rippleStateRef.current.progress += 0.04; 
        if (rippleStateRef.current.progress >= 1) {
          starsRef.current.forEach(star => {
            const dx = star.x - centerX;
            const dy = star.y - centerY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < rippleRadius && dist > 0) {
              const finalDist = rippleRadius + (star.radius * 2) + Math.random() * 20;
              const newX = centerX + (dx / dist) * finalDist;
              const newY = centerY + (dy / dist) * finalDist;
              
              star.x = newX;
              star.y = newY;
              star.baseX = newX;
              star.baseY = newY;
            }
          });

          rippleStateRef.current.active = false;
          rippleStateRef.current.progress = 0;
          if (onExplosionCompleteRef.current) {
            onExplosionCompleteRef.current();
          }
        }
      }

      // Draw stars with wiggle animation and Neptune orbital behavior
      starsRef.current.forEach(star => {
        let currentX = star.x;
        let currentY = star.y;

        if (rippleStateRef.current.active) {
          const dx = star.x - centerX;
          const dy = star.y - centerY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist < rippleRadius && dist > 0) {
            const easeOutQuint = 1 - Math.pow(1 - rippleStateRef.current.progress, 5);
            const targetDist = rippleRadius + (star.radius * 2) + Math.random() * 20;
            
            const targetX = centerX + (dx / dist) * targetDist;
            const targetY = centerY + (dy / dist) * targetDist;
            
            currentX = star.x + (targetX - star.x) * easeOutQuint;
            currentY = star.y + (targetY - star.y) * easeOutQuint;

            star.x = currentX;
            star.y = currentY;
          }
        } else {
          // Check if star should orbit Neptune globe
          const neptuneDistance = Math.sqrt((star.x - neptuneX) ** 2 + (star.y - neptuneY) ** 2);
          
          if (neptuneDistance < orbitInfluenceRadius) {
            if (!star.isOrbiting) {
              star.isOrbiting = true;
              star.orbitRadius = Math.max(neptuneDistance, 30); // Minimum orbit radius
              star.orbitPhase = Math.atan2(star.y - neptuneY, star.x - neptuneX);
            }
            
            // Orbital motion around Neptune
            star.orbitPhase += star.orbitSpeed;
            const targetX = neptuneX + Math.cos(star.orbitPhase) * star.orbitRadius;
            const targetY = neptuneY + Math.sin(star.orbitPhase) * star.orbitRadius;
            
            // Smooth transition to orbital position
            currentX += (targetX - currentX) * 0.02;
            currentY += (targetY - currentY) * 0.02;
            
            // Gradually reduce orbit radius to prevent clustering
            star.orbitRadius = Math.max(star.orbitRadius * 0.999, 30);
            
            // Release star if it gets too far from intended orbit
            if (Math.abs(star.orbitRadius - neptuneDistance) > 50) {
              star.isOrbiting = false;
            }
          } else {
            star.isOrbiting = false;
            
            // Mouse influence
            const mouseX = mouseRef.current.x;
            const mouseY = mouseRef.current.y;
            const distX = mouseX - star.x;
            const distY = mouseY - star.y;
            const distance = Math.sqrt(distX * distX + distY * distY);
            
            if (distance < 150) {
              const force = (150 - distance) / 150;
              currentX -= (distX / distance) * force * 2;
              currentY -= (distY / distance) * force * 2;
            }

            // Audio wave influence when active
            if (isAudioActive) {
              const audioWaveRadius = 150;
              const influenceRadius = 300;
              const dxFromCenter = star.x - centerX;
              const dyFromCenter = star.y - centerY;
              const distFromCenter = Math.sqrt(dxFromCenter * dxFromCenter + dyFromCenter * dyFromCenter);

              if (distFromCenter < influenceRadius && distFromCenter > 10) {
                const targetX = centerX + (dxFromCenter / distFromCenter) * audioWaveRadius;
                const targetY = centerY + (dyFromCenter / distFromCenter) * audioWaveRadius;
                
                currentX += (targetX - currentX) * 0.015;
                currentY += (targetY - currentY) * 0.015;
              }
            }

            // Wiggle effect
            star.wigglePhase += star.wiggleSpeed;
            const wiggleX = Math.sin(star.wigglePhase) * star.wiggleAmplitude;
            const wiggleY = Math.cos(star.wigglePhase * 0.7) * star.wiggleAmplitude * 0.5;
            
            currentX += wiggleX;
            currentY += wiggleY;

            // Gentle drift back to base position
            const driftX = star.baseX - currentX;
            const driftY = star.baseY - currentY;
            currentX += driftX * 0.005;
            currentY += driftY * 0.005;
          }

          star.x = currentX;
          star.y = currentY;
        }

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = star.color;
        ctx.globalAlpha = star.opacity;
        ctx.fill();
      });

      // Create shooting stars occasionally
      if (Math.random() < 0.003) {
        createShootingStar();
      }

      // Update and draw shooting stars
      shootingStarsRef.current = shootingStarsRef.current.filter(shootingStar => {
        shootingStar.progress += shootingStar.speed;
        
        // Start fade out when near completion or if it goes off screen
        if (shootingStar.progress >= 0.7 || shootingStar.fadeOut) {
          shootingStar.fadeOut = true;
          shootingStar.fadeOpacity -= 0.03; // Slower fade for smoother effect
          if (shootingStar.fadeOpacity <= 0) return false;
        }
        
        if (shootingStar.progress >= 1.2) return false;
        
        const currentX = shootingStar.startX + (shootingStar.endX - shootingStar.startX) * shootingStar.progress;
        const currentY = shootingStar.startY + (shootingStar.endY - shootingStar.startY) * shootingStar.progress;
        
        // Check if shooting star is off screen and start burnout
        if (currentX < -100 || currentX > canvas.width + 100 || currentY < -100 || currentY > canvas.height + 100) {
          shootingStar.fadeOut = true;
        }
        
        // Draw shooting star trail with fade effect
        const trailLength = shootingStar.length;
        const dx = shootingStar.endX - shootingStar.startX;
        const dy = shootingStar.endY - shootingStar.startY;
        const length = Math.sqrt(dx * dx + dy * dy);
        const trailX = (dx / length) * trailLength;
        const trailY = (dy / length) * trailLength;
        
        const gradient = ctx.createLinearGradient(
          currentX - trailX, currentY - trailY,
          currentX, currentY
        );
        
        const baseOpacity = shootingStar.brightness * shootingStar.fadeOpacity;
        gradient.addColorStop(0, `rgba(${shootingStar.color === '#60a5fa' ? '96, 165, 250' : '255, 255, 255'}, 0)`);
        gradient.addColorStop(0.7, `rgba(${shootingStar.color === '#60a5fa' ? '96, 165, 250' : '255, 255, 255'}, ${baseOpacity * 0.6})`);
        gradient.addColorStop(1, `rgba(${shootingStar.color === '#60a5fa' ? '96, 165, 250' : '255, 255, 255'}, ${baseOpacity})`);
        
        ctx.globalAlpha = 1;
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(currentX - trailX, currentY - trailY);
        ctx.lineTo(currentX, currentY);
        ctx.stroke();
        
        // Draw bright head with fade effect and burnout sparkles
        ctx.beginPath();
        ctx.arc(currentX, currentY, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = shootingStar.color;
        ctx.globalAlpha = baseOpacity;
        ctx.fill();
        
        // Add sparkle effect during burnout
        if (shootingStar.fadeOut && Math.random() < 0.3) {
          const sparkles = 3;
          for (let i = 0; i < sparkles; i++) {
            const sparkleX = currentX + (Math.random() - 0.5) * 8;
            const sparkleY = currentY + (Math.random() - 0.5) * 8;
            ctx.beginPath();
            ctx.arc(sparkleX, sparkleY, 0.5, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = baseOpacity * 0.7;
            ctx.fill();
          }
        }
        
        return true;
      });
      
      ctx.globalAlpha = 1;
    };
    
    animate();
    
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', handleMouseMove);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isAudioActive]);

  useEffect(() => {
    if (isExploding && !rippleStateRef.current.active) {
      rippleStateRef.current.active = true;
      rippleStateRef.current.progress = 0;
    }
  }, [isExploding]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
      style={{ background: 'radial-gradient(ellipse at center, #0f1419 0%, #0a0a0a 70%)' }}
    />
  );
}