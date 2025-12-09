
import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { analyzeHandGestures } from '../services/gestureService';
import { AppState, GestureData } from '../types';

interface HandControllerProps {
  onGestureUpdate: (data: GestureData) => void;
  setAppState: (state: AppState) => void;
  currentAppState: AppState;
}

const HandController: React.FC<HandControllerProps> = ({ onGestureUpdate, setAppState, currentAppState }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const gestureDebounceRef = useRef<number>(0);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastPredictionTimeRef = useRef<number>(0);

  // Use Refs to keep track of latest props/state
  const currentAppStateRef = useRef(currentAppState);
  const setAppStateRef = useRef(setAppState);
  const onGestureUpdateRef = useRef(onGestureUpdate);

  useEffect(() => {
    currentAppStateRef.current = currentAppState;
    setAppStateRef.current = setAppState;
    onGestureUpdateRef.current = onGestureUpdate;
  }, [currentAppState, setAppState, onGestureUpdate]);

  useEffect(() => {
    let handLandmarker: HandLandmarker | null = null;
    let animationFrameId: number;
    let stream: MediaStream | null = null;

    const setupMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.9/wasm"
        );
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });

        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && videoRef.current) {
           try {
             stream = await navigator.mediaDevices.getUserMedia({ video: true });
             if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.onloadedmetadata = () => {
                  videoRef.current?.play();
                  setLoaded(true);
                  predictWebcam();
                };
             }
           } catch (e: any) {
             console.error("Camera access denied or failed:", e);
             if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
                 setError("Camera permission denied. Please allow camera access to play.");
             } else {
                 setError("Camera error: " + e.message);
             }
           }
        }
      } catch (err: any) {
        console.error("Error initializing MediaPipe:", err);
        setError("Failed to initialize gesture recognition.");
      }
    };

    const predictWebcam = () => {
      // OPTIMIZATION: Throttle detection to ~15 FPS (every 66ms) instead of 60 FPS.
      // Hand tracking doesn't need to be frame-perfect for this effect.
      const now = performance.now();
      if (now - lastPredictionTimeRef.current < 60) {
          animationFrameId = requestAnimationFrame(predictWebcam);
          return;
      }
      lastPredictionTimeRef.current = now;

      if (handLandmarker && videoRef.current && videoRef.current.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = videoRef.current.currentTime;
        
        let startTimeMs = performance.now();
        const results = handLandmarker.detectForVideo(videoRef.current, startTimeMs);
        
        if (results.landmarks && results.landmarks.length > 0) {
          const gestureData = analyzeHandGestures(results.landmarks[0]);
          
          onGestureUpdateRef.current(gestureData);
          handleStateTransitions(gestureData);
        } else {
             // Reset if no hand found
             onGestureUpdateRef.current({ 
               gesture: 'NONE', 
               handPosition: {x:0, y:0, z:0}, 
               pinchDistance: 0, 
               rotation: 0 
             });
        }
      }
      animationFrameId = requestAnimationFrame(predictWebcam);
    };

    const handleStateTransitions = (data: GestureData) => {
        const now = Date.now();
        if (now - gestureDebounceRef.current < 200) return;
        
        const currentState = currentAppStateRef.current;
        const setState = setAppStateRef.current;

        if (data.gesture === 'FIST' && currentState !== AppState.TREE) {
             setState(AppState.TREE);
             gestureDebounceRef.current = now;
        } else if (data.gesture === 'OPEN' && currentState === AppState.TREE) {
             setState(AppState.SCATTER);
             gestureDebounceRef.current = now;
        } else if (data.gesture === 'PINCH' && currentState === AppState.SCATTER) {
             setState(AppState.ZOOM);
             gestureDebounceRef.current = now;
        } else if (data.gesture === 'OPEN' && currentState === AppState.ZOOM) {
            setState(AppState.SCATTER); 
            gestureDebounceRef.current = now;
        }
    };

    setupMediaPipe();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (handLandmarker) handLandmarker.close();
    };
  }, []);

  return (
    <div className="fixed bottom-4 left-4 z-50 pointer-events-none">
      <div className={`relative border-2 rounded-lg overflow-hidden shadow-[0_0_15px_rgba(212,175,55,0.3)] transition-all ${error ? 'border-red-500 bg-black/90' : 'border-amber-500/50 opacity-80'}`}>
        
        {error ? (
            <div className="w-48 p-4 text-center">
                <p className="text-red-400 font-bold mb-2 text-sm">Camera Blocked</p>
                <p className="text-white/80 text-xs">{error}</p>
            </div>
        ) : (
            <>
                <video ref={videoRef} className="w-32 h-24 object-cover transform scale-x-[-1]" playsInline muted />
                {!loaded && <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-xs text-amber-500">Init Cam...</div>}
            </>
        )}
      </div>
    </div>
  );
};

export default HandController;
