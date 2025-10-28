import { useState, useMemo, useEffect } from "react";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical } from "lucide-react";

interface Task {
  id: string;
  status: string;
  completedAt?: Date | string | null;
}

interface FearGreedGaugeProps {
  tasks: Task[];
}

export function FearGreedGauge({ tasks }: FearGreedGaugeProps) {
  const [timeframe, setTimeframe] = useState<'D' | 'W' | 'M' | 'Y'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('fearGreedTimeframe');
      if (saved) return saved as 'D' | 'W' | 'M' | 'Y';
    }
    return 'D';
  });
  const [animatedValue, setAnimatedValue] = useState(0);
  const [animatedAngle, setAnimatedAngle] = useState(-90);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('fearGreedTimeframe', timeframe);
    }
  }, [timeframe]);
  
  const normalizedValue = useMemo(() => {
    const getCutoffDate = () => {
      const now = new Date();
      const cutoff = new Date();
      
      switch(timeframe) {
        case 'D':
          cutoff.setDate(now.getDate() - 1);
          break;
        case 'W':
          cutoff.setDate(now.getDate() - 7);
          break;
        case 'M':
          cutoff.setMonth(now.getMonth() - 1);
          break;
        case 'Y':
          cutoff.setFullYear(now.getFullYear() - 1);
          break;
      }
      
      return cutoff;
    };
    
    const getMaxTasks = () => {
      const now = new Date();
      const baseDaily = 30;
      
      switch(timeframe) {
        case 'D':
          return baseDaily;
        case 'W':
          return baseDaily * 7;
        case 'M': {
          const year = now.getFullYear();
          const month = now.getMonth();
          const daysInMonth = new Date(year, month + 1, 0).getDate();
          return baseDaily * daysInMonth;
        }
        case 'Y': {
          const year = now.getFullYear();
          const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
          const daysInYear = isLeapYear ? 366 : 365;
          return baseDaily * daysInYear;
        }
      }
    };
    
    const cutoffDate = getCutoffDate();
    const completedInTimeframe = (tasks || []).filter(t => {
      if (t.status !== 'completed') return false;
      if (!t.completedAt) return false;
      const completedDate = new Date(t.completedAt);
      return completedDate >= cutoffDate;
    }).length;
    
    const maxTasks = getMaxTasks();
    const value = Math.round((completedInTimeframe / maxTasks) * 100);
    return Math.max(0, Math.min(100, value));
  }, [tasks, timeframe]);
  
  useEffect(() => {
    const targetAngle = (normalizedValue / 100) * 180 - 90;
    const duration = 400;
    const steps = 60;
    const stepDuration = duration / steps;
    const startValue = animatedValue;
    const startAngle = animatedAngle;
    const deltaValue = normalizedValue - startValue;
    const deltaAngle = targetAngle - startAngle;
    
    let currentStep = 0;
    
    const timer = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      const easeProgress = progress < 0.5 
        ? 2 * progress * progress 
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      
      setAnimatedValue(startValue + deltaValue * easeProgress);
      setAnimatedAngle(startAngle + deltaAngle * easeProgress);
      
      if (currentStep >= steps) {
        clearInterval(timer);
        setAnimatedValue(normalizedValue);
        setAnimatedAngle(targetAngle);
      }
    }, stepDuration);
    
    return () => clearInterval(timer);
  }, [normalizedValue]);

  const interpolateColor = (value: number) => {
    const colors = [
      { threshold: 0, color: [239, 68, 68] },
      { threshold: 20, color: [249, 115, 22] },
      { threshold: 40, color: [234, 179, 8] },
      { threshold: 60, color: [132, 204, 22] },
      { threshold: 80, color: [34, 197, 94] },
    ];
    
    for (let i = 0; i < colors.length - 1; i++) {
      if (value >= colors[i].threshold && value < colors[i + 1].threshold) {
        const range = colors[i + 1].threshold - colors[i].threshold;
        const localValue = value - colors[i].threshold;
        const ratio = localValue / range;
        
        const r = Math.round(colors[i].color[0] + (colors[i + 1].color[0] - colors[i].color[0]) * ratio);
        const g = Math.round(colors[i].color[1] + (colors[i + 1].color[1] - colors[i].color[1]) * ratio);
        const b = Math.round(colors[i].color[2] + (colors[i + 1].color[2] - colors[i].color[2]) * ratio);
        
        return `rgb(${r}, ${g}, ${b})`;
      }
    }
    
    return value >= 80 ? 'rgb(34, 197, 94)' : 'rgb(239, 68, 68)';
  };

  const getLabel = (val: number) => {
    if (val < 20) return "Extreme Fear";
    if (val < 40) return "Fear";
    if (val < 60) return "Neutral";
    if (val < 80) return "Greed";
    return "Extreme Greed";
  };

  const currentColor = interpolateColor(animatedValue);

  return (
    <Card className="p-4 relative">
      <div className="absolute top-4 right-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-1 hover:bg-secondary rounded-md transition-colors">
              <MoreVertical className="w-5 h-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setTimeframe('D')}>
              <span className={`font-bold ${timeframe === 'D' ? 'text-primary' : ''}`}>D</span>
              <span className="ml-2">Daily</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTimeframe('W')}>
              <span className={`font-bold ${timeframe === 'W' ? 'text-primary' : ''}`}>W</span>
              <span className="ml-2">Weekly</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTimeframe('M')}>
              <span className={`font-bold ${timeframe === 'M' ? 'text-primary' : ''}`}>M</span>
              <span className="ml-2">Monthly</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTimeframe('Y')}>
              <span className={`font-bold ${timeframe === 'Y' ? 'text-primary' : ''}`}>Y</span>
              <span className="ml-2">Yearly</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <h3 className="text-lg font-semibold mb-4">Fear & Greed Index</h3>

      <div className="flex flex-col items-center">
        <svg width="200" height="120" viewBox="0 0 200 120">
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="25%" stopColor="#f97316" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="75%" stopColor="#84cc16" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
          </defs>
          
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth="16"
            strokeLinecap="round"
          />
          
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth="16"
            strokeLinecap="round"
            opacity="0.2"
          />
          
          <g transform={`rotate(${animatedAngle}, 100, 100)`}>
            <polygon
              points="100,30 95,40 100,35 105,40"
              fill={currentColor}
            />
            <line
              x1="100"
              y1="40"
              x2="100"
              y2="100"
              stroke={currentColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
          
          <circle cx="100" cy="100" r="6" fill={currentColor} />
        </svg>

        <div className="text-center mt-2">
          <p className="text-3xl font-bold font-mono" style={{ color: currentColor }}>
            {Math.round(animatedValue)}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {getLabel(Math.round(animatedValue))}
          </p>
        </div>
      </div>
    </Card>
  );
}
