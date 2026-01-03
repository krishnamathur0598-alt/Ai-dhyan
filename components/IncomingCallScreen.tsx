
import React, { useEffect, useRef, useState } from 'react';
import { PhoneIcon } from './icons/PhoneIcon';
import { EndCallIcon } from './icons/EndCallIcon';

interface IncomingCallScreenProps {
  onAnswer: () => void;
  onDecline: () => void;
}

const IncomingCallScreen: React.FC<IncomingCallScreenProps> = ({ onAnswer, onDecline }) => {
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    let intervalId: number | null = null;

    const startAudio = () => {
      try {
        const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return;
        const ctx = new AudioContextClass();
        audioCtxRef.current = ctx;

        const playRing = () => {
          if (ctx.state === 'closed') return;
          if (ctx.state === 'suspended') ctx.resume();
          
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.5);
          gain.gain.setValueAtTime(0, ctx.currentTime);
          gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.1);
          gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 1);
        };

        playRing();
        intervalId = window.setInterval(playRing, 2000);
      } catch (e) {
        console.warn("Audio ringtone failed to initialize:", e);
      }
    };

    startAudio();

    return () => {
      if (intervalId) clearInterval(intervalId);
      const ctx = audioCtxRef.current;
      if (ctx && ctx.state !== 'closed') {
        ctx.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-between text-center h-full p-8 bg-gradient-to-b from-[#1a1a2e] to-black animate-fadeIn z-10">
      <div className="mt-12 space-y-4">
        <div className="relative">
          <div className="absolute inset-0 bg-purple-500 rounded-full blur-2xl opacity-20 animate-pulse"></div>
          <div className="w-28 h-28 rounded-full bg-gradient-to-br from-purple-600 to-indigo-700 flex items-center justify-center mx-auto relative z-10 shadow-2xl">
            <span className="text-5xl">🤖</span>
          </div>
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">AI Coach</h2>
          <p className="text-purple-400 font-medium animate-pulse mt-2 uppercase text-xs tracking-widest">Calling You...</p>
        </div>
      </div>

      <div className="w-full space-y-12 mb-12">
        <div className="flex justify-around items-center w-full max-w-[280px] mx-auto">
          <div className="flex flex-col items-center space-y-3">
             <button
              onClick={onDecline}
              className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:scale-110 active:scale-95 transition-all"
            >
              <EndCallIcon className="w-8 h-8 text-white" />
            </button>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Decline</span>
          </div>

          <div className="flex flex-col items-center space-y-3">
            <button
              onClick={onAnswer}
              className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(34,197,94,0.4)] hover:scale-110 active:scale-95 transition-all animate-bounce"
            >
              <PhoneIcon className="w-8 h-8 text-white" />
            </button>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest text-green-500">Answer</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IncomingCallScreen;
