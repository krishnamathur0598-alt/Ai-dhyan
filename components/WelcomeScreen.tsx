
import React, { useState, useEffect } from 'react';
import { PhoneIcon } from './icons/PhoneIcon';
import { SettingsIcon } from './icons/SettingsIcon';

interface WelcomeScreenProps {
  onStartCall: () => void;
  tasks: string[];
  callTime: string | null;
  onEditSettings: () => void;
  onEditTasks: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStartCall, tasks, callTime, onEditSettings, onEditTasks }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [countdown, setCountdown] = useState<string>("");

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);

      if (callTime) {
        const [hour, min] = callTime.split(':').map(Number);
        const target = new Date();
        target.setHours(hour, min, 0, 0);
        
        // If the target has already passed today, it's for tomorrow
        if (target <= now) {
          target.setDate(target.getDate() + 1);
        }

        const diff = target.getTime() - now.getTime();
        const hh = Math.floor(diff / (1000 * 60 * 60));
        const mm = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const ss = Math.floor((diff % (1000 * 60)) / 1000);
        
        setCountdown(`${hh}h ${mm}m ${ss}s`);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [callTime]);

  return (
    <div className="flex flex-col text-center h-full p-8 bg-black relative animate-fadeIn">
      <div className="mt-8 mb-4">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center mx-auto mb-4 shadow-xl rotate-3 relative group">
          <div className="absolute inset-0 bg-white/20 blur-xl rounded-full animate-pulse"></div>
          <span className="text-4xl relative z-10">✨</span>
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">Daily Coach</h1>
        
        <div className="mt-4 inline-flex items-center space-x-2 px-3 py-1.5 bg-gray-900/50 rounded-full border border-white/5">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                Active • {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
            </p>
        </div>
      </div>

      <div className="mb-6 bg-[#121225] p-5 rounded-3xl border border-white/5 relative group cursor-pointer hover:border-purple-500/30 transition-all" onClick={onEditSettings}>
          <div className="absolute -top-2 right-4 px-2 py-0.5 bg-purple-600 rounded text-[8px] font-black uppercase tracking-widest">Edit Time</div>
          <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">Next Support Call In</p>
          <p className="text-3xl font-black text-white tracking-tighter">{countdown || '---'}</p>
          <p className="text-[10px] text-purple-400 font-bold uppercase tracking-widest mt-1">Scheduled for {callTime}</p>
      </div>
      
      <div className="flex-grow overflow-hidden flex flex-col mb-6 text-left p-5 bg-[#0a0a14] rounded-3xl border border-white/5 relative group">
        <button 
          onClick={onEditTasks}
          className="absolute top-4 right-4 text-[9px] font-black text-purple-500 opacity-50 hover:opacity-100 transition-opacity uppercase tracking-widest bg-purple-500/10 px-2 py-1 rounded"
        >
          Modify
        </button>
        <h2 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Today's Focus</h2>
        <div className="overflow-y-auto space-y-3 pr-1 scrollbar-hide">
          {tasks.length > 0 ? (
            tasks.map((task, index) => (
              <div key={index} className="flex items-start space-x-3">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-1.5 flex-shrink-0 shadow-[0_0_5px_rgba(139,92,246,0.5)]"></div>
                <p className="text-gray-200 text-sm font-medium leading-tight">{task}</p>
              </div>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-2 opacity-30 mt-4">
                <span className="text-2xl">🤍</span>
                <p className="text-gray-400 text-[11px] italic px-4 leading-relaxed">No specific tasks. I'll focus purely on your mental wellbeing during our call.</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-auto w-full pb-4 space-y-3">
        <button
          onClick={onStartCall}
          className="w-full py-4 bg-white text-black font-black rounded-2xl shadow-lg hover:bg-gray-200 active:scale-95 transition-all flex items-center justify-center space-x-3"
        >
          <PhoneIcon className="w-5 h-5" />
          <span className="uppercase tracking-tighter text-sm">Start Instant Call</span>
        </button>
        <p className="text-[9px] text-gray-600 uppercase tracking-[0.3em] font-bold">System Monitoring Time...</p>
      </div>
    </div>
  );
};

export default WelcomeScreen;
