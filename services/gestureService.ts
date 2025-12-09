import { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { GestureData } from "../types";

// Helper to calculate distance between two landmarks
const getDistance = (p1: NormalizedLandmark, p2: NormalizedLandmark) => {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
};

export const analyzeHandGestures = (landmarks: NormalizedLandmark[]): GestureData => {
  if (!landmarks || landmarks.length < 21) {
    return { gesture: 'NONE', handPosition: { x: 0, y: 0, z: 0 }, pinchDistance: 0, rotation: 0 };
  }

  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];
  const wrist = landmarks[0];

  // 1. Calculate Average Finger Distance from Wrist (for Open/Fist)
  const tips = [indexTip, middleTip, ringTip, pinkyTip];
  let avgDistToWrist = 0;
  tips.forEach(tip => {
    avgDistToWrist += getDistance(tip, wrist);
  });
  avgDistToWrist /= 4;

  // 2. Pinch Detection (Thumb + Index)
  const pinchDist = getDistance(thumbTip, indexTip);

  // 3. Hand Position (Center of palm roughly)
  // Map 0..1 to -1..1 range, flip X for mirror effect
  const handX = (landmarks[9].x - 0.5) * -2; 
  const handY = (landmarks[9].y - 0.5) * -2;
  const handZ = landmarks[9].z; // Depth

  // 4. Rotation (Roll) - simplified using wrist and middle finger knuckle
  const knuckle = landmarks[9];
  const rotation = Math.atan2(knuckle.y - wrist.y, knuckle.x - wrist.x);

  let gesture: 'FIST' | 'OPEN' | 'PINCH' | 'NONE' = 'NONE';

  // Heuristics
  if (pinchDist < 0.05) {
    gesture = 'PINCH';
  } else if (avgDistToWrist < 0.25) { // Folded hand
    gesture = 'FIST';
  } else if (avgDistToWrist > 0.4) { // Open hand
    gesture = 'OPEN';
  }

  return {
    gesture,
    handPosition: { x: handX, y: handY, z: handZ },
    pinchDistance: pinchDist,
    rotation
  };
};
