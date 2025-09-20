
import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

const Neptune3DModel = ({ onClick }) => {
  const mountRef = useRef(null);
  const animationFrameId = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const currentMount = mountRef.current;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, currentMount.clientWidth / currentMount.clientHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    currentMount.appendChild(renderer.domElement);

    // Create Neptune's main body - more realistic deep blue
    const neptuneGeometry = new THREE.SphereGeometry(0.65, 64, 64);
    const neptuneMaterial = new THREE.MeshPhongMaterial({
      color: 0x4F7FFF, // Brighter, more vibrant Neptune blue
      shininess: 60,
      emissive: 0x002244,
      emissiveIntensity: 0.15
    });
    const neptuneSphere = new THREE.Mesh(neptuneGeometry, neptuneMaterial);
    scene.add(neptuneSphere);

    // Atmospheric layer with more realistic coloring
    const atmosphereGeometry = new THREE.SphereGeometry(0.68, 64, 64);
    const atmosphereMaterial = new THREE.MeshPhongMaterial({
      color: 0x7BA7FF, // Lighter blue for atmosphere
      transparent: true,
      opacity: 0.4,
      emissive: 0x1A4480,
      emissiveIntensity: 0.2
    });
    const atmosphereSphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    scene.add(atmosphereSphere);

    // Subtle outer glow
    const glowGeometry = new THREE.SphereGeometry(0.72, 32, 32);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0x87CEEB,
      transparent: true,
      opacity: 0.15,
      side: THREE.BackSide
    });
    const glowSphere = new THREE.Mesh(glowGeometry, glowMaterial);
    scene.add(glowSphere);

    // Enhanced lighting for realism
    scene.add(new THREE.AmbientLight(0xffffff, 0.6)); // Soft ambient
    
    // Main directional light from top-right
    const sunLight = new THREE.DirectionalLight(0xFFFFFF, 1.2);
    sunLight.position.set(4, 3, 2); // More from top-right
    scene.add(sunLight);
    
    // Secondary fill light
    const fillLight = new THREE.DirectionalLight(0x8bb6ff, 0.4);
    fillLight.position.set(-2, -1, 1);
    scene.add(fillLight);
    
    // Rim light for depth
    const rimLight = new THREE.DirectionalLight(0x4F7FFF, 0.5);
    rimLight.position.set(0, 0, -3);
    scene.add(rimLight);

    // Position camera for top-right view
    camera.position.set(0.3, 0.3, 1.25); // Offset to top-right
    camera.lookAt(0, 0, 0); // Look at center

    // Animation loop
    const animate = () => {
      animationFrameId.current = requestAnimationFrame(animate);

      neptuneSphere.rotation.y += 0.008;
      atmosphereSphere.rotation.y += 0.006;

      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const handleResize = () => {
      if (currentMount) {
        camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId.current);
      window.removeEventListener('resize', handleResize);
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }

      [neptuneGeometry, atmosphereGeometry, glowGeometry].forEach((geo) => geo.dispose());
      [neptuneMaterial, atmosphereMaterial, glowMaterial].forEach((mat) => mat.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef} className="relative w-full h-full cursor-pointer"
      onClick={onClick}>
    </div>
  );
};

export default Neptune3DModel;
