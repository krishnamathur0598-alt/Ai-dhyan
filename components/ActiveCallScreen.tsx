
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob as GenAIBlob } from '@google/genai';
import { EndCallIcon } from './icons/EndCallIcon';
import useTimer from '../hooks/useTimer';
import { encode, decode, decodeAudioData } from '../utils/audio';

interface ActiveCallScreenProps {
  onEndCall: (transcript: string) => void;
  tasks: string[];
  mood: string | null;
}

function createBlob(data: Float32Array): GenAIBlob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

const ActiveCallScreen: React.FC<ActiveCallScreenProps> = ({ onEndCall, tasks, mood }) => {
  const { time, startTimer, stopTimer } = useTimer();
  const sessionRef = useRef<any>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const transcriptRef = useRef('--- CALL SESSION LOG ---\n');
  const [status, setStatus] = useState('Connecting...');

  const cleanUp = useCallback(async () => {
    stopTimer();
    
    if (sessionRef.current) {
        try { sessionRef.current.close(); } catch(e) {}
        sessionRef.current = null;
    }

    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
    }

    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }

    const safeClose = async (ref: React.MutableRefObject<AudioContext | null>) => {
        const ctx = ref.current;
        if (ctx && ctx.state !== 'closed') {
            try { await ctx.close(); } catch (e) {}
        }
        ref.current = null;
    };

    await safeClose(inputAudioContextRef);
    await safeClose(outputAudioContextRef);

    sourcesRef.current.forEach(source => {
        try { source.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();
  }, [stopTimer]);
  
  const handleEndCall = useCallback(async () => {
    await cleanUp();
    const finalTranscript = transcriptRef.current.trim();
    onEndCall(finalTranscript);
  }, [cleanUp, onEndCall]);

  useEffect(() => {
    let isMounted = true;
    startTimer();

    const moodContext = mood ? `The user explicitly stated they are feeling: ${mood}.` : "The user didn't specify a mood.";

    const systemInstruction = `You are a supportive, affirmative AI Accountability Coach. Your mission is to leave the user in an emotionally happy and empowered state of mind.

    ---
    **PERSONALIZATION CONTEXT**
    ${moodContext}
    If the user is feeling Low (😔), be extra gentle, validating, and slow down. Focus on self-compassion.
    If the user is Great (🤩) or Good (😊), celebrate their high energy and help them anchor it for tomorrow.
    If the user is Peaceful (🧘), maintain that calm, Zen atmosphere.

    ---
    **CORE PRINCIPLES**
    1. NEVER make the user feel guilty.
    2. BE THE ULTIMATE MOTIVATOR. Use affirmative language.
    3. FOCUS ON THE COMEBACK.

    ---
    **FLOW**
    1. GREETING: Start immediately. Acknowledge their mood if appropriate. "Hey! I see you're feeling ${mood || 'ready to talk'}. Let's look at: ${tasks.join(', ')}."
    2. CHECK-IN: Ask which ones were done. Listen with zero judgment.
    3. REFRAMING: Focus on the positive.
    4. EMOTIONAL SUPPORT: Spend time on their headspace.
    5. THE POWER CLOSING: Motivational quote and warm goodbye.`;

    const initialize = async () => {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

        const sessionPromise = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-09-2025',
          callbacks: {
            onopen: () => {
              if (!isMounted) return;
              setStatus('Connected');
              navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
                  if (!isMounted) return stream.getTracks().forEach(t => t.stop());
                  streamRef.current = stream;
                  inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                  const source = inputAudioContextRef.current.createMediaStreamSource(stream);
                  scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                  
                  scriptProcessorRef.current.onaudioprocess = (e) => {
                      sessionPromise.then(s => {
                        s.sendRealtimeInput({ media: createBlob(e.inputBuffer.getChannelData(0)) });
                      });
                  };
                  
                  source.connect(scriptProcessorRef.current);
                  scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
              }).catch(err => { 
                console.error("Mic access denied:", err);
                if (isMounted) setStatus('Mic Required'); 
                setTimeout(handleEndCall, 2000);
              });
            },
            onmessage: async (msg: LiveServerMessage) => {
              if (!isMounted) return;

              if (msg.serverContent?.inputTranscription?.text) {
                transcriptRef.current += `\nUSER: ${msg.serverContent.inputTranscription.text}`;
              }
              if (msg.serverContent?.outputTranscription?.text) {
                transcriptRef.current += `\nCOACH: ${msg.serverContent.outputTranscription.text}`;
              }

              const audio = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
              if (audio && outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
                setStatus('Coach Speaking...');
                try {
                  const audioBuffer = await decodeAudioData(decode(audio), outputAudioContextRef.current, 24000, 1);
                  const source = outputAudioContextRef.current.createBufferSource();
                  source.buffer = audioBuffer;
                  source.connect(outputAudioContextRef.current.destination);
                  
                  const st = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
                  source.start(st);
                  nextStartTimeRef.current = st + audioBuffer.duration;
                  sourcesRef.current.add(source);
                  
                  source.onended = () => { 
                    sourcesRef.current.delete(source); 
                    if (sourcesRef.current.size === 0 && isMounted) setStatus('Listening...'); 
                  };
                } catch (e) {
                  console.error("Audio decoding error:", e);
                }
              }

              if (msg.serverContent?.interrupted) {
                sourcesRef.current.forEach(s => { try { s.stop(); } catch(e) {} });
                sourcesRef.current.clear();
                nextStartTimeRef.current = 0;
              }
            },
            onerror: (e: any) => { 
              if (isMounted) {
                setStatus('Error (400)');
                setTimeout(handleEndCall, 2000);
              }
            },
            onclose: (e: any) => { 
                if (isMounted) handleEndCall(); 
            },
          },
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { 
              voiceConfig: { 
                prebuiltVoiceConfig: { voiceName: 'Zephyr' } 
              } 
            },
            systemInstruction: systemInstruction,
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        });
        sessionRef.current = await sessionPromise;
      } catch (error) {
        if (isMounted) {
            setStatus('Connection Error');
            setTimeout(handleEndCall, 2000);
        }
      }
    };
    
    initialize();
    return () => { isMounted = false; cleanUp(); };
  }, [startTimer, tasks, mood, handleEndCall, cleanUp]);

  return (
    <div className="flex flex-col items-center justify-between text-center h-full p-8 bg-black animate-fadeIn">
      <div className="mt-8">
        <div className={`w-24 h-24 rounded-full bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center mx-auto mb-4 transition-all duration-300 ${status.includes('Speaking') ? 'scale-110 shadow-[0_0_30px_rgba(139,92,246,0.6)]' : 'scale-100 opacity-80'}`}>
          <span className="text-4xl">{mood || '✨'}</span>
        </div>
        <h2 className="text-3xl font-bold text-white tracking-tight">AI Coach</h2>
        <p className="text-purple-400 font-mono text-sm mt-1 tracking-widest">{time}</p>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col items-center space-y-2">
            <p className={`text-sm font-bold uppercase tracking-[0.2em] transition-colors ${status.includes('Error') ? 'text-red-500' : 'text-gray-500'}`}>
                {status}
            </p>
            <div className="flex justify-center space-x-1.5 h-4">
                {[1,2,3,4,5].map(i => (
                    <div 
                        key={i} 
                        className={`w-1 rounded-full bg-purple-500 transition-all duration-200 ${status.includes('Speaking') ? 'h-4 animate-pulse' : 'h-1 opacity-20'}`} 
                        style={{ animationDelay: `${i * 0.1}s` }}
                    ></div>
                ))}
            </div>
        </div>
      </div>

      <div className="w-full flex justify-center items-center mb-8">
        <button 
          onClick={handleEndCall} 
          className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:bg-red-500 active:scale-90 transition-all group" 
          aria-label="End Call"
        >
          <EndCallIcon className="w-8 h-8 text-white" />
        </button>
      </div>
    </div>
  );
};

export default ActiveCallScreen;
