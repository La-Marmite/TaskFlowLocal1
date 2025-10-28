import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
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

interface MedicationType {
  id: string;
  name: string;
  color?: string;
}

interface PillOrganizerChartProps {
  medications: Medication[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-background border border-border rounded-md p-3 shadow-lg">
        <p className="text-sm font-semibold mb-1">{data.name}</p>
        {data.payload.doses && (
          <p className="text-xs text-muted-foreground mb-1">
            Dosage: <span className="font-mono font-semibold">{data.payload.doses}</span>
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Prises: <span className="font-mono font-semibold">{data.value}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          Part: <span className="font-mono font-semibold">{data.payload.percentage}%</span>
        </p>
      </div>
    );
  }
  return null;
};

const generateColorPalette = (baseColor: string, count: number): string[] => {
  const colors: string[] = [];
  const hueShift = 360 / count;
  
  const hexToHSL = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return { h: 0, s: 50, l: 50 };
    
    let r = parseInt(result[1], 16) / 255;
    let g = parseInt(result[2], 16) / 255;
    let b = parseInt(result[3], 16) / 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    
    return { h: h * 360, s: s * 100, l: l * 100 };
  };
  
  const hsl = hexToHSL(baseColor);
  
  for (let i = 0; i < count; i++) {
    const newHue = (hsl.h + (i * hueShift)) % 360;
    const newSat = Math.max(40, Math.min(90, hsl.s + (i % 3 - 1) * 10));
    const newLight = Math.max(40, Math.min(70, hsl.l + (i % 2 === 0 ? 5 : -5)));
    colors.push(`hsl(${newHue}, ${newSat}%, ${newLight}%)`);
  }
  
  return colors;
};

export function PillOrganizerChart({ medications }: PillOrganizerChartProps) {
  const [timeframe, setTimeframe] = useState<'D' | 'W' | 'M'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pillOrganizerTimeframe');
      if (saved) return saved as 'D' | 'W' | 'M';
    }
    return 'M';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('pillOrganizerTimeframe', timeframe);
    }
  }, [timeframe]);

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

  const pillOrganizerColor = colorSettings?.pillOrganizer || "#10b981";

  const { data: medicationTypes = [] } = useQuery<MedicationType[]>({
    queryKey: ["medication-types"],
    queryFn: async () => {
      const res = await fetch("/api/medication-types");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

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
    }
    
    return cutoff;
  };

  const getFilteredMedications = () => {
    const cutoff = getCutoffDate();
    return medications.filter(med => {
      const medDate = new Date(med.medicationDate);
      return medDate >= cutoff;
    });
  };

  const aggregateByType = () => {
    const filteredMeds = getFilteredMedications();
    const typeCountsWithDoses: Record<string, { count: number; doses: Set<string> }> = {};
    
    filteredMeds.forEach(med => {
      if (!typeCountsWithDoses[med.medicationTypeId]) {
        typeCountsWithDoses[med.medicationTypeId] = { count: 0, doses: new Set() };
      }
      typeCountsWithDoses[med.medicationTypeId].count++;
      if (med.dose) {
        typeCountsWithDoses[med.medicationTypeId].doses.add(med.dose);
      }
    });

    const total = Object.values(typeCountsWithDoses).reduce((sum, data) => sum + data.count, 0);

    const chartData = Object.entries(typeCountsWithDoses).map(([typeId, data]) => {
      const type = medicationTypes.find(t => t.id === typeId);
      const dosesText = Array.from(data.doses).join(', ');
      return {
        name: type?.name || "Type inconnu",
        value: data.count,
        percentage: ((data.count / total) * 100).toFixed(1),
        color: type?.color || pillOrganizerColor,
        doses: dosesText,
      };
    }).sort((a, b) => b.value - a.value);

    return chartData;
  };

  const chartData = aggregateByType();
  const filteredMedications = getFilteredMedications();
  const totalMedications = filteredMedications.length;

  const renderCustomLabel = (entry: any) => {
    return `${entry.percentage}%`;
  };

  const getTimeframeLabel = () => {
    switch(timeframe) {
      case 'D': return 'Jour';
      case 'W': return 'Semaine';
      case 'M': return 'Mois';
      default: return 'Mois';
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">Pill Organizer</h3>
        <DropdownMenu>
          <DropdownMenuTrigger className="p-2 hover:bg-accent rounded-md transition-colors">
            <MoreVertical className="h-5 w-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setTimeframe('D')}>
              {timeframe === 'D' && '✓ '}Jour
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTimeframe('W')}>
              {timeframe === 'W' && '✓ '}Semaine
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTimeframe('M')}>
              {timeframe === 'M' && '✓ '}Mois
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {chartData.length === 0 ? (
        <div className="h-80 flex items-center justify-center text-muted-foreground">
          Aucun médicament enregistré
        </div>
      ) : (
        <>
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              Total de prises: <span className="font-mono font-semibold">{totalMedications}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              Types différents: <span className="font-mono font-semibold">{chartData.length}</span>
            </p>
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={renderCustomLabel}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                verticalAlign="bottom" 
                height={36}
                formatter={(value) => (
                  <span className="text-sm">{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </>
      )}
    </Card>
  );
}
