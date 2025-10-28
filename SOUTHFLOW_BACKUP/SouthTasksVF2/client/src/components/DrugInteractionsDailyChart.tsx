import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, eachDayOfInterval, subDays } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical } from "lucide-react";

interface Medication {
  id: string;
  medicationDate: string;
  medicationTypeId: string;
  dose: string;
}

interface DrugInteractionsDailyChartProps {
  medications: Medication[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border border-border rounded-md p-3 shadow-lg">
        <p className="text-sm font-semibold mb-1">{payload[0].payload.date}</p>
        <p className="text-xs text-muted-foreground">
          Total de prises: <span className="font-mono font-semibold">{payload[0].value}</span>
        </p>
      </div>
    );
  }
  return null;
};

export function DrugInteractionsDailyChart({ medications }: DrugInteractionsDailyChartProps) {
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

  const drugColor = colorSettings?.drugInteractions || "#3b82f6";

  const [days, setDays] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('drugInteractionsDailyDays');
      if (saved) return parseInt(saved);
    }
    return 7;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('drugInteractionsDailyDays', days.toString());
    }
  }, [days]);

  const aggregateByDay = () => {
    const now = new Date();
    const startDate = subDays(now, days - 1);
    const dateRange = eachDayOfInterval({ start: startDate, end: now });

    const dailyCounts: Record<string, number> = {};
    dateRange.forEach(date => {
      const key = format(date, 'yyyy-MM-dd');
      dailyCounts[key] = 0;
    });

    medications.forEach(med => {
      const medDate = new Date(med.medicationDate);
      const key = format(medDate, 'yyyy-MM-dd');
      if (dailyCounts.hasOwnProperty(key)) {
        dailyCounts[key]++;
      }
    });

    const chartData = dateRange.map(date => {
      const isoKey = format(date, 'yyyy-MM-dd');
      return {
        date: format(date, 'dd MMM'),
        count: dailyCounts[isoKey] || 0,
      };
    });

    return chartData;
  };

  const chartData = aggregateByDay();
  const totalMedications = chartData.reduce((sum, d) => sum + d.count, 0);
  const avgPerDay = chartData.length > 0 
    ? (totalMedications / chartData.length).toFixed(1)
    : '0';

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">Drug Interactions - Vue par jour</h3>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-2 hover:bg-accent rounded-md transition-colors">
              <MoreVertical className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setDays(7)}>
              7 jours {days === 7 && '✓'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDays(14)}>
              14 jours {days === 14 && '✓'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDays(30)}>
              30 jours {days === 30 && '✓'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {totalMedications === 0 ? (
        <div className="h-80 flex items-center justify-center text-muted-foreground">
          Aucune prise de médicament enregistrée
        </div>
      ) : (
        <>
          <div className="mb-4 flex gap-6">
            <p className="text-sm text-muted-foreground">
              Total: <span className="font-mono font-semibold">{totalMedications}</span> prises
            </p>
            <p className="text-sm text-muted-foreground">
              Moyenne: <span className="font-mono font-semibold">{avgPerDay}</span> par jour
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
                label={{ value: 'Nombre de prises', angle: -90, position: 'insideLeft', fill: '#999' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="count" 
                fill={drugColor}
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </Card>
  );
}
