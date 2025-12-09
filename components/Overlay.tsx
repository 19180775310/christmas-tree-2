import React from 'react';
import { AppState } from '../types';

interface OverlayProps {
  appState: AppState;
  onFileUpload: (files: FileList) => void;
}

const Overlay: React.FC<OverlayProps> = ({ appState, onFileUpload }) => {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 z-10">
      
      {/* Header */}
      <header className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl md:text-6xl font-bold text-amber-400 drop-shadow-[0_0_10px_rgba(212,175,55,0.5)]">
            Christmas Tree
          </h1>
          <p className="text-amber-100/60 mt-2 font-light tracking-widest text-sm uppercase">
            Interactive Gesture Experience
          </p>
        </div>
        
        {/* State Indicator */}
        <div className="flex flex-col items-end gap-2">
            <div className={`px-4 py-1 rounded-full border ${appState === AppState.TREE ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'border-white/10 text-white/30'} transition-all`}>
                Tree Form
            </div>
            <div className={`px-4 py-1 rounded-full border ${appState === AppState.SCATTER ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'border-white/10 text-white/30'} transition-all`}>
                Scatter Mode
            </div>
            <div className={`px-4 py-1 rounded-full border ${appState === AppState.ZOOM ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'border-white/10 text-white/30'} transition-all`}>
                Photo Zoom
            </div>
        </div>
      </header>

      {/* Instructions */}
      <div className="flex justify-between items-end">
        <div className="bg-black/40 backdrop-blur-md p-6 rounded-lg border border-white/10 max-w-md">
            <h3 className="text-amber-400 font-serif mb-2">Gesture Controls</h3>
            <ul className="space-y-2 text-sm text-gray-300">
                <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-500"></span>
                    <strong>Fist:</strong> Merge into Christmas Tree
                </li>
                <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                    <strong>Open Hand:</strong> Scatter Particles
                </li>
                <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    <strong>Pinch:</strong> Zoom into Photo (Move hand L/R to select)
                </li>
                <li className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                    <strong>Move/Rotate Hand:</strong> Rotate View (in Scatter)
                </li>
            </ul>
        </div>

        {/* Upload Button */}
        <div className="pointer-events-auto">
            <label className="cursor-pointer group relative flex items-center justify-center">
                <input 
                    type="file" 
                    multiple 
                    accept="image/*" 
                    className="hidden" 
                    onChange={(e) => e.target.files && onFileUpload(e.target.files)}
                />
                <div className="absolute inset-0 bg-amber-500/20 blur-lg rounded-full group-hover:bg-amber-500/40 transition-all"></div>
                <div className="relative bg-black/80 border border-amber-500/50 text-amber-400 px-6 py-3 rounded-full flex items-center gap-3 hover:bg-amber-900/40 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>Upload Memories</span>
                </div>
            </label>
        </div>
      </div>
    </div>
  );
};

export default Overlay;
