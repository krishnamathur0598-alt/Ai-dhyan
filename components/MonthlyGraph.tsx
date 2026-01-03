
import React, { useState, useEffect, useRef } from 'react';

interface PerformanceData {
  date: string; // YYYY-MM-DD
  percentage: number;
}

const MonthlyGraph: React.FC = () => {
  const [data, setData] = useState<PerformanceData[]>([]);
  const [tooltip, setTooltip] = useState<{ content: string; x: number; y: number } | null>(null);
  const [summary, setSummary] = useState({ perfectDays: 0, imperfectDays: 0, totalDaysLogged: 0 });
  const graphContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const historyStr = localStorage.getItem('monthlyPerformance');
    const history: PerformanceData[] = historyStr ? JSON.parse(historyStr) : [];
    
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthData = history.filter(d => {
        const date = new Date(d.date);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });

    setData(monthData);

    const perfectDays = monthData.filter(d => d.percentage === 100).length;
    setSummary({ 
      perfectDays, 
      imperfectDays: monthData.length - perfectDays,
      totalDaysLogged: monthData.length
    });

  }, []);

  const handleInteraction = (e: React.MouseEvent, dayData: PerformanceData) => {
    if (!graphContainerRef.current) return;

    const containerRect = graphContainerRef.current.getBoundingClientRect();
    const bar = e.currentTarget as SVGRectElement;
    const barRect = bar.getBoundingClientRect();

    const x = (barRect.left - containerRect.left) + (barRect.width / 2);
    const y = barRect.top - containerRect.top;

    setTooltip({
      content: `${dayData.percentage}%`,
      x: x,
      y: y,
    });
  };

  const handleMouseOut = () => {
    setTooltip(null);
  };
  
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const graphWidth = 300;
  const graphHeight = 80;
  const barWidth = graphWidth / daysInMonth;

  return (
    <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-sm font-semibold text-gray-400">Monthly Performance</h3>
        <span className="text-[10px] text-gray-500 uppercase tracking-wider">{new Intl.DateTimeFormat('en-US', { month: 'long' }).format(now)}</span>
      </div>
      
      <div className="relative" ref={graphContainerRef}>
        <svg width="100%" viewBox={`0 0 ${graphWidth} ${graphHeight}`} className="w-full overflow-visible">
          {/* Y-Axis lines */}
          {[50, 100].map(val => (
            <g key={val}>
                <line x1="0" x2={graphWidth} y1={graphHeight - (val/100 * graphHeight)} y2={graphHeight - (val/100 * graphHeight)} stroke="#374151" strokeWidth="0.5" strokeDasharray="3,3" />
                <text x="-2" y={graphHeight - (val/100 * graphHeight) + 2} fill="#4B5563" fontSize="5" textAnchor="end">{val}%</text>
            </g>
          ))}
          {/* Bars */}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const dayOfMonth = i + 1;
            const dayData = data.find(d => new Date(d.date).getDate() === dayOfMonth);
            
            // Empty placeholder bars for days not yet logged
            if (!dayData) {
              return (
                <rect key={i} x={i * barWidth} y={graphHeight - 2} width={barWidth - 1} height={2} fill="#1F2937" rx="1" />
              );
            }

            const barHeight = Math.max((dayData.percentage / 100) * graphHeight, 4);
            const x = i * barWidth;
            const y = graphHeight - barHeight;
            const colorClass = dayData.percentage === 100 ? '#10B981' : (dayData.percentage >= 60 ? '#F59E0B' : '#EF4444');

            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={barWidth - 1}
                height={barHeight}
                fill={colorClass}
                className="cursor-pointer transition-all hover:brightness-125"
                onMouseEnter={(e) => handleInteraction(e, dayData)}
                onClick={(e) => handleInteraction(e, dayData)}
                onMouseLeave={handleMouseOut}
                rx="1"
              />
            );
          })}
        </svg>
        {tooltip && (
          <div
            className="absolute bg-white text-black font-bold text-[10px] rounded px-1.5 py-0.5 pointer-events-none transform -translate-x-1/2 -translate-y-full shadow-lg z-10"
            style={{ left: `${tooltip.x}px`, top: `${tooltip.y - 4}px` }}
          >
            {tooltip.content}
            <div className="absolute bottom-[-3px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[3px] border-l-transparent border-r-[3px] border-r-transparent border-t-[3px] border-t-white"></div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 mt-4 pt-3 border-t border-gray-800">
          <div className="text-center">
              <div className="text-xl font-bold text-green-500">{summary.perfectDays}</div>
              <div className="text-[10px] text-gray-500 uppercase font-medium">Full Completion</div>
          </div>
          <div className="text-center">
              <div className="text-xl font-bold text-orange-400">{summary.imperfectDays}</div>
              <div className="text-[10px] text-gray-500 uppercase font-medium">Days Missed</div>
          </div>
      </div>
    </div>
  );
};

export default MonthlyGraph;
