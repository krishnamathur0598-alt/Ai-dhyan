
import React, { useState } from 'react';

interface MoodSelectionScreenProps {
  onMoodSelected: (mood: string) => void;
}

const moods = [
  { emoji: '😔', label: 'Low', color: 'from-blue-600 to-indigo-800' },
  { emoji: '😐', label: 'Neutral', color: 'from-gray-600 to-gray-800' },
  { emoji: '😊', label: 'Good', color: 'from-green-500 to-teal-700' },
  { emoji: '🤩', label: 'Great', color: 'from-yellow-500 to-orange-600' },
  { emoji: '🧘', label: 'Peaceful', color: 'from-purple-500 to-indigo-700' },
];

const MoodSelectionScreen: React.FC<MoodSelectionScreenProps> = ({ onMoodSelected }) => {
  const [selected, setSelected] = useState<number | null>(null);

  const handleMoodClick = (index: number) => {
    setSelected(index);
    setTimeout(() => {
      onMoodSelected(moods[index].emoji);
    }, 400);
  };

  return (
    <div className="flex flex-col items-center justify-center text-center h-full p-8 bg-black animate-fadeIn">
      <div className="mb-8">
        <h2 className="text-2xl font-black text-white tracking-tight">Quick Check-in</h2>
        <p className="text-gray-400 text-sm mt-2">How's your headspace right now?</p>
      </div>

      <div className="grid grid-cols-1 w-full gap-3">
        {moods.map((mood, index) => (
          <button
            key={index}
            onClick={() => handleMoodClick(index)}
            className={`group relative flex items-center space-x-4 p-4 rounded-2xl border transition-all duration-300 ${
              selected === index 
                ? 'bg-white border-white scale-105 shadow-xl' 
                : 'bg-[#121225] border-white/5 hover:border-purple-500/30'
            }`}
          >
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${mood.color} flex items-center justify-center text-2xl shadow-inner group-active:scale-90 transition-transform`}>
              {mood.emoji}
            </div>
            <div className="text-left">
              <p className={`font-bold tracking-tight ${selected === index ? 'text-black' : 'text-white'}`}>{mood.label}</p>
              <p className={`text-[10px] uppercase tracking-widest font-bold ${selected === index ? 'text-gray-600' : 'text-gray-500'}`}>Current Vibe</p>
            </div>
            {selected === index && (
                <div className="ml-auto animate-bounce text-purple-600">✨</div>
            )}
          </button>
        ))}
      </div>

      <div className="mt-8">
        <p className="text-[9px] text-gray-600 uppercase tracking-[0.3em] font-black">
          Your Coach will adapt to your mood
        </p>
      </div>
    </div>
  );
};

export default MoodSelectionScreen;
