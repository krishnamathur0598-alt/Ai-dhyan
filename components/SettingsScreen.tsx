
import React, { useState } from 'react';

interface SettingsScreenProps {
  onTimeSet: (time: string) => void;
  onCancel: () => void;
  current: string;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({ onTimeSet, onCancel, current }) => {
  const [time, setTime] = useState(current);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => {
        onTimeSet(time);
    }, 600);
  };

  return (
    <div className="flex flex-col items-center justify-center text-center h-full p-8 bg-black animate-fadeIn relative">
      <button 
        onClick={onCancel}
        className="absolute top-6 left-6 text-gray-500 hover:text-white transition-colors text-xs font-bold uppercase tracking-widest"
      >
        Cancel
      </button>

      <div className="w-full">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center mx-auto mb-6 shadow-2xl">
          <span className="text-4xl">{saved ? '✅' : '⏰'}</span>
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">Call Schedule</h1>
        <p className="text-gray-400 mt-2 text-sm max-w-[200px] mx-auto leading-relaxed">
            Choose exactly when you want your coach to ring you.
        </p>
      </div>
      
      <div className="relative w-full my-10 group">
        <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="bg-gray-900/70 border border-white/5 rounded-3xl text-white text-5xl p-8 w-full text-center focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all font-black tabular-nums selection:bg-purple-500/50"
        />
        <div className="mt-4 flex flex-col items-center space-y-1">
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Current Setting: {current}</p>
            <p className="text-[10px] text-purple-600 uppercase tracking-widest font-black animate-pulse">24-Hour Format Only</p>
        </div>
      </div>

      <div className="mt-auto w-full">
        <button
          onClick={handleSave}
          disabled={saved}
          className={`w-full py-5 rounded-2xl text-sm font-black uppercase tracking-widest transition-all shadow-lg ${saved ? 'bg-green-600 text-white' : 'bg-white text-black hover:bg-gray-100 active:scale-95'}`}
        >
          {saved ? 'Updating Schedule...' : 'Save & Active'}
        </button>
      </div>
    </div>
  );
};

export default SettingsScreen;
