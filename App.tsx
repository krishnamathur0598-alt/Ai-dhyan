
import React, { useState, useCallback, useEffect, useRef } from 'react';
import WelcomeScreen from './components/WelcomeScreen';
import IncomingCallScreen from './components/IncomingCallScreen';
import ActiveCallScreen from './components/ActiveCallScreen';
import TaskInputScreen from './components/TaskInputScreen';
import DashboardScreen from './components/DashboardScreen';
import SettingsScreen from './components/SettingsScreen';
import MoodSelectionScreen from './components/MoodSelectionScreen';

export type AppState = 'settings' | 'task_input' | 'idle' | 'incoming' | 'mood_selection' | 'active' | 'dashboard' | 'loading_dashboard';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>('idle');
  const [todaysTasks, setTodaysTasks] = useState<string[]>([]);
  const [callTranscript, setCallTranscript] = useState<string | null>(null);
  const [callTime, setCallTime] = useState<string | null>(null);
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const lastTriggeredMinute = useRef<string | null>(null);

  // Load initial state
  useEffect(() => {
    const storedTime = localStorage.getItem('callTime');
    const storedTasks = localStorage.getItem('todaysTasks');
    
    if (storedTime) {
      setCallTime(storedTime);
      if (storedTasks) {
        setTodaysTasks(JSON.parse(storedTasks));
        setAppState('idle');
      } else {
        setAppState('idle');
      }
    } else {
      setAppState('settings');
    }
  }, []);

  // Precise automatic call logic
  useEffect(() => {
    const interval = setInterval(() => {
      if (appState !== 'idle' || !callTime) return;
      
      const now = new Date();
      const HH = now.getHours().toString().padStart(2, '0');
      const MM = now.getMinutes().toString().padStart(2, '0');
      const currentTime = `${HH}:${MM}`;
      
      if (currentTime === callTime) {
        const today = now.toISOString().split('T')[0];
        const lastDate = localStorage.getItem('lastCompletionDate');
        
        if (lastTriggeredMinute.current !== currentTime && lastDate !== today) {
          lastTriggeredMinute.current = currentTime;
          setAppState('incoming');
        }
      } else {
        if (lastTriggeredMinute.current !== null) {
          lastTriggeredMinute.current = null;
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [appState, callTime]);

  const handleStartCallNow = useCallback(() => {
    setAppState('incoming');
  }, []);

  const handleAnswerCall = useCallback(() => {
    setAppState('mood_selection');
  }, []);

  const handleMoodSelected = (mood: string) => {
    setSelectedMood(mood);
    setAppState('active');
  };

  const handleDeclineCall = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem('lastCompletionDate', today);
    setAppState('idle');
  }, []);

  const handleEndCall = useCallback((transcript: string) => {
    setCallTranscript(transcript);
    setAppState('loading_dashboard');
  }, []);

  const handleTimeSet = (time: string) => {
    localStorage.setItem('callTime', time);
    localStorage.removeItem('lastCompletionDate');
    setCallTime(time);
    setAppState('idle');
  };
  
  const handleCancelSettings = () => {
    if (callTime) {
      setAppState('idle');
    }
  };

  const handleTasksCommitted = (tasks: string[]) => {
    localStorage.setItem('todaysTasks', JSON.stringify(tasks));
    setTodaysTasks(tasks);
    setAppState('idle');
  };

  const handleNextDay = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem('lastCompletionDate', today);
    localStorage.removeItem('todaysTasks');
    setTodaysTasks([]);
    setCallTranscript(null);
    setSelectedMood(null);
    setAppState('task_input');
  }, []);

  const renderContent = () => {
    switch (appState) {
      case 'settings':
        return <SettingsScreen onTimeSet={handleTimeSet} onCancel={handleCancelSettings} current={callTime || '09:00'} />;
      case 'task_input':
        return <TaskInputScreen onCommit={handleTasksCommitted} />;
      case 'idle':
        return (
          <WelcomeScreen 
            onStartCall={handleStartCallNow} 
            tasks={todaysTasks} 
            callTime={callTime} 
            onEditSettings={() => setAppState('settings')} 
            onEditTasks={() => setAppState('task_input')}
          />
        );
      case 'incoming':
        return <IncomingCallScreen onAnswer={handleAnswerCall} onDecline={handleDeclineCall} />;
      case 'mood_selection':
        return <MoodSelectionScreen onMoodSelected={handleMoodSelected} />;
      case 'active':
        return <ActiveCallScreen onEndCall={handleEndCall} tasks={todaysTasks} mood={selectedMood} />;
      case 'loading_dashboard':
      case 'dashboard':
         return <DashboardScreen transcript={callTranscript} mood={selectedMood} onNextDay={handleNextDay} />;
      default:
        return <div className="p-10 text-center text-gray-500">Loading System...</div>;
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0f1b] text-white flex items-center justify-center p-4 font-sans selection:bg-purple-500/30">
      <div className="w-full max-w-sm h-[667px] bg-black rounded-[3rem] shadow-[0_0_50px_rgba(0,0,0,0.5)] border-[8px] border-[#1a1a2e] overflow-hidden flex flex-col relative">
        <div className="h-6 w-full flex justify-between items-center px-8 pt-4 pb-2 z-50">
          <span className="text-[10px] font-bold">9:41</span>
          <div className="flex space-x-1">
            <div className="w-3 h-3 bg-white/20 rounded-full"></div>
            <div className="w-3 h-3 bg-white/20 rounded-full"></div>
          </div>
        </div>
        {renderContent()}
      </div>
    </div>
  );
};

export default App;
