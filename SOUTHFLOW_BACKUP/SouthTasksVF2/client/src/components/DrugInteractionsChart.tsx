import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical } from "lucide-react";

interface Medication {
  id: string;
  medicationDate: string;
  medicationTypeId: string;
  dose: string;
}

interface MedicationType {
  id: string;
  name: string;
  color?: string;
}

interface DrugInteractionsChartProps {
  medications: Medication[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border border-border rounded-md p-3 shadow-lg">
        <p className="text-sm font-semibold mb-2">{label}</p>
        {payload
          .filter((entry: any) => entry.value > 0)
          .map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: entry.color }} />
              <span className="text-xs text-muted-foreground">{entry.name}:</span>
              <span className="font-mono text-sm font-semibold">{entry.value}</span>
            </div>
          ))}
        <div className="mt-2 pt-2 border-t border-border">
          <span className="text-xs text-muted-foreground">
            Total: <span className="font-mono font-semibold">{payload.reduce((sum: number, entry: any) => sum + entry.value, 0)}</span>
          </span>
        </div>
      </div>
    );
  }
  return null;
};

export function DrugInteractionsChart({ medications }: DrugInteractionsChartProps) {
  const { data: colorSettings } = useQuery({
    queryKey: ['/api/settings/pils_charts_colors'],
    queryFn: async () => {
      const res = await fetch('/api/settings/pils_charts_colors');
      if (!res.ok) {
        return {
          sleepAnalysis: "#9333ea",
          drugInteractions: "#3b82f6",
          pillOrganizer: "#10b981",
        };
      }
      const data = await res.json();
      return data.value;
    },
  });

  const { data: medicationTypes = [] } = useQuery<MedicationType[]>({
    queryKey: ["medication-types"],
    queryFn: async () => {
      const res = await fetch("/api/medication-types");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const drugColor = colorSettings?.drugInteractions || "#3b82f6";

  const [timeframe, setTimeframe] = useState<'D' | 'W' | 'M' | 'Y'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('drugInteractionsTimeframe');
      if (saved) return saved as 'D' | 'W' | 'M' | 'Y';
    }
    return 'M';
  });

  const [isStacked, setIsStacked] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('drugInteractionsStacked');
      if (saved) return saved === 'true';
    }
    return true;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('drugInteractionsTimeframe', timeframe);
    }
  }, [timeframe]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('drugInteractionsStacked', String(isStacked));
    }
  }, [isStacked]);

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

  const aggregateByPeriod = () => {
    const { start, end } = getTimeRange();
    
    const filteredMedications = medications.filter(med => {
      const medDate = new Date(med.medicationDate);
      return medDate >= start && medDate <= end;
    });

    let periods: Date[] = [];
    let formatPattern = '';

    switch(timeframe) {
      case 'D': {
        const hours = Array.from({ length: 24 }, (_, i) => {
          const date = new Date(start);
          date.setHours(i);
          return date;
        });
        periods = hours;
        formatPattern = 'HH:mm';
        break;
      }
      case 'W': {
        periods = eachDayOfInterval({ start, end });
        formatPattern = 'EEE dd';
        break;
      }
      case 'M': {
        periods = eachWeekOfInterval({ start, end }, { weekStartsOn: 1 });
        formatPattern = 'dd MMM';
        break;
      }
      case 'Y': {
        periods = eachMonthOfInterval({ start, end });
        formatPattern = 'MMM yyyy';
        break;
      }
    }

    const periodData: Record<string, Record<string, number>> = {};
    
    periods.forEach(period => {
      const key = format(period, formatPattern);
      periodData[key] = {};
      medicationTypes.forEach(type => {
        periodData[key][type.id] = 0;
      });
    });

    filteredMedications.forEach(med => {
      const medDate = new Date(med.medicationDate);
      let periodKey = '';

      switch(timeframe) {
        case 'D': {
          periodKey = format(new Date(medDate.getFullYear(), medDate.getMonth(), medDate.getDate(), medDate.getHours()), formatPattern);
          break;
        }
        case 'W': {
          periodKey = format(startOfDay(medDate), formatPattern);
          break;
        }
        case 'M': {
          periodKey = format(startOfWeek(medDate, { weekStartsOn: 1 }), formatPattern);
          break;
        }
        case 'Y': {
          periodKey = format(new Date(medDate.getFullYear(), medDate.getMonth(), 1), formatPattern);
          break;
        }
      }

      if (periodData[periodKey]) {
        periodData[periodKey][med.medicationTypeId] = (periodData[periodKey][med.medicationTypeId] || 0) + 1;
      }
    });

    const chartData = Object.entries(periodData).map(([period, counts]) => {
      const dataPoint: any = { period };
      medicationTypes.forEach(type => {
        dataPoint[type.id] = counts[type.id] || 0;
      });
      return dataPoint;
    });

    return chartData;
  };

  const chartData = aggregateByPeriod();
  const totalIntakes = chartData.reduce((sum, period) => {
    return sum + medicationTypes.reduce((periodSum, type) => periodSum + (period[type.id] || 0), 0);
  }, 0);

  const activeMedTypes = medicationTypes.filter(type => 
    chartData.some(period => (period[type.id] || 0) > 0)
  );

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg md:text-xl font-semibold">Drug Interactions</h3>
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
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setIsStacked(!isStacked)}>
              {isStacked ? 'Barres empilées ✓' : 'Barres séparées ✓'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {totalIntakes === 0 ? (
        <div className="h-80 flex items-center justify-center text-muted-foreground">
          Aucune prise de médicament pour cette période
        </div>
      ) : (
        <>
          <div className="mb-3">
            <p className="text-xs md:text-sm text-muted-foreground">
              Total: <span className="font-mono font-semibold">{totalIntakes}</span> prises
            </p>
          </div>
          <ResponsiveContainer width="100%" height={380}>
            <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="period" 
                tick={{ fill: '#999', fontSize: 11 }}
                stroke="#444"
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis 
                tick={{ fill: '#999', fontSize: 12 }}
                stroke="#444"
                label={{ value: 'Nombre de prises', angle: -90, position: 'insideLeft', fill: '#999' }}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.1)' }} />
              <Legend 
                wrapperStyle={{ paddingTop: '10px' }}
                iconType="circle"
                formatter={(value: string) => {
                  const type = medicationTypes.find(t => t.id === value);
                  return <span className="text-sm">{type?.name || value}</span>;
                }}
              />
              {activeMedTypes.map((type, index) => (
                <Bar 
                  key={type.id}
                  dataKey={type.id} 
                  stackId={isStacked ? "medications" : undefined}
                  fill={type.color || drugColor}
                  radius={isStacked ? (index === activeMedTypes.length - 1 ? [8, 8, 0, 0] : [0, 0, 0, 0]) : [8, 8, 0, 0]}
                  name={type.name}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </Card>
  );
}
