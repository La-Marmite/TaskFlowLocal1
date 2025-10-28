import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, subDays, subWeeks, subMonths, subYears, startOfDay, endOfDay } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import { MoreVertical } from "lucide-react";
import { PointLogo } from "@/components/PointLogo";
import { XpLogo } from "@/components/XpLogo";

interface Transaction {
  id: number;
  type: 'earn' | 'spend';
  pointType: 'ticket' | 'coin' | 'xp';
  amount: number;
  description: string;
  createdAt: string;
}

interface BarChartComponentProps {
  transactions: Transaction[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border border-border rounded-md p-3 shadow-lg">
        <p className="text-xs text-muted-foreground mb-2">{payload[0].payload.period}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 mb-1">
            {entry.dataKey === 'tickets' && <PointLogo type="ticket" className="text-lg" />}
            {entry.dataKey === 'coins' && <PointLogo type="coin" className="text-lg" />}
            {entry.dataKey === 'xp' && <XpLogo className="text-lg" />}
            <span className="font-mono text-sm font-semibold" style={{ color: entry.color }}>
              {entry.value}
            </span>
            <span className="text-xs text-muted-foreground">
              {entry.dataKey === 'tickets' ? 'Jetons' : 
               entry.dataKey === 'coins' ? 'Coins' : 'XP'}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export function BarChartComponent({ transactions }: BarChartComponentProps) {
  const { data: colorSettings } = useQuery({
    queryKey: ['/api/settings/dashboard_colors'],
    queryFn: async () => {
      const res = await fetch('/api/settings/dashboard_colors');
      if (!res.ok) {
        return {
          jetons: "#fe2315",
          coins: "#EEAD00",
          xp: "#77BCFF",
        };
      }
      const data = await res.json();
      return data.value;
    },
  });

  const COLORS = {
    tickets: colorSettings?.jetons || "#fe2315",
    coins: colorSettings?.coins || "#EEAD00",
    xp: colorSettings?.xp || "#77BCFF",
  };
  const [timeframe, setTimeframe] = useState<'D' | 'W' | 'M' | 'Y'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('barChartTimeframe');
      if (saved) return saved as 'D' | 'W' | 'M' | 'Y';
    }
    return 'W';
  });
  
  const [showJetons, setShowJetons] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('barChartShowJetons');
      if (saved !== null) return saved === 'true';
    }
    return true;
  });
  
  const [showCoins, setShowCoins] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('barChartShowCoins');
      if (saved !== null) return saved === 'true';
    }
    return true;
  });
  
  const [showXP, setShowXP] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('barChartShowXP');
      if (saved !== null) return saved === 'true';
    }
    return true;
  });
  
  const [stacked, setStacked] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('barChartStacked');
      if (saved !== null) return saved === 'true';
    }
    return false;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('barChartTimeframe', timeframe);
    }
  }, [timeframe]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('barChartShowJetons', String(showJetons));
    }
  }, [showJetons]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('barChartShowCoins', String(showCoins));
    }
  }, [showCoins]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('barChartShowXP', String(showXP));
    }
  }, [showXP]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('barChartStacked', String(stacked));
    }
  }, [stacked]);
  
  const getCutoffDate = () => {
    const now = new Date();
    
    switch(timeframe) {
      case 'D':
        return subDays(now, 1);
      case 'W':
        return subWeeks(now, 1);
      case 'M':
        return subMonths(now, 1);
      case 'Y':
        return subYears(now, 1);
      default:
        return subWeeks(now, 1);
    }
  };
  
  const aggregateByPeriod = () => {
    const cutoffDate = getCutoffDate();
    const dataPoints: { period: string; tickets: number; coins: number; xp: number; total: number }[] = [];
    
    let weekStart: Date | null = null;
    let weekEnd: Date | null = null;
    
    if (timeframe === 'W') {
      const now = new Date();
      weekStart = startOfDay(subDays(now, 6));
      weekEnd = endOfDay(now);
    }
    
    const filteredTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.createdAt);
      if (timeframe === 'W' && weekStart && weekEnd) {
        return txDate >= weekStart && txDate <= weekEnd;
      }
      return txDate >= cutoffDate;
    });

    const periodMap = new Map<string, { tickets: number; coins: number; xp: number; sortKey: number }>();

    if (timeframe === 'W' && weekStart) {
      for (let i = 6; i >= 0; i--) {
        const date = subDays(new Date(), i);
        const periodKey = format(date, 'dd MMM');
        periodMap.set(periodKey, { tickets: 0, coins: 0, xp: 0, sortKey: startOfDay(date).getTime() });
      }
    }

    filteredTransactions.forEach((tx) => {
      let periodKey = '';
      const txDate = new Date(tx.createdAt);

      switch(timeframe) {
        case 'D':
          periodKey = format(txDate, 'HH:mm');
          break;
        case 'W':
          periodKey = format(txDate, 'dd MMM');
          break;
        case 'M':
          periodKey = format(txDate, 'dd MMM');
          break;
        case 'Y':
          periodKey = format(txDate, 'MMM yyyy');
          break;
      }

      if (!periodMap.has(periodKey)) {
        periodMap.set(periodKey, { tickets: 0, coins: 0, xp: 0, sortKey: txDate.getTime() });
      }

      const period = periodMap.get(periodKey)!;
      const amount = tx.type === 'earn' ? tx.amount : -tx.amount;

      if (tx.pointType === 'ticket') {
        period.tickets += amount;
      } else if (tx.pointType === 'coin') {
        period.coins += amount;
      } else if (tx.pointType === 'xp') {
        period.xp += amount;
      }
    });

    const sortedEntries = Array.from(periodMap.entries()).sort((a, b) => a[1].sortKey - b[1].sortKey);

    sortedEntries.forEach(([period, values]) => {
      const total = values.tickets + values.coins + values.xp;
      dataPoints.push({
        period,
        tickets: values.tickets,
        coins: values.coins,
        xp: values.xp,
        total,
      });
    });

    return dataPoints;
  };

  const data = aggregateByPeriod();

  const timeframeLabels = {
    'D': 'Jour',
    'W': 'Semaine',
    'M': 'Mois',
    'Y': 'Année',
  };

  const activeFilters = [
    showJetons && 'Jetons',
    showCoins && 'Coins',
    showXP && 'XP',
  ].filter(Boolean);

  // Calculate YAxis domain based on visible data
  const getYAxisDomain = (): [number, number] | ['auto', 'auto'] => {
    if (data.length === 0) return [0, 100];
    
    // If no filters are selected, use auto
    if (!showJetons && !showCoins && !showXP) {
      return ['auto', 'auto'];
    }
    
    let maxValue = -Infinity;
    let minValue = Infinity;
    
    data.forEach((point) => {
      if (showJetons && point.tickets !== undefined) {
        maxValue = Math.max(maxValue, point.tickets);
        minValue = Math.min(minValue, point.tickets);
      }
      if (showCoins && point.coins !== undefined) {
        maxValue = Math.max(maxValue, point.coins);
        minValue = Math.min(minValue, point.coins);
      }
      if (showXP && point.xp !== undefined) {
        maxValue = Math.max(maxValue, point.xp);
        minValue = Math.min(minValue, point.xp);
      }
    });

    // If no data was found, use auto
    if (maxValue === -Infinity || minValue === Infinity) {
      return ['auto', 'auto'];
    }

    // If all values are 0, set a small range
    if (maxValue === 0 && minValue === 0) {
      return [0, 5];
    }

    // Add padding to the domain
    const range = maxValue - minValue;
    const padding = range > 0 ? range * 0.15 : Math.abs(maxValue) * 0.15 || 1;
    
    const domainMin = Math.floor(minValue - padding);
    const domainMax = Math.ceil(maxValue + padding);
    
    return [domainMin, domainMax];
  };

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
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <span className="font-bold">Période</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem onClick={() => setTimeframe('D')}>
                  <span className={`font-bold ${timeframe === 'D' ? 'text-primary' : ''}`}>D</span>
                  <span className="ml-2">Jour</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTimeframe('W')}>
                  <span className={`font-bold ${timeframe === 'W' ? 'text-primary' : ''}`}>W</span>
                  <span className="ml-2">Semaine</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTimeframe('M')}>
                  <span className={`font-bold ${timeframe === 'M' ? 'text-primary' : ''}`}>M</span>
                  <span className="ml-2">Mois</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTimeframe('Y')}>
                  <span className={`font-bold ${timeframe === 'Y' ? 'text-primary' : ''}`}>Y</span>
                  <span className="ml-2">Année</span>
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <span className="font-bold">Affichage</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuCheckboxItem
                  checked={showJetons}
                  onCheckedChange={setShowJetons}
                >
                  Jetons
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={showCoins}
                  onCheckedChange={setShowCoins}
                >
                  Coins
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={showXP}
                  onCheckedChange={setShowXP}
                >
                  XP
                </DropdownMenuCheckboxItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            <DropdownMenuCheckboxItem
              checked={stacked}
              onCheckedChange={setStacked}
            >
              Bâtons empilés
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      
      <h3 className="text-lg font-semibold mb-4">
        Bar Chart
      </h3>
      
      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">
          Aucune donnée disponible pour cette période
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
            <XAxis 
              dataKey="period" 
              tick={{ fontSize: 12 }}
              stroke="hsl(var(--muted-foreground))"
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              stroke="hsl(var(--muted-foreground))"
              domain={getYAxisDomain()}
            />
            <Tooltip content={<CustomTooltip />} />
            {showJetons && (
              <Bar 
                dataKey="tickets" 
                fill={COLORS.tickets}
                stackId={stacked ? "stack" : undefined}
                name="Jetons"
              />
            )}
            {showCoins && (
              <Bar 
                dataKey="coins" 
                fill={COLORS.coins}
                stackId={stacked ? "stack" : undefined}
                name="Coins"
              />
            )}
            {showXP && (
              <Bar 
                dataKey="xp" 
                fill={COLORS.xp}
                stackId={stacked ? "stack" : undefined}
                name="XP"
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      )}
      
      <div className="flex items-center justify-center gap-6 mt-4">
        {showJetons && (
          <div className="flex items-center gap-2">
            <PointLogo type="ticket" className="text-sm" />
            <span className="text-sm text-muted-foreground">Jetons</span>
          </div>
        )}
        {showCoins && (
          <div className="flex items-center gap-2">
            <PointLogo type="coin" className="text-sm" />
            <span className="text-sm text-muted-foreground">Coins</span>
          </div>
        )}
        {showXP && (
          <div className="flex items-center gap-2">
            <XpLogo className="text-sm" />
            <span className="text-sm text-muted-foreground">XP</span>
          </div>
        )}
      </div>
    </Card>
  );
}
