import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HumanCard } from "@/components/HumanCard";
import { FearGreedGauge } from "@/components/FearGreedGauge";
import { SpaghettiChart } from "@/components/SpaghettiChart";
import { BarChartComponent } from "@/components/BarChartComponent";
import { CamembertChart } from "@/components/CamembertChart";
import { SleepAnalysisChart } from "@/components/SleepAnalysisChart";
import { DrugInteractionsChart } from "@/components/DrugInteractionsChart";
import { PillOrganizerChart } from "@/components/PillOrganizerChart";
import { StayAwakeChart } from "@/components/StayAwakeChart";
import { getWalletTransactions, getCategories, getTasks, getSetting } from "@/lib/api";

interface DashboardSection {
  id: string;
  name: string;
  visible: boolean;
  order: number;
}

const DEFAULT_SECTIONS: DashboardSection[] = [
  { id: "human-card", name: "Carte Humain", visible: true, order: 0 },
  { id: "fear-greed", name: "Fear & Greed", visible: true, order: 1 },
  { id: "spaghetti", name: "Spaghetti Chart", visible: true, order: 2 },
  { id: "bar-chart", name: "Bar Chart", visible: true, order: 3 },
  { id: "camembert", name: "Pie Chart", visible: true, order: 4 },
  { id: "sleep-analysis", name: "Sleep Analysis", visible: true, order: 5 },
  { id: "drug-interactions", name: "Drug Interactions", visible: true, order: 6 },
  { id: "pill-organizer", name: "Pill Organizer", visible: true, order: 7 },
  { id: "stay-awake", name: "Stay Awake", visible: true, order: 8 },
];

export default function WalletPage() {
  const queryClient = useQueryClient();

  const { data: transactions = [] } = useQuery({
    queryKey: ['/api/wallet/transactions'],
    queryFn: getWalletTransactions,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['/api/categories'],
    queryFn: getCategories,
  });

  const { data: allTasks = [] } = useQuery({
    queryKey: ['/api/tasks/all'],
    queryFn: () => getTasks(),
  });

  const { data: sleepSessions = [] } = useQuery({
    queryKey: ['/api/sleep-sessions'],
    queryFn: async () => {
      const res = await fetch('/api/sleep-sessions');
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json();
    },
  });

  const { data: medications = [] } = useQuery({
    queryKey: ['/api/medications'],
    queryFn: async () => {
      const res = await fetch('/api/medications');
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json();
    },
  });

  const { data: sectionOrderSetting } = useQuery({
    queryKey: ["setting", "dashboard_section_order"],
    queryFn: () => getSetting("dashboard_section_order"),
  });

  const mergeSections = (savedSections: DashboardSection[], defaultSections: DashboardSection[]): DashboardSection[] => {
    const savedMap = new Map(savedSections.map(s => [s.id, s]));
    const merged: DashboardSection[] = [];
    
    savedSections.forEach(section => {
      if (section.id !== 'pending-tasks') {
        merged.push(section);
      }
    });
    
    const maxOrder = merged.length > 0 ? Math.max(...merged.map(s => s.order)) : -1;
    let nextOrder = maxOrder + 1;
    
    defaultSections.forEach(defaultSection => {
      if (!savedMap.has(defaultSection.id)) {
        merged.push({
          ...defaultSection,
          order: nextOrder++,
        });
      }
    });
    
    return merged.sort((a, b) => a.order - b.order);
  };

  let sections = DEFAULT_SECTIONS;
  if (sectionOrderSetting?.value) {
    try {
      const parsed = typeof sectionOrderSetting.value === 'string'
        ? JSON.parse(sectionOrderSetting.value)
        : sectionOrderSetting.value;
      if (Array.isArray(parsed)) {
        sections = mergeSections(parsed, DEFAULT_SECTIONS);
      }
    } catch (e) {
      console.error("Failed to parse section order setting", e);
    }
  }

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case "human-card":
        return <div className="mb-6" key="human-card"><HumanCard /></div>;
      case "fear-greed":
        return <FearGreedGauge key="fear-greed" tasks={allTasks} />;
      case "spaghetti":
        return <SpaghettiChart key="spaghetti" transactions={transactions} />;
      case "bar-chart":
        return <BarChartComponent key="bar-chart" transactions={transactions} />;
      case "camembert":
        return <CamembertChart key="camembert" tasks={allTasks} categories={categories} transactions={transactions} />;
      case "sleep-analysis":
        return (
          <SleepAnalysisChart 
            key="sleep-analysis"
            sessions={sleepSessions
              .filter((s: any) => s.sleepDate)
              .map((s: any) => ({
                ...s,
                sleepDate: typeof s.sleepDate === 'string' ? s.sleepDate : s.sleepDate.toISOString(),
              }))}
          />
        );
      case "drug-interactions":
        return (
          <DrugInteractionsChart 
            key="drug-interactions"
            medications={medications
              .filter((m: any) => m.medicationDate)
              .map((m: any) => ({
                ...m,
                medicationDate: typeof m.medicationDate === 'string' ? m.medicationDate : m.medicationDate.toISOString(),
              }))}
          />
        );
      case "pill-organizer":
        return (
          <PillOrganizerChart 
            key="pill-organizer"
            medications={medications
              .filter((m: any) => m.medicationDate)
              .map((m: any) => ({
                ...m,
                medicationDate: typeof m.medicationDate === 'string' ? m.medicationDate : m.medicationDate.toISOString(),
              }))}
          />
        );
      case "stay-awake":
        return (
          <StayAwakeChart 
            key="stay-awake"
            sessions={sleepSessions
              .filter((s: any) => s.sleepDate)
              .map((s: any) => ({
                ...s,
                sleepDate: typeof s.sleepDate === 'string' ? s.sleepDate : s.sleepDate.toISOString(),
              }))}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto overflow-x-hidden">
      <div className="mb-4 sm:mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold">Dashboard</h1>
      </div>

      <div className="space-y-6">
        {(() => {
          const visibleSections = sections.filter(s => s.visible);
          const renderedElements: React.ReactNode[] = [];
          const processedIndexes = new Set<number>();

          visibleSections.forEach((section, index) => {
            if (processedIndexes.has(index)) return;

            const rendered = renderSection(section.id);
            if (!rendered) return;

            if (section.id === "human-card") {
              renderedElements.push(rendered);
              processedIndexes.add(index);
              return;
            }

            const nextSection = visibleSections[index + 1];
            
            if (section.id === "fear-greed" && nextSection?.id === "spaghetti") {
              renderedElements.push(
                <div key="fear-spaghetti-grid" className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {renderSection("fear-greed")}
                  {renderSection("spaghetti")}
                </div>
              );
              processedIndexes.add(index);
              processedIndexes.add(index + 1);
              return;
            }

            if (section.id === "spaghetti" && nextSection?.id === "fear-greed") {
              renderedElements.push(
                <div key="spaghetti-fear-grid" className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {renderSection("spaghetti")}
                  {renderSection("fear-greed")}
                </div>
              );
              processedIndexes.add(index);
              processedIndexes.add(index + 1);
              return;
            }

            renderedElements.push(rendered);
            processedIndexes.add(index);
          });

          return renderedElements;
        })()}
      </div>
    </div>
  );
}
