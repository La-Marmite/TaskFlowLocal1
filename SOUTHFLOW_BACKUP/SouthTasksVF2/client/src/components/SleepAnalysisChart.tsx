import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { format } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical } from "lucide-react";

interface SleepSession {
  id: string;
  sleepDate: string;
  startTime: string;
  endTime: string;
  sleepQuality: number;
  wakeQuality: number;
  dayEnergy: number;
  notes?: string;
}

interface SleepAnalysisChartProps {
  sessions: SleepSession[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const dataPoint = payload[0].payload;
    return (
      <div className="bg-background border border-border rounded-md p-3 shadow-lg">
        <p className="text-xs text-muted-foreground mb-2">{dataPoint.date}</p>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs text-muted-foreground">Durée:</span>
          <span className="font-mono text-sm font-semibold" style={{ color: dataPoint.durationColor }}>
            {dataPoint.duration}h
          </span>
        </div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs text-muted-foreground">Qualité:</span>
          <span className="font-mono text-sm font-semibold" style={{ color: dataPoint.qualityColor }}>
            {dataPoint.quality}/10
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Qualité moy:</span>
          <span className="font-mono text-sm font-semibold" style={{ color: dataPoint.avgQualityColor }}>
            {dataPoint.avgQuality}/10
          </span>
        </div>
      </div>
    );
  }
  return null;
};

const getQualityColor = (quality: number): string => {
  const ratio = quality / 10;
  const red = Math.round(255 * (1 - ratio));
  const green = Math.round(255 * ratio);
  return `rgb(${red}, ${green}, 0)`;
};

export function SleepAnalysisChart({ sessions }: SleepAnalysisChartProps) {
  const { data: colorSettings } = useQuery({
    queryKey: ['/api/settings/pils_charts_colors'],
    queryFn: async () => {
      const res = await fetch('/api/settings/pils_charts_colors');
      if (!res.ok) {
        return {
          sleepAnalysis: "#9333ea",
          drugInteractions: "#3b82f6",
          pillOrganizer: "#10b981",
          qualitySleep: "#10b981",
          avgQuality: "#888888",
        };
      }
      const data = await res.json();
      return data.value;
    },
  });

  const sleepColor = colorSettings?.sleepAnalysis || "#9333ea";
  const qualitySleepColor = colorSettings?.qualitySleep || "#10b981";
  const avgQualityColor = colorSettings?.avgQuality || "#888888";

  const [timeframe, setTimeframe] = useState<'D' | 'W' | 'M' | 'Y'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sleepAnalysisTimeframe');
      if (saved) return saved as 'D' | 'W' | 'M' | 'Y';
    }
    return 'M';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sleepAnalysisTimeframe', timeframe);
    }
  }, [timeframe]);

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

  const calculateDuration = (startTime: string, endTime: string): number => {
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    
    let startMinutes = startHour * 60 + startMin;
    let endMinutes = endHour * 60 + endMin;
    
    // If end time is before start time, it means we crossed midnight
    if (endMinutes < startMinutes) {
      endMinutes += 24 * 60;
    }
    
    const durationMinutes = endMinutes - startMinutes;
    return Number((durationMinutes / 60).toFixed(1));
  };

  const aggregateByDate = () => {
    const cutoffDate = getCutoffDate();
    
    const filteredSessions = sessions.filter(session => {
      const sessionDate = new Date(session.sleepDate);
      return sessionDate >= cutoffDate;
    });

    const dataPoints = filteredSessions
      .sort((a, b) => new Date(a.sleepDate).getTime() - new Date(b.sleepDate).getTime())
      .map(session => {
        const duration = calculateDuration(session.startTime, session.endTime);
        const avgQuality = (session.sleepQuality + session.wakeQuality + session.dayEnergy) / 3;
        
        // Extract just the time from startTime (format: "HH:mm")
        const dateLabel = format(new Date(session.sleepDate), 'dd MMM') + ' ' + session.startTime;
        
        return {
          date: dateLabel,
          duration: duration,
          quality: session.sleepQuality,
          avgQuality: Number(avgQuality.toFixed(1)),
          durationColor: sleepColor,
          qualityColor: qualitySleepColor,
          avgQualityColor: avgQualityColor,
        };
      });

    return dataPoints;
  };

  const chartData = useMemo(() => aggregateByDate(), [sessions, timeframe]);
  const avgDuration = useMemo(() => 
    chartData.length > 0 
      ? (chartData.reduce((sum, d) => sum + d.duration, 0) / chartData.length).toFixed(1)
      : '0',
    [chartData]
  );
  const avgQuality = useMemo(() => 
    chartData.length > 0 
      ? (chartData.reduce((sum, d) => sum + d.avgQuality, 0) / chartData.length).toFixed(1)
      : '0',
    [chartData]
  );

  const getAverageQualityColor = () => {
    if (chartData.length === 0) return "#888";
    const totalQuality = chartData.reduce((sum, d) => sum + d.quality, 0);
    const avg = totalQuality / chartData.length;
    return getQualityColor(avg);
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg md:text-xl font-semibold">Sleep Analysis</h3>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-2 hover:bg-accent rounded-md transition-colors">
              <MoreVertical className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setTimeframe('D')}>
              Day {timeframe === 'D' && '✓'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTimeframe('W')}>
              Week {timeframe === 'W' && '✓'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTimeframe('M')}>
              Month {timeframe === 'M' && '✓'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTimeframe('Y')}>
              Year {timeframe === 'Y' && '✓'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {chartData.length === 0 ? (
        <div className="h-80 flex items-center justify-center text-muted-foreground">
          Aucune donnée de sommeil disponible pour cette période
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-3 md:gap-6">
            <p className="text-xs md:text-sm text-muted-foreground">
              Durée moyenne: <span className="font-mono font-semibold">{avgDuration}h</span>
            </p>
            <p className="text-xs md:text-sm text-muted-foreground">
              Qualité moyenne: <span className="font-mono font-semibold">{avgQuality}/10</span>
            </p>
          </div>
          <ResponsiveContainer width="100%" height={380}>
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="date" 
                tick={{ fill: '#999', fontSize: 11 }}
                stroke="#444"
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis 
                tick={{ fill: '#999', fontSize: 12 }}
                stroke="#444"
                label={{ value: 'Heures / Qualité', angle: -90, position: 'insideLeft', fill: '#999' }}
              />
              <Tooltip content={<CustomTooltip />} cursor={false} />
              
              <Line 
                type="monotone" 
                dataKey="duration" 
                stroke={sleepColor}
                strokeWidth={3}
                dot={false}
                activeDot={true}
                name="Durée"
              />
              
              <Line 
                type="monotone" 
                dataKey="quality" 
                stroke={qualitySleepColor}
                strokeWidth={3}
                dot={false}
                activeDot={true}
                name="Qualité sommeil"
              />
              
              <Line 
                type="monotone" 
                dataKey="avgQuality" 
                stroke={avgQualityColor}
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                activeDot={true}
                name="Qualité moyenne"
              />
            </LineChart>
          </ResponsiveContainer>
        </>
      )}
    </Card>
  );
}
