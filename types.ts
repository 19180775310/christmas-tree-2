import * as THREE from 'three';

export enum AppState {
  TREE = 'TREE',
  SCATTER = 'SCATTER',
  ZOOM = 'ZOOM',
}

export interface ParticleData {
  id: string;
  position: THREE.Vector3;
  targetPosition: THREE.Vector3;
  type: 'SPHERE' | 'CUBE' | 'CANDY_CANE' | 'PHOTO';
  color: THREE.Color;
  scale: number;
  rotationOffset?: THREE.Vector3; // For tumbling cubes/canes
  photoUrl?: string; // Only for PHOTO type
}

export interface GestureData {
  gesture: 'FIST' | 'OPEN' | 'PINCH' | 'NONE';
  handPosition: { x: number; y: number; z: number }; // Normalized -1 to 1
  pinchDistance: number;
  rotation: number;
}

// Global augmentation for React Three Fiber JSX elements
declare global {
  namespace JSX {
    interface IntrinsicElements {
      group: any;
      mesh: any;
      geometry: any;
      material: any;
      sphereGeometry: any;
      boxGeometry: any;
      cylinderGeometry: any;
      meshStandardMaterial: any;
      ambientLight: any;
      spotLight: any;
      pointLight: any;
    }
  }
}
