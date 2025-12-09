import React, { useMemo, useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Image, Instance, Instances, Float, Sparkles } from '@react-three/drei';
import { AppState, GestureData, ParticleData } from '../types';
import { CONFIG, COLORS } from '../constants';

interface ParticleSystemProps {
  appState: AppState;
  gestureDataRef: React.MutableRefObject<GestureData>;
  userPhotos: string[];
}

interface ParticleInstanceProps {
  data: ParticleData;
  appState: AppState;
  index: number;
  total: number;
}

interface PhotoInstanceProps {
  data: ParticleData;
  appState: AppState;
  photoUrl?: string;
  index: number;
  total: number;
  gestureDataRef: React.MutableRefObject<GestureData>;
  lockedIndexRef: React.MutableRefObject<number | null>;
}

const ParticleSystem: React.FC<ParticleSystemProps> = ({ appState, gestureDataRef, userPhotos }) => {
  const groupRef = useRef<THREE.Group>(null);
  
  // Ref to track which single photo is currently grabbed
  // Initialize as null (no photo grabbed)
  const lockedIndexRef = useRef<number | null>(null);

  // Generate Initial Particle Data
  const particles = useMemo(() => {
    const temp: ParticleData[] = [];
    const total = CONFIG.PARTICLE_COUNT; 
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    const photoCount = userPhotos.length > 0 ? Math.min(userPhotos.length, 30) : 0; 
    const actualTotal = total + photoCount;

    for (let i = 0; i < actualTotal; i++) {
      let type: 'SPHERE' | 'CUBE' | 'CANDY_CANE' | 'PHOTO' = 'SPHERE';
      
      if (i < photoCount) {
        type = 'PHOTO';
      } else {
        const r = Math.random();
        if (r < 0.5) type = 'SPHERE';      
        else if (r < 0.8) type = 'CUBE';   
        else type = 'CANDY_CANE';          
      }

      let color = COLORS.GOLD;
      let scale = 1;
      
      if (type === 'CUBE') {
        color = Math.random() > 0.5 ? COLORS.MATTE_GREEN : COLORS.GOLD;
        scale = Math.random() * 0.4 + 0.2;
      } else if (type === 'CANDY_CANE') {
        color = Math.random() > 0.5 ? COLORS.RED : COLORS.WHITE;
        scale = Math.random() * 0.3 + 0.3;
      } else if (type === 'SPHERE') {
        color = Math.random() > 0.6 ? COLORS.RED : COLORS.GOLD;
        scale = Math.random() * 0.15 + 0.05;
      } else if (type === 'PHOTO') {
        scale = 1.5;
      }

      const y = 1 - (i / (actualTotal - 1)) * 2;
      const normalizedY = (i / actualTotal); 
      const radius = CONFIG.TREE_RADIUS * (1 - normalizedY);
      const theta = goldenAngle * i;
      
      const treeY = normalizedY * CONFIG.TREE_HEIGHT - CONFIG.TREE_HEIGHT / 2;
      const treeX = Math.cos(theta) * radius;
      const treeZ = Math.sin(theta) * radius;

      const scatterX = (Math.random() - 0.5) * CONFIG.SCATTER_BOUNDS;
      const scatterY = (Math.random() - 0.5) * CONFIG.SCATTER_BOUNDS;
      const scatterZ = (Math.random() - 0.5) * CONFIG.SCATTER_BOUNDS;

      temp.push({
        id: `p-${i}`,
        type,
        color,
        scale,
        rotationOffset: new THREE.Vector3(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI),
        position: new THREE.Vector3(scatterX, scatterY, scatterZ), 
        targetPosition: new THREE.Vector3(treeX, treeY, treeZ), 
        photoUrl: '' 
      });
    }
    return temp;
  }, [userPhotos.length]);

  // Update logic frame-by-frame
  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Access current gesture data via ref without triggering re-render
    const gesture = gestureDataRef.current;

    // Reset lock if we leave zoom mode
    if (appState !== AppState.ZOOM) {
      lockedIndexRef.current = null;
    } else if (lockedIndexRef.current === null && gesture.gesture === 'PINCH') {
        // We just entered pinch mode, let's see which photo should be locked based on hand position
        // We use the same math as the hover logic below
        const photosLen = Math.max(userPhotos.length, 1);
        const normX = (gesture.handPosition.x + 1) / 2;
        const selectedIndex = Math.floor(normX * photosLen);
        const clampedIndex = Math.max(0, Math.min(selectedIndex, photosLen - 1));
        lockedIndexRef.current = clampedIndex;
    }

    if (appState === AppState.SCATTER && gesture.gesture !== 'NONE') {
      const rotSpeed = 2.0;
      // Smooth interpolation for rotation
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        gesture.handPosition.x * rotSpeed,
        0.05
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        gesture.handPosition.y * 0.5,
        0.05
      );
    } else if (appState === AppState.TREE) {
      groupRef.current.rotation.y += delta * 0.2;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0, 0.05);
    }
  });

  const spheres = particles.filter(p => p.type === 'SPHERE');
  const cubes = particles.filter(p => p.type === 'CUBE');
  const canes = particles.filter(p => p.type === 'CANDY_CANE');
  const photos = particles.filter(p => p.type === 'PHOTO');

  return (
    <group ref={groupRef}>
      <Float 
        speed={appState === AppState.SCATTER ? 2 : 0.5} 
        rotationIntensity={appState === AppState.SCATTER ? 1 : 0.2} 
        floatIntensity={appState === AppState.SCATTER ? 2 : 0.5}
      >
        
        <Instances range={spheres.length}>
          <sphereGeometry args={[1, 8, 8]} /> {/* Lowered geometry resolution */}
          <meshStandardMaterial roughness={0.1} metalness={0.9} />
          {spheres.map((data, i) => (
             <ParticleInstance 
                key={data.id} 
                data={data} 
                appState={appState} 
                index={i} 
                total={particles.length}
             />
          ))}
        </Instances>

        <Instances range={cubes.length}>
          <boxGeometry args={[0.8, 0.8, 0.8]} />
          <meshStandardMaterial roughness={0.3} metalness={0.7} />
          {cubes.map((data, i) => (
             <ParticleInstance 
                key={data.id} 
                data={data} 
                appState={appState} 
                index={i} 
                total={particles.length}
             />
          ))}
        </Instances>

        <Instances range={canes.length}>
          <cylinderGeometry args={[0.08, 0.08, 1.2, 5]} /> {/* Lowered resolution */}
          <meshStandardMaterial roughness={0.5} metalness={0.1} />
          {canes.map((data, i) => (
             <ParticleInstance 
                key={data.id} 
                data={data} 
                appState={appState} 
                index={i} 
                total={particles.length}
             />
          ))}
        </Instances>

        {photos.map((data, i) => (
           <PhotoInstance 
             key={data.id} 
             data={data} 
             appState={appState} 
             photoUrl={userPhotos[i % userPhotos.length]} 
             index={i}
             total={Math.max(photos.length, 1)}
             gestureDataRef={gestureDataRef}
             lockedIndexRef={lockedIndexRef}
           />
        ))}

        <Sparkles 
           count={200} // Reduced count
           scale={appState === AppState.TREE ? 10 : 25} 
           size={3} 
           speed={0.4} 
           opacity={0.6} 
           color={COLORS.GOLD} 
        />
      </Float>
    </group>
  );
};

const ParticleInstance: React.FC<ParticleInstanceProps> = ({ data, appState }) => {
  const ref = useRef<any>(null);
  const targetPos = useRef(new THREE.Vector3());
  const initialPos = useRef(data.position.clone()); 
  
  const treePos = data.targetPosition;

  useFrame((state, delta) => {
    if (!ref.current) return;

    if (appState === AppState.TREE) {
      targetPos.current.copy(treePos);
      if (data.type === 'CANDY_CANE') {
         ref.current.rotation.x = THREE.MathUtils.lerp(ref.current.rotation.x, data.rotationOffset!.x, 0.1);
         ref.current.rotation.z = THREE.MathUtils.lerp(ref.current.rotation.z, data.rotationOffset!.z, 0.1);
      } else if (data.type === 'CUBE') {
         ref.current.rotation.x += 0.01;
      }
    } else {
      targetPos.current.copy(initialPos.current);
      ref.current.rotation.x += 0.005;
    }

    ref.current.position.lerp(targetPos.current, CONFIG.ANIMATION_SPEED);
    
    const targetScale = appState === AppState.TREE ? data.scale : data.scale * 0.4; 
    
    if (data.type === 'CANDY_CANE') {
        const s = THREE.MathUtils.lerp(ref.current.scale.x, targetScale, CONFIG.ANIMATION_SPEED);
        ref.current.scale.set(s, s, s);
    } else {
        const s = THREE.MathUtils.lerp(ref.current.scale.x, targetScale, CONFIG.ANIMATION_SPEED);
        ref.current.scale.set(s, s, s);
    }
    
    ref.current.color.lerp(data.color, 0.1);
  });

  return <Instance ref={ref} color={data.color} />;
};

const PhotoInstance: React.FC<PhotoInstanceProps> = ({ data, appState, photoUrl, index, total, gestureDataRef, lockedIndexRef }) => {
    const ref = useRef<THREE.Mesh>(null);
    const treePos = data.targetPosition; 
    
    const adjustedTreePos = useMemo(() => {
        const p = treePos.clone();
        p.x *= 1.2;
        p.z *= 1.2;
        return p;
    }, [treePos]);

    // Use tighter bounds for photos to ensure they remain visible in viewport
    const randomPos = useRef(new THREE.Vector3(
        (Math.random()-0.5) * 10,  // Reduced X spread to keep centered
        (Math.random()-0.5) * 6,   // Reduced Y spread to fit screen height
        (Math.random()-0.5) * 8    // Reduced Z spread
    ));

    useFrame((state) => {
        if (!ref.current) return;
        
        let target = randomPos.current;
        let scale = 2.5; 
        let rotationLookAt = null;

        if (appState === AppState.TREE) {
            target = adjustedTreePos;
            scale = 0.8; 
            ref.current.lookAt(0, adjustedTreePos.y, 0); 
            ref.current.rotateY(Math.PI); 
        } else if (appState === AppState.ZOOM) {
            const isSelected = lockedIndexRef.current === index;

            if (isSelected) {
                 // LOCK LOGIC: Center Screen
                 target = new THREE.Vector3(0, 0, 8); 
                 scale = 5.0; 
                 rotationLookAt = state.camera.position;
            } else {
                // Push others away slightly more
                target = randomPos.current.clone().multiplyScalar(1.8); 
                scale = 0.5;
            }
        } else if (appState === AppState.SCATTER) {
             // Hover effect in Scatter mode
             const gesture = gestureDataRef.current;
             const normX = (gesture.handPosition.x + 1) / 2;
             const selectedIndex = Math.floor(normX * total);
             const clampedIndex = Math.max(0, Math.min(selectedIndex, total - 1));

             if (index === clampedIndex && gesture.gesture !== 'NONE') {
                 scale = 3.5; 
                 target = randomPos.current.clone().add(new THREE.Vector3(0,0,2));
                 ref.current.lookAt(state.camera.position);
             } else {
                 ref.current.lookAt(state.camera.position);
             }
        }

        ref.current.position.lerp(target, 0.1); 
        
        if (rotationLookAt) {
            ref.current.lookAt(rotationLookAt);
        }

        const s = ref.current.scale.x;
        ref.current.scale.set(
            THREE.MathUtils.lerp(s, scale, 0.1),
            THREE.MathUtils.lerp(s, scale, 0.1),
            1
        );
    });

    if (!photoUrl) return null;

    return (
        <Image 
            ref={ref}
            url={photoUrl}
            transparent
            side={THREE.DoubleSide}
        />
    );
}

export default ParticleSystem;