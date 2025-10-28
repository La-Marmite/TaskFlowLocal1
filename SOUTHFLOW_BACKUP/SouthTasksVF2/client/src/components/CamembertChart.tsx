import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { MoreVertical } from "lucide-react";
import { getSubcategories, getWorkTimeAnalytics } from "@/lib/api";
import type { Task, Category, WalletTransaction } from "@shared/schema";

interface CamembertChartProps {
  tasks: Task[];
  categories: Category[];
  transactions: WalletTransaction[];
}

export function CamembertChart({ tasks, categories, transactions }: CamembertChartProps) {
  const [dataSource, setDataSource] = useState<'coins' | 'tickets' | 'total' | 'time'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('camembertChartDataSource');
      if (saved) return saved as 'coins' | 'tickets' | 'total' | 'time';
    }
    return 'total';
  });
  
  const [timeframe, setTimeframe] = useState<'D' | 'W' | 'M' | 'Y' | 'A'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('camembertChartTimeframe');
      if (saved) return saved as 'D' | 'W' | 'M' | 'Y' | 'A';
    }
    return 'A';
  });
  
  const [groupBy, setGroupBy] = useState<'category' | 'subcategory'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('camembertChartGroupBy');
      if (saved) return saved as 'category' | 'subcategory';
    }
    return 'category';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('camembertChartDataSource', dataSource);
    }
  }, [dataSource]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('camembertChartTimeframe', timeframe);
    }
  }, [timeframe]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('camembertChartGroupBy', groupBy);
    }
  }, [groupBy]);

  const { data: allSubcategories = [] } = useQuery({
    queryKey: ['/api/subcategories'],
    queryFn: () => getSubcategories(),
  });

  const { data: workTimeData } = useQuery({
    queryKey: ['/api/analytics/work-time', groupBy, timeframe],
    queryFn: () => getWorkTimeAnalytics(groupBy, timeframe),
    enabled: dataSource === 'time',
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
      case 'Y':
        cutoff.setFullYear(now.getFullYear() - 1);
        break;
      case 'A':
      default:
        return null;
    }
    
    return cutoff;
  };

  const aggregateByCategory = () => {
    const categoryMap = new Map<string, number>();
    const cutoffDate = getCutoffDate();

    if (dataSource === 'coins' || dataSource === 'tickets' || dataSource === 'total') {
      // Filter transactions by timeframe and category
      if (transactions && transactions.length > 0) {
        transactions.forEach((tx) => {
          if (!tx.categoryId) return;
          if (cutoffDate && new Date(tx.createdAt) < cutoffDate) return;
          
          let value = 0;
          if (dataSource === 'coins' && tx.pointType === 'coin') {
            value = tx.type === 'earn' ? tx.amount : -tx.amount;
          } else if (dataSource === 'tickets' && tx.pointType === 'ticket') {
            value = tx.type === 'earn' ? tx.amount : -tx.amount;
          } else if (dataSource === 'total' && (tx.pointType === 'coin' || tx.pointType === 'ticket')) {
            value = tx.type === 'earn' ? tx.amount : -tx.amount;
          }
          
          if (value !== 0) {
            const current = categoryMap.get(tx.categoryId) || 0;
            categoryMap.set(tx.categoryId, current + value);
          }
        });
      }
    }

    return categories
      .map((category) => ({
        name: category.name,
        value: Math.max(0, categoryMap.get(category.id) || 0),
        color: category.color,
        emoji: category.emoji,
        imageUrl: category.imageUrl,
      }))
      .filter((item) => item.value > 0);
  };

  const aggregateBySubcategory = () => {
    const subcategoryMap = new Map<string, number>();
    const cutoffDate = getCutoffDate();

    if (dataSource === 'coins' || dataSource === 'tickets' || dataSource === 'total') {
      // Filter transactions by timeframe and subcategory
      if (transactions && transactions.length > 0) {
        transactions.forEach((tx) => {
          if (!tx.subcategoryId) return;
          if (cutoffDate && new Date(tx.createdAt) < cutoffDate) return;
          
          let value = 0;
          if (dataSource === 'coins' && tx.pointType === 'coin') {
            value = tx.type === 'earn' ? tx.amount : -tx.amount;
          } else if (dataSource === 'tickets' && tx.pointType === 'ticket') {
            value = tx.type === 'earn' ? tx.amount : -tx.amount;
          } else if (dataSource === 'total' && (tx.pointType === 'coin' || tx.pointType === 'ticket')) {
            value = tx.type === 'earn' ? tx.amount : -tx.amount;
          }
          
          if (value !== 0) {
            const current = subcategoryMap.get(tx.subcategoryId) || 0;
            subcategoryMap.set(tx.subcategoryId, current + value);
          }
        });
      }
    }

    return allSubcategories
      .map((subcategory) => ({
        name: subcategory.name,
        value: Math.max(0, subcategoryMap.get(subcategory.id) || 0),
        color: subcategory.color,
        emoji: subcategory.emoji,
        imageUrl: subcategory.imageUrl,
      }))
      .filter((item) => item.value > 0);
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h${minutes > 0 ? ` ${minutes}m` : ''}`;
    }
    return `${minutes}m`;
  };

  const getData = () => {
    if (dataSource === 'time' && workTimeData) {
      return workTimeData.items.map(item => ({
        name: item.name,
        value: item.totalSeconds / 3600, // Convert to hours for display
        valueSeconds: item.totalSeconds,
        color: item.color,
        emoji: item.emoji,
        imageUrl: item.imageUrl,
      }));
    }
    
    return groupBy === 'category' ? aggregateByCategory() : aggregateBySubcategory();
  };

  const data = getData();
  const total = data.reduce((sum, item) => sum + item.value, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const entry = payload[0];
      const percentValue = ((entry.value / total) * 100).toFixed(1);
      
      return (
        <div className="bg-background border border-border rounded-md p-3 shadow-lg">
          <div className="flex items-center gap-2 mb-1">
            {entry.payload.imageUrl ? (
              <img 
                src={entry.payload.imageUrl} 
                alt={entry.payload.name}
                className="w-6 h-6 object-cover rounded"
              />
            ) : (
              <span className="text-xl">{entry.payload.emoji || '📁'}</span>
            )}
            <span className="font-semibold">{entry.payload.name}</span>
          </div>
          <div className="text-sm text-muted-foreground">
            {dataSource === 'time' 
              ? formatTime(entry.payload.valueSeconds || 0)
              : `${entry.value} points`
            } ({percentValue}%)
          </div>
        </div>
      );
    }
    return null;
  };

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
              <DropdownMenuItem onClick={() => setDataSource('coins')}>
                <span className={`font-bold ${dataSource === 'coins' ? 'text-primary' : ''}`}>Coins</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDataSource('tickets')}>
                <span className={`font-bold ${dataSource === 'tickets' ? 'text-primary' : ''}`}>Tickets</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDataSource('total')}>
                <span className={`font-bold ${dataSource === 'total' ? 'text-primary' : ''}`}>Total</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDataSource('time')}>
                <span className={`font-bold ${dataSource === 'time' ? 'text-primary' : ''}`}>Temps</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setGroupBy('category')}>
                <span className={`font-bold ${groupBy === 'category' ? 'text-primary' : ''}`}>Catégories</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setGroupBy('subcategory')}>
                <span className={`font-bold ${groupBy === 'subcategory' ? 'text-primary' : ''}`}>Sous-catégories</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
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
              <DropdownMenuItem onClick={() => setTimeframe('A')}>
                <span className={`font-bold ${timeframe === 'A' ? 'text-primary' : ''}`}>A</span>
                <span className="ml-2">Tous</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <h3 className="text-lg font-semibold mb-4">Pie Chart</h3>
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
            <DropdownMenuItem onClick={() => setDataSource('coins')}>
              <span className={`font-bold ${dataSource === 'coins' ? 'text-primary' : ''}`}>Coins</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDataSource('tickets')}>
              <span className={`font-bold ${dataSource === 'tickets' ? 'text-primary' : ''}`}>Tickets</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDataSource('total')}>
              <span className={`font-bold ${dataSource === 'total' ? 'text-primary' : ''}`}>Total</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDataSource('time')}>
              <span className={`font-bold ${dataSource === 'time' ? 'text-primary' : ''}`}>Temps</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setGroupBy('category')}>
              <span className={`font-bold ${groupBy === 'category' ? 'text-primary' : ''}`}>Catégories</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setGroupBy('subcategory')}>
              <span className={`font-bold ${groupBy === 'subcategory' ? 'text-primary' : ''}`}>Sous-catégories</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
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
            <DropdownMenuItem onClick={() => setTimeframe('A')}>
              <span className={`font-bold ${timeframe === 'A' ? 'text-primary' : ''}`}>A</span>
              <span className="ml-2">Tous</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <h3 className="text-lg font-semibold mb-4">Pie Chart</h3>
      <ResponsiveContainer width="100%" height={340}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            outerRadius={150}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap items-center justify-center gap-4 mt-4">
        {data.map((entry, index) => (
          <div key={index} className="flex items-center gap-2">
            <div 
              className="w-4 h-4 rounded" 
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-sm text-muted-foreground">{entry.name}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
