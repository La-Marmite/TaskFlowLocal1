import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical } from "lucide-react";
import { PointLogo } from "@/components/PointLogo";

interface Transaction {
  id: number;
  type: 'earn' | 'spend';
  pointType: 'ticket' | 'coin' | 'xp';
  amount: number;
  description: string;
  createdAt: string;
}

interface SpaghettiChartProps {
  transactions: Transaction[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border border-border rounded-md p-3 shadow-lg">
        <p className="text-xs text-muted-foreground mb-2">{payload[0].payload.date}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 mb-1">
            {entry.dataKey === 'tickets' && <PointLogo type="ticket" className="text-lg" />}
            {entry.dataKey === 'coins' && <PointLogo type="coin" className="text-lg" />}
            <span className="font-mono text-sm font-semibold" style={{ color: entry.color }}>
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export function SpaghettiChart({ transactions }: SpaghettiChartProps) {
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

  const colors = colorSettings || {
    jetons: "#fe2315",
    coins: "#EEAD00",
    xp: "#77BCFF",
  };

  const [timeframe, setTimeframe] = useState<'D' | 'W' | 'M' | 'Y' | 'A'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('spaghettiChartTimeframe');
      if (saved) return saved as 'D' | 'W' | 'M' | 'Y' | 'A';
    }
    return 'A';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('spaghettiChartTimeframe', timeframe);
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
      case 'A':
      default:
        return null;
    }
    
    return cutoff;
  };
  
  const aggregateByDate = () => {
    const dataPoints: { date: string; tickets: number; coins: number }[] = [];

    let ticketBalance = 0;
    let coinBalance = 0;

    const sortedTransactions = [...transactions].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    const cutoffDate = getCutoffDate();
    let seedPointAdded = false;

    sortedTransactions.forEach((tx, index) => {
      if (cutoffDate && !seedPointAdded && new Date(tx.createdAt) >= cutoffDate) {
        const seedDate = format(cutoffDate, 'MMM dd HH:mm');
        dataPoints.push({
          date: seedDate,
          tickets: ticketBalance,
          coins: coinBalance,
        });
        seedPointAdded = true;
      }

      if (tx.pointType === 'ticket') {
        ticketBalance += tx.type === 'earn' ? tx.amount : -tx.amount;
      } else if (tx.pointType === 'coin') {
        coinBalance += tx.type === 'earn' ? tx.amount : -tx.amount;
      }

      if (!cutoffDate || new Date(tx.createdAt) >= cutoffDate) {
        const dateKey = format(new Date(tx.createdAt), 'MMM dd HH:mm');

        dataPoints.push({
          date: dateKey,
          tickets: ticketBalance,
          coins: coinBalance,
        });
      }
    });

    if (cutoffDate && !seedPointAdded && transactions.length > 0) {
      const seedDate = format(cutoffDate, 'MMM dd HH:mm');
      dataPoints.push({
        date: seedDate,
        tickets: ticketBalance,
        coins: coinBalance,
      });
    }

    return dataPoints;
  };

  const data = aggregateByDate();

  if (data.length === 0) {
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
              <DropdownMenuItem onClick={() => setTimeframe('A')}>
                <span className={`font-bold ${timeframe === 'A' ? 'text-primary' : ''}`}>A</span>
                <span className="ml-2">Tous</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <h3 className="text-lg font-semibold mb-4">Spaghetti Chart</h3>
        <p className="text-sm text-muted-foreground text-center py-8">
          Aucune donnée disponible
        </p>
      </Card>
    );
  }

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
            <DropdownMenuItem onClick={() => setTimeframe('A')}>
              <span className={`font-bold ${timeframe === 'A' ? 'text-primary' : ''}`}>A</span>
              <span className="ml-2">Tous</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <h3 className="text-lg font-semibold mb-4">Spaghetti Chart</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 12 }}
            stroke="hsl(var(--muted-foreground))"
          />
          <YAxis 
            tick={{ fontSize: 12 }}
            stroke="hsl(var(--muted-foreground))"
          />
          <Tooltip content={<CustomTooltip />} cursor={false} />
          <Line 
            type="monotone" 
            dataKey="tickets" 
            stroke={colors.jetons} 
            strokeWidth={3}
            name="Jetons"
            dot={false}
            activeDot={{ r: 6, fill: colors.jetons, stroke: "#fff", strokeWidth: 2 }}
          />
          <Line 
            type="monotone" 
            dataKey="coins" 
            stroke={colors.coins} 
            strokeWidth={3}
            name="Coins"
            dot={false}
            activeDot={{ r: 6, fill: colors.coins, stroke: "#fff", strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
      <div className="flex items-center justify-center gap-6 mt-4">
        <div className="flex items-center gap-2">
          <PointLogo type="ticket" className="text-xl" />
          <span className="text-sm text-muted-foreground">Jetons</span>
        </div>
        <div className="flex items-center gap-2">
          <PointLogo type="coin" className="text-xl" />
          <span className="text-sm text-muted-foreground">Coins</span>
        </div>
      </div>
    </Card>
  );
}
