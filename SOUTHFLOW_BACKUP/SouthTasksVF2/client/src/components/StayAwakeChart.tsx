import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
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
  duration: number;
}

interface StayAwakeChartProps {
  sessions: SleepSession[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border border-border rounded-md p-3 shadow-lg">
        <p className="text-xs text-muted-foreground mb-2">{payload[0].payload.date}</p>
        <p className="text-sm">
          <span className="text-muted-foreground">Temps éveillé:</span>{' '}
          <span className="font-mono font-semibold">{payload[0].value}h</span>
        </p>
      </div>
    );
  }
  return null;
};

export function StayAwakeChart({ sessions }: StayAwakeChartProps) {
  const { data: colorSettings } = useQuery({
    queryKey: ['/api/settings/pils_charts_colors'],
    queryFn: async () => {
      const res = await fetch('/api/settings/pils_charts_colors');
      if (!res.ok) {
        return {
          stayAwakePositive: "#10b981",
          stayAwakeNegative: "#ef4444",
        };
      }
      const data = await res.json();
      return data.value;
    },
  });

  const positiveColor = colorSettings?.stayAwakePositive || "#10b981";
  const negativeColor = colorSettings?.stayAwakeNegative || "#ef4444";

  const [timeframe, setTimeframe] = useState<'D' | 'W' | 'M' | 'Y'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('stayAwakeTimeframe');
      if (saved) return saved as 'D' | 'W' | 'M' | 'Y';
    }
    return 'W';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('stayAwakeTimeframe', timeframe);
    }
  }, [timeframe]);

  const getTimeRange = () => {
    const now = new Date();
    let start: Date, end: Date;
    
    switch(timeframe) {
      case 'D':
        start = startOfDay(now);
        end = endOfDay(now);
        break;
      case 'W':
        start = startOfWeek(now);
        end = endOfWeek(now);
        break;
      case 'M':
        start = startOfMonth(now);
        end = endOfMonth(now);
        break;
      case 'Y':
        start = startOfYear(now);
        end = endOfYear(now);
        break;
    }
    
    return { start, end };
  };

  const aggregateAwakeTime = () => {
    const { start, end } = getTimeRange();
    
    const filteredSessions = sessions.filter(session => {
      const sessionDate = new Date(session.sleepDate);
      return sessionDate >= start && sessionDate <= end;
    });

    const dailySleepTime: Record<string, number> = {};
    
    filteredSessions.forEach(session => {
      const sessionDate = new Date(session.sleepDate);
      const [startHour, startMin] = session.startTime.split(':').map(Number);
      const [endHour, endMin] = session.endTime.split(':').map(Number);
      
      const startDateTime = new Date(sessionDate);
      startDateTime.setHours(startHour, startMin, 0, 0);
      
      const endDateTime = new Date(sessionDate);
      endDateTime.setHours(endHour, endMin, 0, 0);
      
      if (endDateTime <= startDateTime) {
        endDateTime.setDate(endDateTime.getDate() + 1);
      }
      
      let currentDate = new Date(startDateTime);
      while (currentDate < endDateTime) {
        const dayKey = format(currentDate, 'yyyy-MM-dd');
        const dayEnd = new Date(currentDate);
        dayEnd.setHours(23, 59, 59, 999);
        
        const sleepStart = currentDate;
        const sleepEnd = endDateTime < dayEnd ? endDateTime : dayEnd;
        const hoursSlept = (sleepEnd.getTime() - sleepStart.getTime()) / (1000 * 60 * 60);
        
        if (!dailySleepTime[dayKey]) {
          dailySleepTime[dayKey] = 0;
        }
        dailySleepTime[dayKey] += hoursSlept;
        
        currentDate = new Date(dayEnd);
        currentDate.setSeconds(currentDate.getSeconds() + 1);
      }
    });

    const allDates = new Set<string>();
    let currentDate = new Date(start);
    while (currentDate <= end) {
      allDates.add(format(currentDate, 'yyyy-MM-dd'));
      currentDate.setDate(currentDate.getDate() + 1);
    }

    const chartData = Array.from(allDates)
      .map(date => ({
        rawDate: date,
        date: format(new Date(date), 'dd MMM'),
        awakeTime: Number((24 - (dailySleepTime[date] || 0)).toFixed(1)),
      }))
      .sort((a, b) => new Date(a.rawDate).getTime() - new Date(b.rawDate).getTime());

    return chartData;
  };

  const chartData = aggregateAwakeTime();
  const avgAwakeTime = chartData.length > 0 
    ? (chartData.reduce((sum, d) => sum + d.awakeTime, 0) / chartData.length).toFixed(1)
    : '0';

  const BASELINE = 16;
  
  const getBarColor = (value: number) => {
    return value >= BASELINE ? positiveColor : negativeColor;
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">Stay Awake</h3>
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
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              Moyenne: <span className="font-mono font-semibold">{avgAwakeTime}h</span> éveillé par jour
            </p>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="date" 
                tick={{ fill: '#999', fontSize: 12 }}
                stroke="#444"
              />
              <YAxis 
                tick={{ fill: '#999', fontSize: 12 }}
                stroke="#444"
                label={{ value: 'Heures éveillé', angle: -90, position: 'insideLeft', fill: '#999' }}
                domain={[0, 24]}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="awakeTime" 
                radius={[8, 8, 0, 0]}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getBarColor(entry.awakeTime)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </Card>
  );
}
