import React, { useState, Suspense, useEffect, useRef, lazy } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { PerspectiveCamera, Environment, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

import ParticleSystem from './components/ParticleSystem';
import Overlay from './components/Overlay';
import { AppState, GestureData } from './types';
import { CONFIG, COLORS } from './constants';

// Lazy load HandController so heavy MediaPipe libraries don't crash initial render
const HandController = lazy(() => import('./components/HandController'));

function App() {
  const [appState, setAppState] = useState<AppState>(AppState.TREE);
  
  // OPTIMIZATION: Use Ref instead of State for high-frequency gesture data.
  // This prevents the entire React tree from re-rendering 60 times a second.
  const gestureDataRef = useRef<GestureData>({
    gesture: 'NONE',
    handPosition: { x: 0, y: 0, z: 0 },
    pinchDistance: 0,
    rotation: 0
  });

  const [userPhotos, setUserPhotos] = useState<string[]>([]);

  useEffect(() => {
    // Hide loader when React mounts
    const loader = document.getElementById('loader');
    if (loader) {
      loader.classList.add('loaded');
      setTimeout(() => {
        loader.style.display = 'none';
      }, 500);
    }
  }, []);

  const handleGestureUpdate = (data: GestureData) => {
    // Directly mutate the ref, no re-render
    gestureDataRef.current = data;
  };

  const handleFileUpload = (files: FileList) => {
    const urls: string[] = [];
    Array.from(files).forEach(file => {
        const url = URL.createObjectURL(file);
        urls.push(url);
    });
    setUserPhotos(prev => [...prev, ...urls]);
  };

  return (
    <div className="w-full h-screen bg-[#050505] relative overflow-hidden">
      
      <Suspense fallback={null}>
        <HandController 
          onGestureUpdate={handleGestureUpdate} 
          setAppState={setAppState} 
          currentAppState={appState}
        />
      </Suspense>

      <Overlay appState={appState} onFileUpload={handleFileUpload} />

      <Canvas 
        // OPTIMIZATION: Cap DPR at 1.5 to reduce GPU load on high-res screens
        dpr={[1, 1.5]} 
        gl={{ 
            toneMapping: THREE.ACESFilmicToneMapping, 
            antialias: false,
            powerPreference: "high-performance" 
        }}
        shadows={false} // Disable shadows if not strictly needed for performance
      >
        <PerspectiveCamera makeDefault position={[0, 0, CONFIG.CAMERA_Z]} fov={50} />
        
        {/* Lighting - Simplified */}
        <ambientLight intensity={0.5} color={COLORS.MATTE_GREEN} />
        <spotLight position={[10, 20, 10]} angle={0.3} penumbra={1} intensity={2} color={COLORS.GOLD} />
        
        <Suspense fallback={null}>
            <Environment files="https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_09_1k.hdr" />
            
            <ParticleSystem 
                appState={appState} 
                gestureDataRef={gestureDataRef} 
                userPhotos={userPhotos} 
            />
        </Suspense>

        {/* Post Processing - Optimized */}
        <EffectComposer enableNormalPass={false} frameBufferType={THREE.HalfFloatType}>
            <Bloom luminanceThreshold={0.6} mipmapBlur intensity={1.2} radius={0.3} />
            <Vignette eskil={false} offset={0.1} darkness={1.0} />
        </EffectComposer>

        <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
      </Canvas>
    </div>
  );
}

export default App;