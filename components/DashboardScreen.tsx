
import React, { useEffect, useState, useCallback } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import MonthlyGraph from './MonthlyGraph';
import { WhatsAppIcon } from './icons/WhatsAppIcon';

interface DashboardScreenProps {
  transcript: string | null;
  mood: string | null;
  onNextDay: () => void;
}

interface ReportData {
  tasks: { name: string; completed: boolean }[];
  status: 'Completed' | 'Missed' | 'Partially Completed';
  excuseAnalysis: string;
  patternDetected: string;
  practicalFix: string;
  moodAnalysis: string;
  completionPercentage: number;
  creditsEarned: number;
  streakStatus: number;
  comparison: string;
  closingLine: string;
}

const reportSchema = {
  type: Type.OBJECT,
  properties: {
    tasks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { name: { type: Type.STRING }, completed: { type: Type.BOOLEAN } },
        required: ['name', 'completed'],
      },
    },
    status: { type: Type.STRING, enum: ['Completed', 'Missed', 'Partially Completed'] },
    excuseAnalysis: { type: Type.STRING },
    patternDetected: { type: Type.STRING },
    practicalFix: { type: Type.STRING },
    moodAnalysis: { type: Type.STRING },
    completionPercentage: { type: Type.INTEGER },
    creditsEarned: { type: Type.INTEGER },
    streakStatus: { type: Type.INTEGER },
    comparison: { type: Type.STRING },
    closingLine: { type: Type.STRING },
  },
  required: ['tasks', 'status', 'excuseAnalysis', 'patternDetected', 'practicalFix', 'moodAnalysis', 'completionPercentage', 'creditsEarned', 'streakStatus', 'comparison', 'closingLine']
};

const DashboardScreen: React.FC<DashboardScreenProps> = ({ transcript, mood, onNextDay }) => {
  const [report, setReport] = useState<ReportData | null>(null);
  const [motivatingImageUrl, setMotivatingImageUrl] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCredits, setTotalCredits] = useState(0);

  const generateImage = useCallback(async (quote: string) => {
    setIsGeneratingImage(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              text: `A high-quality, cinematic, and inspiring motivating image that visually represents the soul of this quote: "${quote}". The style should be uplifting, modern, and high-resolution, suitable for a professional inspiration card. No text in the image.`,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: "16:9"
          },
        },
      });

      for (const part of response.candidates![0].content.parts) {
        if (part.inlineData) {
          const base64EncodeString = part.inlineData.data;
          setMotivatingImageUrl(`data:image/png;base64,${base64EncodeString}`);
          break;
        }
      }
    } catch (err) {
      console.error("Image generation failed:", err);
    } finally {
      setIsGeneratingImage(false);
    }
  }, []);

  useEffect(() => {
    const hasContent = transcript && (transcript.includes('USER:') || transcript.includes('COACH:'));
    
    if (!hasContent) {
      setError("The call was too short to generate a report. Please ensure your microphone is working.");
      return;
    }

    const generateReport = async () => {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        const currentCredits = parseInt(localStorage.getItem('totalCredits') || '0');
        setTotalCredits(currentCredits);
        const currentStreak = parseInt(localStorage.getItem('streak') || '0');

        const prompt = `Analyze this accountability call transcript.
        User's reported initial mood: ${mood || 'Not specified'}.
        1. Determine which tasks were finished based on user responses.
        2. Summarize the user's emotional state, considering their initial mood.
        3. Provide a powerful, motivational closing line (quote) that specifically relates to their day's performance.
        Current Credits: ${currentCredits}, Current Streak: ${currentStreak}.
        Transcript:
        ---
        ${transcript}
        ---
        Generate structured JSON. If a task wasn't explicitly mentioned as completed, mark it 'false'.`;

        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: reportSchema,
          },
        });
        
        const reportData = JSON.parse(response.text) as ReportData;
        setReport(reportData);

        // Once report is ready, trigger image generation based on the quote
        if (reportData.closingLine) {
          generateImage(reportData.closingLine);
        }

        const newTotalCredits = currentCredits + reportData.creditsEarned;
        localStorage.setItem('totalCredits', newTotalCredits.toString());
        localStorage.setItem('streak', reportData.streakStatus.toString());
        setTotalCredits(newTotalCredits);
        
        const today = new Date().toISOString().split('T')[0];
        const performanceEntry = { date: today, percentage: reportData.completionPercentage };
        const historyStr = localStorage.getItem('monthlyPerformance');
        const history = historyStr ? JSON.parse(historyStr) : [];
        const newHistory = history.filter((d: any) => d.date !== today);
        newHistory.push(performanceEntry);
        localStorage.setItem('monthlyPerformance', JSON.stringify(newHistory));

      } catch (err) {
        setError("Analysis failed. This usually happens if the call data was incomplete.");
      }
    };

    generateReport();
  }, [transcript, mood, generateImage]);
  
  const shareOnWhatsApp = () => {
    if (!report) return;
    const { tasks, status, completionPercentage, closingLine } = report;
    let taskSummary = tasks.map(t => `${t.completed ? '✅' : '❌'} ${t.name}`).join('\n');
    const message = `*🌟 My Daily Inspiration 🌟*\n\n"${closingLine}"\n\n*Today's Recap:*\nInitial Mood: ${mood || 'Unknown'}\nStatus: ${status} (${completionPercentage}%)\n\n*Tasks:*\n${taskSummary}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  if (error) return (
    <div className="flex flex-col items-center justify-center text-center h-full p-8 bg-black">
      <h1 className="text-2xl font-bold text-white">Report Unavailable</h1>
      <p className="text-gray-400 mt-4 text-sm">{error}</p>
      <button onClick={onNextDay} className="mt-12 w-full py-4 bg-white text-black font-black rounded-2xl uppercase text-sm">Dismiss</button>
    </div>
  );

  if (!report) return (
    <div className="flex flex-col items-center justify-center text-center h-full p-8 bg-black">
       <div className="w-20 h-20 border-4 border-t-purple-500 border-gray-800 rounded-full animate-spin"></div>
       <h1 className="text-xl font-bold text-white mt-8 tracking-tight">Finalizing Report</h1>
       <p className="text-gray-500 mt-2 text-xs uppercase tracking-widest">Generating Your Daily Insights...</p>
    </div>
  );

  return (
    <div className="flex flex-col h-full p-6 bg-black text-white animate-fadeIn overflow-hidden">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-black tracking-tight">Daily Recap</h1>
        <div className="w-10 h-10 rounded-xl bg-purple-900/30 border border-purple-500/30 flex items-center justify-center text-xl">
            {mood || '✨'}
        </div>
      </div>

      <div className="flex-grow overflow-y-auto space-y-4 pr-1 scrollbar-hide">
        {/* Inspirational Image & Quote Card */}
        <div className="relative rounded-[2rem] overflow-hidden bg-[#121225] border border-white/5 shadow-2xl group min-h-[180px]">
          {isGeneratingImage ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 animate-pulse">
                <span className="text-2xl mb-2">🎨</span>
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Painting Motivation...</p>
            </div>
          ) : motivatingImageUrl ? (
            <>
              <img src={motivatingImageUrl} alt="Motivation" className="w-full h-full object-cover opacity-60 scale-105 group-hover:scale-110 transition-transform duration-[2s]" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>
              <div className="absolute inset-x-0 bottom-0 p-5 text-center">
                <p className="text-white text-sm font-bold italic leading-relaxed drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  "{report.closingLine}"
                </p>
              </div>
            </>
          ) : (
             <div className="p-6 text-center italic text-gray-400">
               "{report.closingLine}"
             </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
             <div className="p-3 rounded-2xl bg-[#121225] border border-white/5">
                <div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1">SCORE</div>
                <div className="font-black text-lg text-purple-400">{report.completionPercentage}%</div>
            </div>
             <div className="p-3 rounded-2xl bg-[#121225] border border-white/5">
                <div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1">XP</div>
                <div className="font-black text-lg text-green-400">+{report.creditsEarned}</div>
            </div>
             <div className="p-3 rounded-2xl bg-[#121225] border border-white/5">
                <div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1">FIRE</div>
                <div className="font-black text-lg text-orange-500">🔥{report.streakStatus}</div>
            </div>
        </div>

        <MonthlyGraph />

        <div className="bg-[#121225] p-5 rounded-3xl border border-white/5">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Initial Mood: {mood || 'Not Logged'}</h3>
            <ul className="space-y-3">
                {report.tasks.map((task, i) => (
                    <li key={i} className="flex items-center space-x-3">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${task.completed ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}>
                            {task.completed ? '✓' : '×'}
                        </div>
                        <span className={`text-sm font-medium ${task.completed ? 'text-gray-500 line-through' : 'text-gray-200'}`}>{task.name}</span>
                    </li>
                ))}
            </ul>
        </div>

        <div className="bg-[#121225] p-5 rounded-3xl border border-white/5 space-y-4">
            <div>
                <h4 className="text-[10px] font-bold text-purple-500 uppercase tracking-widest mb-1">Vibe Analysis</h4>
                <p className="text-sm text-gray-300 leading-relaxed">{report.moodAnalysis}</p>
            </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col space-y-3">
        <button onClick={shareOnWhatsApp} className="w-full py-4 bg-[#25D366] text-white font-bold rounded-2xl flex items-center justify-center space-x-2 active:scale-95 transition-all">
            <WhatsAppIcon className="w-5 h-5 fill-white" />
            <span className="text-sm uppercase tracking-tighter">Share Inspiration</span>
        </button>
        <button onClick={onNextDay} className="w-full py-4 bg-white text-black font-black rounded-2xl active:scale-95 transition-all uppercase tracking-tighter text-sm">
            Done for Today
        </button>
      </div>
    </div>
  );
};

export default DashboardScreen;
