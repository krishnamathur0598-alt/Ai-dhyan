
import { useState, useRef, useCallback } from 'react';

const useTimer = () => {
  const [time, setTime] = useState('00:00');
  const intervalRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min < 10 ? '0' : ''}${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now();
    intervalRef.current = window.setInterval(() => {
      if (startTimeRef.current) {
        const elapsedSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setTime(formatTime(elapsedSeconds));
      }
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  return { time, startTimer, stopTimer };
};

export default useTimer;
