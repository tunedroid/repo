import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { createPageUrl } from '@/utils';

const NeptuneGlobe = ({ onClick }) => {
  const mountRef = useRef(null);
  const animationFrameId = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const currentMount = mountRef.current;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

    renderer.setSize(50, 50); // Made smaller
    renderer.setPixelRatio(window.devicePixelRatio);
    currentMount.appendChild(renderer.domElement);

    // Create textured Neptune sphere with surface details
    const neptuneGeometry = new THREE.SphereGeometry(0.8, 64, 64);
    
    // Create a canvas texture for surface details
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    
    // Create atmospheric bands with lighter blue
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#87CEFA'); // LightSkyBlue
    gradient.addColorStop(0.5, '#6495ED'); // CornflowerBlue
    gradient.addColorStop(1, '#4682B4'); // SteelBlue
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Add atmospheric storm patterns and texture
    for (let i = 0; i < 100; i++) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      const size = Math.random() * 15 + 3;
      const opacity = Math.random() * 0.4 + 0.15;
      
      ctx.fillStyle = `rgba(${Math.random() > 0.5 ? '176, 224, 230' : '100, 149, 237'}, ${opacity})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Add horizontal bands (atmospheric layers)
    for (let i = 0; i < 8; i++) {
      const y = (canvas.height / 8) * i;
      const opacity = Math.random() * 0.25 + 0.1;
      ctx.fillStyle = `rgba(135, 206, 250, ${opacity})`;
      ctx.fillRect(0, y, canvas.width, 8);
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    
    // Create bump map for surface variation
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 256;
    bumpCanvas.height = 128;
    const bumpCtx = bumpCanvas.getContext('2d');
    
    // Add noise for surface bumps
    for (let i = 0; i < 4000; i++) {
      const x = Math.random() * bumpCanvas.width;
      const y = Math.random() * bumpCanvas.height;
      const intensity = Math.random() * 100 + 40;
      bumpCtx.fillStyle = `rgb(${intensity}, ${intensity}, ${intensity})`;
      bumpCtx.fillRect(x, y, 1, 1);
    }
    
    const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
    
    const neptuneMaterial = new THREE.MeshPhongMaterial({
      map: texture,
      bumpMap: bumpTexture,
      bumpScale: 0.04, // Increased grittiness
      color: 0x6495ED, // Lighter CornflowerBlue
      shininess: 30,
      emissive: 0x001A33,
      emissiveIntensity: 0.05
    });
    
    const neptuneSphere = new THREE.Mesh(neptuneGeometry, neptuneMaterial);
    scene.add(neptuneSphere);

    // Subtle atmosphere with texture
    const atmosphereGeometry = new THREE.SphereGeometry(0.82, 32, 32);
    const atmosphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x87CEEB,
      transparent: true,
      opacity: 0.1,
      side: THREE.BackSide
    });
    const atmosphereSphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    scene.add(atmosphereSphere);

    // Enhanced lighting for texture visibility from top-right
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
    directionalLight.position.set(3, 2, 1.5); // Positioned more to the top-right
    scene.add(directionalLight);
    
    const fillLight = new THREE.DirectionalLight(0x8bb6ff, 0.2);
    fillLight.position.set(-2, -1, 0.5);
    scene.add(fillLight);

    camera.position.z = 2;

    // Animation loop
    const animate = () => {
      animationFrameId.current = requestAnimationFrame(animate);
      
      neptuneSphere.rotation.y += 0.004;
      
      renderer.render(scene, camera);
    };
    animate();

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId.current);
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
      
      neptuneGeometry.dispose();
      atmosphereGeometry.dispose();
      neptuneMaterial.dispose();
      atmosphereMaterial.dispose();
      texture.dispose();
      bumpTexture.dispose();
      renderer.dispose();
    };
  }, []);

  const handleClick = () => {
    window.location.href = createPageUrl('Home');
    if (onClick) onClick();
  };

  return (
    <div 
      className="cursor-pointer hover:scale-110 transition-transform duration-300 rounded-full overflow-hidden"
      style={{
        width: '50px', // Made smaller
        height: '50px', // Made smaller
        filter: 'drop-shadow(0 0 6px rgba(100, 149, 237, 0.4))'
      }}
      onClick={handleClick}
    >
      <div ref={mountRef} />
    </div>
  );
};

export default NeptuneGlobe;