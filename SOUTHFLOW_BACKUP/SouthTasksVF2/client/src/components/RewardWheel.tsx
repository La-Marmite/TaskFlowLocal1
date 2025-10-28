import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { useSound } from "@/hooks/use-sound";
import { getWheelItems, createWheelSpin, getWheelSpins, storeWheelSpin, consumeWheelSpin, getWheelMetrics, getWalletBalance, getSetting, getWheelProbabilities } from "@/lib/api";
import { usePointLogos } from "@/hooks/use-point-logos";
import type { WheelItem } from "@shared/schema";

type Period = "day" | "week" | "month" | "all";

export function RewardWheel() {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const [wonItem, setWonItem] = useState<WheelItem | null>(null);
  const [currentSpinId, setCurrentSpinId] = useState<string | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<Period>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('tuttiFruityPeriod');
      if (saved) return saved as Period;
    }
    return 'all';
  });
  const [multiplier, setMultiplier] = useState<number>(1);
  const [spinMultiplier, setSpinMultiplier] = useState<number>(1);
  const [storedRewardToConsume, setStoredRewardToConsume] = useState<any | null>(null);
  const [activeSegments, setActiveSegments] = useState<any[]>([]);
  const [showProbabilities, setShowProbabilities] = useState(false);
  const [probabilities, setProbabilities] = useState<any>(null);
  const [showPeriodPopover, setShowPeriodPopover] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { playSound } = useSound();
  const { ticketLogo } = usePointLogos();

  const { data: casinoFontData } = useQuery({
    queryKey: ["setting", "casino_font"],
    queryFn: () => getSetting("casino_font"),
  });

  const { data: casinoFontUrlData } = useQuery({
    queryKey: ["setting", "casino_font_url"],
    queryFn: () => getSetting("casino_font_url"),
  });

  const { data: wheelItems = [] } = useQuery({
    queryKey: ['/api/wheel-items'],
    queryFn: getWheelItems,
  });

  const { data: storedSpins = [] } = useQuery({
    queryKey: ['/api/wheel/spins', 'stored'],
    queryFn: () => getWheelSpins('stored'),
  });

  const { data: metrics } = useQuery({
    queryKey: ["/api/wheel/metrics", selectedPeriod],
    queryFn: () => getWheelMetrics(selectedPeriod === "all" ? undefined : selectedPeriod),
  });

  const { data: walletBalance } = useQuery({
    queryKey: ['/api/wallet/balance'],
    queryFn: getWalletBalance,
  });


  const periods: { value: Period; label: string }[] = [
    { value: "day", label: "J" },
    { value: "week", label: "S" },
    { value: "month", label: "M" },
    { value: "all", label: "∞" },
  ];


  const getIconSize = (segmentCount: number) => {
    if (segmentCount <= 6) return { imageSize: 36, fontSize: 28, iconRadius: 65 };
    if (segmentCount <= 8) return { imageSize: 30, fontSize: 24, iconRadius: 65 };
    if (segmentCount <= 12) return { imageSize: 26, fontSize: 20, iconRadius: 65 };
    if (segmentCount <= 16) return { imageSize: 22, fontSize: 16, iconRadius: 63 };
    return { imageSize: 18, fontSize: 14, iconRadius: 62 };
  };

  const segments = useMemo(() => 
    wheelItems.length > 0 
      ? wheelItems
          .filter(item => item.isActive)
          .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
          .map(item => ({
            emoji: item.emoji,
            imageUrl: item.imageUrl,
            label: item.name,
            color: item.color,
            effect: item.effect || undefined,
            wheelItemId: item.id,
          }))
      : [],
    [wheelItems]
  );

  // Update active segments only when not spinning
  useEffect(() => {
    if (!spinning) {
      setActiveSegments(segments);
    }
  }, [segments, spinning]);

  // Persist selected period
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('tuttiFruityPeriod', selectedPeriod);
    }
  }, [selectedPeriod]);

  // Auto-reset multiplier to 1 when tickets are insufficient
  useEffect(() => {
    const currentJetons = walletBalance?.ticketBalance || 0;
    setMultiplier(prevMultiplier => {
      if (prevMultiplier > 1 && currentJetons < prevMultiplier) {
        return 1;
      }
      return prevMultiplier;
    });
  }, [walletBalance?.ticketBalance]);

  const storeMutation = useMutation({
    mutationFn: (spinId: string) => storeWheelSpin(spinId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wheel/spins'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wheel/metrics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wallet/balance'] });
      playSound('reward_stored');
      toast({ title: "Récompense stockée!" });
      setShowDialog(false);
      setResult(null);
      setWonItem(null);
      setCurrentSpinId(null);
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de stocker la récompense",
        variant: "destructive",
      });
    },
  });

  const consumeMutation = useMutation({
    mutationFn: (spinId: string) => consumeWheelSpin(spinId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wheel/spins'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wheel/metrics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wheel/active'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wallet/balance'] });
      queryClient.invalidateQueries({ queryKey: ['/api/xp/stats'] });
      playSound('reward_consume');
      toast({ title: "Récompense consommée!" });
      setShowDialog(false);
      setResult(null);
      setWonItem(null);
      setCurrentSpinId(null);
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de consommer la récompense",
        variant: "destructive",
      });
    },
  });

  const consumeStoredMutation = useMutation({
    mutationFn: consumeWheelSpin,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wheel/spins'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wheel/metrics'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wheel/active'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wallet/balance'] });
      queryClient.invalidateQueries({ queryKey: ['/api/xp/stats'] });
      playSound('reward_consume');
      toast({ title: "Récompense consommée!" });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de consommer la récompense",
        variant: "destructive",
      });
    },
  });

  const handleSpin = async () => {
    if (spinning) return;
    
    const currentJetons = walletBalance?.ticketBalance || 0;
    if (currentJetons < multiplier) {
      toast({
        title: "Pas assez de Jetons",
        description: `Il vous manque ${multiplier - currentJetons} Jeton${multiplier - currentJetons > 1 ? 's' : ''} pour tourner la roue.`,
        variant: "destructive",
      });
      return;
    }
    
    setSpinning(true);
    setResult(null);
    setWonItem(null);
    setSpinMultiplier(multiplier);
    playSound('wheel_spin');

    try {
      // Fetch fresh wheel items data directly and update cache BEFORE spinning
      const freshWheelItems = await getWheelItems();
      queryClient.setQueryData(['/api/wheel-items'], freshWheelItems);
      
      // Build fresh segments array with the same logic as useMemo
      const freshSegments = freshWheelItems.length > 0 
        ? freshWheelItems
            .filter(item => item.isActive)
            .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
            .map(item => ({
              emoji: item.emoji,
              imageUrl: item.imageUrl,
              label: item.name,
              color: item.color,
              effect: item.effect || undefined,
              wheelItemId: item.id,
            }))
        : [];
      
      // Lock segments for this spin to ensure SVG matches rotation calculation
      setActiveSegments(freshSegments);

      // Call the backend to perform the spin
      const response = await fetch("/api/wheel/spins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          multiplier: multiplier,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to spin");
      }

      const spinData = await response.json();
      const { id: spinId, selectedIndex, totalItems, wheelItemId } = spinData;

      // Store the spin ID for later use in store/consume
      setCurrentSpinId(spinId);

      // Invalidate queries to update balance and wheel items
      queryClient.invalidateQueries({ queryKey: ['/api/wallet/balance'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wheel-items'] });

      // Verify that our segments match the backend's totalItems
      if (freshSegments.length !== totalItems) {
        console.error(`Segments mismatch! Frontend: ${freshSegments.length}, Backend: ${totalItems}`);
        setSpinning(false);
        toast({
          title: "Erreur de synchronisation",
          description: "La liste des récompenses n'est pas synchronisée. Veuillez rafraîchir la page.",
          variant: "destructive",
        });
        return;
      }

      // Find the selected item from fresh wheel items
      const selectedItem = freshWheelItems.find(item => item.id === wheelItemId);
      if (!selectedItem) {
        setSpinning(false);
        toast({
          title: "Erreur",
          description: "Récompense introuvable",
          variant: "destructive",
        });
        return;
      }

      // 🔍 DEBUG: Log frontend segments
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.log("🎡 WHEEL SPIN DEBUG - Frontend");
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.log("📊 Fresh segments (active only, sorted):");
      freshSegments.forEach((seg, idx) => {
        console.log(`  [${idx}] ${seg.label} (ID: ${seg.wheelItemId?.slice(0, 8)}...)`);
      });
      
      console.log(`\n🎯 Backend Response:`);
      console.log(`   Selected item: ${selectedItem.name}`);
      console.log(`   Selected index: ${selectedIndex}`);
      console.log(`   Total items: ${totalItems}`);
      console.log(`   Wheel item ID: ${wheelItemId.slice(0, 8)}...`);

      // Calculate rotation - ALWAYS rotate counterclockwise (increasing rotation)
      const segmentAngle = 360 / totalItems;
      const targetAngle = selectedIndex * segmentAngle + segmentAngle / 2;
      const pointerOffset = 270; // Pointer is at top (270° in SVG coordinates)
      
      // We want: (targetAngle + totalRotation) % 360 = pointerOffset
      // So: totalRotation = pointerOffset - targetAngle + k*360
      // where k is chosen to ensure at least 5 full spins from current rotation
      
      const minSpins = 5;
      const extraSpins = Math.random() * 2; // Add 0-2 extra spins for variety
      const requiredRotation = rotation + (minSpins + extraSpins) * 360;
      
      // Calculate minimum k to reach requiredRotation
      // pointerOffset - targetAngle + k*360 >= requiredRotation
      // k >= (requiredRotation - pointerOffset + targetAngle) / 360
      const minK = Math.ceil((requiredRotation - pointerOffset + targetAngle) / 360);
      
      const totalRotation = pointerOffset - targetAngle + minK * 360;
      
      console.log(`\n🔄 Rotation Calculation:`);
      console.log(`   Segment angle: ${segmentAngle.toFixed(2)}° (360° / ${totalItems})`);
      console.log(`   Target angle (segment center): ${targetAngle.toFixed(2)}°`);
      console.log(`   Pointer offset: ${pointerOffset}°`);
      console.log(`   Current rotation: ${rotation.toFixed(2)}°`);
      console.log(`   Required rotation (min ${minSpins} spins): ${requiredRotation.toFixed(2)}°`);
      console.log(`   Calculated k value: ${minK}`);
      console.log(`   Total rotation: ${totalRotation.toFixed(2)}°`);
      console.log(`   Rotation delta: ${(totalRotation - rotation).toFixed(2)}° (${((totalRotation - rotation) / 360).toFixed(2)} spins)`);
      console.log(`   Final segment position: ${((targetAngle + totalRotation) % 360).toFixed(2)}° (target: ${pointerOffset}°)`);
      
      console.log(`\n🎯 Expected Visual Result:`);
      console.log(`   After rotation, pointer (270°) should point to:`);
      console.log(`   Segment ${selectedIndex}: ${selectedItem.name}`);
      console.log(`   Segment range: ${(selectedIndex * segmentAngle).toFixed(2)}° - ${((selectedIndex + 1) * segmentAngle).toFixed(2)}°`);
      console.log(`   Segment center: ${targetAngle.toFixed(2)}°`);
      console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
      
      setRotation(totalRotation);
      
      setTimeout(() => {
        setResult((selectedItem.emoji || "🎁") + " " + selectedItem.name);
        setSpinning(false);
        setWonItem(selectedItem);
        setShowDialog(true);
      }, 4000);
    } catch (error: any) {
      setSpinning(false);
      toast({
        title: "Erreur",
        description: error.message || "Impossible de faire tourner la roue",
        variant: "destructive",
      });
      return;
    }
  };

  const handleStore = () => {
    if (!currentSpinId) return;
    storeMutation.mutate(currentSpinId);
  };

  const handleConsume = () => {
    if (!currentSpinId) return;
    consumeMutation.mutate(currentSpinId);
  };

  return (
    <>
      {casinoFontUrlData?.value && (
        <style>{`
          @font-face {
            font-family: 'CasinoCustomFont';
            src: url('${casinoFontUrlData.value}');
          }
        `}</style>
      )}

      <Card className="p-6 bg-gradient-to-br from-orange-50 to-yellow-50 dark:from-orange-950/20 dark:to-yellow-950/20">
        <div className="relative mb-6">
          {/* Titre en haut à gauche */}
          <h3 
            className="text-4xl font-bold bg-gradient-to-r from-orange-600 to-yellow-600 bg-clip-text text-transparent absolute top-0 left-0"
            style={{ fontFamily: casinoFontData?.value || 'inherit' }}
          >
            Tutti Fruity
          </h3>
          
          {/* Compteur de spins cliquable en haut à droite */}
          <div className="absolute top-0 right-0">
            <Popover open={showPeriodPopover} onOpenChange={setShowPeriodPopover}>
              <PopoverTrigger asChild>
                <button 
                  className="text-5xl font-bold bg-gradient-to-r from-orange-600 to-yellow-600 bg-clip-text text-transparent hover:opacity-80 transition-opacity cursor-pointer"
                  style={{ fontFamily: casinoFontData?.value || 'inherit' }}
                >
                  {metrics?.count ?? 0}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-40 p-2" align="end">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground mb-2 px-2">Période des spins</p>
                  {periods.map((period) => (
                    <button
                      key={period.value}
                      onClick={() => {
                        setSelectedPeriod(period.value);
                        setShowPeriodPopover(false);
                      }}
                      className={`
                        w-full px-3 py-2 text-left text-sm rounded transition-all flex items-center justify-between
                        ${selectedPeriod === period.value
                          ? "bg-orange-600 dark:bg-orange-500 text-white font-bold"
                          : "hover:bg-orange-100 dark:hover:bg-orange-900/30"
                        }
                      `}
                    >
                      <span>{period.value === "day" ? "Jour" : period.value === "week" ? "Semaine" : period.value === "month" ? "Mois" : "Illimité"}</span>
                      <span className="font-bold">{period.label}</span>
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        
        {/* Espacement pour éviter le chevauchement */}
        <div className="h-16"></div>
      <div className="flex flex-col items-center gap-4 sm:gap-6">
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 md:w-80 md:h-80">
          {/* Glow effect */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-yellow-300 via-orange-400 to-yellow-500 opacity-30 blur-2xl animate-pulse"></div>
          
          {/* Pointer at top */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-4 z-20">
            <div className="relative flex flex-col items-center">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 border-2 border-yellow-300 shadow-lg" />
              <div className="w-0 h-0 border-l-[16px] border-r-[16px] border-t-[24px] border-l-transparent border-r-transparent border-t-yellow-500 drop-shadow-xl" />
            </div>
          </div>

          {/* Wheel container */}
          <div className="relative w-full h-full">
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full drop-shadow-2xl"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? "transform 4s cubic-bezier(0.17, 0.67, 0.05, 0.95)" : "none",
              }}
            >
              {/* Outer golden ring with lights */}
              <circle cx="100" cy="100" r="98" fill="none" stroke="url(#goldGradient)" strokeWidth="4" />
              
              {/* Decorative lights around the wheel */}
              {[...Array(24)].map((_, i) => {
                const angle = (360 / 24) * i;
                const x = 100 + 92 * Math.cos((angle * Math.PI) / 180);
                const y = 100 + 92 * Math.sin((angle * Math.PI) / 180);
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="3"
                    fill={i % 2 === 0 ? "#FFF8DC" : "#FFD700"}
                    className="animate-pulse"
                    style={{ animationDelay: `${i * 0.1}s` }}
                  />
                );
              })}
              
              {/* Gradient definitions */}
              <defs>
                <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFD700" />
                  <stop offset="50%" stopColor="#FFA500" />
                  <stop offset="100%" stopColor="#FFD700" />
                </linearGradient>
                <radialGradient id="centerGradient">
                  <stop offset="0%" stopColor="#FFD700" />
                  <stop offset="100%" stopColor="#FF8C00" />
                </radialGradient>
                <linearGradient id="redGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#DC143C" />
                  <stop offset="100%" stopColor="#8B0000" />
                </linearGradient>
                
                {/* Blur filter for segments */}
                <filter id="segmentBlur" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur in="SourceGraphic" stdDeviation="4" />
                </filter>
              </defs>
              
              {/* Segments */}
              {(activeSegments.length > 0 ? activeSegments : segments).length > 0 ? (
                (activeSegments.length > 0 ? activeSegments : segments).map((segment, i) => {
                  const displaySegments = activeSegments.length > 0 ? activeSegments : segments;
                  const iconSizes = getIconSize(displaySegments.length);
                  const angle = (360 / displaySegments.length) * i;
                  const nextAngle = (360 / displaySegments.length) * (i + 1);
                  const x1 = 100 + 85 * Math.cos((angle * Math.PI) / 180);
                  const y1 = 100 + 85 * Math.sin((angle * Math.PI) / 180);
                  const x2 = 100 + 85 * Math.cos((nextAngle * Math.PI) / 180);
                  const y2 = 100 + 85 * Math.sin((nextAngle * Math.PI) / 180);

                  const midAngle = (angle + nextAngle) / 2;
                  const iconX = 100 + iconSizes.iconRadius * Math.cos((midAngle * Math.PI) / 180);
                  const iconY = 100 + iconSizes.iconRadius * Math.sin((midAngle * Math.PI) / 180);

                  return (
                    <g key={i}>
                      {/* Blurred background layer */}
                      <path
                        d={`M 100 100 L ${x1} ${y1} A 85 85 0 0 1 ${x2} ${y2} Z`}
                        fill={segment.color}
                        filter="url(#segmentBlur)"
                        opacity="0.5"
                      />
                      
                      {/* Sharp border layer */}
                      <path
                        d={`M 100 100 L ${x1} ${y1} A 85 85 0 0 1 ${x2} ${y2} Z`}
                        fill="none"
                        stroke="#000000"
                        strokeWidth="2"
                        className="transition-opacity"
                      />
                      
                      {segment.imageUrl ? (
                        <image
                          href={segment.imageUrl}
                          x={iconX - iconSizes.imageSize / 2}
                          y={iconY - iconSizes.imageSize / 2}
                          width={iconSizes.imageSize}
                          height={iconSizes.imageSize}
                          className="pointer-events-none"
                        />
                      ) : (
                        <text
                          x={iconX}
                          y={iconY}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontSize={iconSizes.fontSize}
                          className="pointer-events-none select-none"
                          style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.3))" }}
                        >
                          {segment.emoji || "🎁"}
                        </text>
                      )}
                    </g>
                  );
                })
              ) : (
                <>
                  <circle cx="100" cy="100" r="85" fill="#f3f4f6" stroke="#d1d5db" strokeWidth="2" className="dark:fill-gray-800 dark:stroke-gray-700" />
                  <text
                    x="100"
                    y="90"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#6b7280"
                    className="font-medium dark:fill-gray-400"
                  >
                    Aucun item
                  </text>
                  <text
                    x="100"
                    y="105"
                    textAnchor="middle"
                    fontSize="8"
                    fill="#9ca3af"
                    className="dark:fill-gray-500"
                  >
                    Ajoutez des items
                  </text>
                  <text
                    x="100"
                    y="118"
                    textAnchor="middle"
                    fontSize="8"
                    fill="#9ca3af"
                    className="dark:fill-gray-500"
                  >
                    dans Settings → Casino
                  </text>
                </>
              )}
              
              {/* Center circle with golden gradient */}
              <circle cx="100" cy="100" r="25" fill="url(#centerGradient)" stroke="#FFD700" strokeWidth="3" />
              <circle cx="100" cy="100" r="20" fill="url(#redGradient)" stroke="#FFD700" strokeWidth="2" />
              
              {/* Center dots pattern */}
              {[...Array(6)].map((_, i) => {
                const angle = (360 / 6) * i;
                const x = 100 + 10 * Math.cos((angle * Math.PI) / 180);
                const y = 100 + 10 * Math.sin((angle * Math.PI) / 180);
                return (
                  <circle key={i} cx={x} cy={y} r="2" fill="#FFD700" />
                );
              })}
              <circle cx="100" cy="100" r="4" fill="#FFD700" />
            </svg>
          </div>
        </div>

        <div className="flex flex-col items-center gap-4 w-full max-w-md">
          <div className="flex items-center justify-between w-full px-4">
            <button
              onClick={async () => {
                try {
                  const data = await getWheelProbabilities(multiplier);
                  setProbabilities(data);
                  setShowProbabilities(true);
                } catch (error) {
                  toast({
                    title: "Erreur",
                    description: "Impossible de charger les probabilités",
                    variant: "destructive",
                  });
                }
              }}
              disabled={spinning || segments.length === 0}
              className={`
                flex items-center gap-3 bg-gradient-to-br from-orange-100 to-yellow-100 dark:from-orange-950/40 dark:to-yellow-950/40 
                border-2 border-orange-300 dark:border-orange-700 rounded-lg px-4 py-2 shadow-lg transition-all
                ${spinning || segments.length === 0 ? "opacity-50 cursor-not-allowed" : "hover:scale-105 cursor-pointer"}
              `}
              title="Cliquez pour voir les probabilités"
            >
              {ticketLogo.imageUrl ? (
                <img src={ticketLogo.imageUrl} alt="Jeton" className="w-7 h-7 object-contain" />
              ) : (
                <span className="text-2xl">{ticketLogo.emoji}</span>
              )}
              <span className="text-2xl font-bold font-mono text-orange-600 dark:text-orange-400">
                {walletBalance?.ticketBalance || 0}
              </span>
            </button>
            <button
              onClick={() => {
                const nextMultiplier = multiplier >= 20 ? 1 : multiplier + 1;
                setMultiplier(nextMultiplier);
              }}
              disabled={spinning}
              className={`
                px-6 py-3 rounded-lg font-bold transition-all
                bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-lg hover:scale-105
                ${spinning ? "opacity-50 cursor-not-allowed" : ""}
              `}
            >
              X{multiplier}
            </button>
          </div>

          <Button
            onClick={handleSpin}
            disabled={spinning || segments.length === 0 || (walletBalance && walletBalance.ticketBalance < multiplier)}
            size="lg"
            className={`gap-2 px-12 py-6 text-xl font-bold shadow-2xl border-2 text-white uppercase tracking-wider w-full ${
              segments.length === 0
                ? "bg-gradient-to-r from-gray-400 to-gray-500 border-gray-300 cursor-not-allowed"
                : (walletBalance && walletBalance.ticketBalance < multiplier)
                ? "bg-gradient-to-r from-red-600 to-red-700 border-red-300 cursor-not-allowed"
                : "bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 border-yellow-300"
            }`}
            data-testid="button-spin-wheel"
          >
            {segments.length === 0 ? "⚙️ AJOUTEZ DES ITEMS" : spinning ? "SPINNING..." : (walletBalance && walletBalance.ticketBalance < multiplier) ? "❌ JETONS INSUFFISANTS" : "SPIN"}
          </Button>
        </div>

        {wonItem && result && !showDialog && (
          <div className="w-full max-w-md">
            <h4 className="text-sm font-semibold mb-3 text-center text-muted-foreground">
              ✨ Dernière récompense
            </h4>
            <div
              onClick={() => {
                setShowDialog(true);
              }}
              className="bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-950/20 dark:to-orange-950/20 border-4 border-yellow-300 dark:border-yellow-700 rounded-lg p-6 hover:shadow-xl hover:scale-105 transition-all cursor-pointer"
              data-testid="text-wheel-result"
            >
              <div className="flex flex-col items-center gap-3">
                {wonItem.imageUrl ? (
                  <img 
                    src={wonItem.imageUrl} 
                    alt={wonItem.name} 
                    className="w-16 h-16 object-contain"
                  />
                ) : (
                  <span className="text-5xl">{wonItem.emoji || "🎁"}</span>
                )}
                <p className="text-2xl font-bold text-center">{wonItem.name}</p>
                {wonItem.effect && (
                  <p className="text-sm text-muted-foreground text-center italic">
                    {wonItem.effect}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">Cliquez pour gérer</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              {wonItem && (
                <div className="flex flex-col items-center gap-3">
                  <div className="flex items-center justify-center gap-3">
                    {wonItem.imageUrl ? (
                      <img src={wonItem.imageUrl} alt={wonItem.name} className="w-12 h-12 object-contain" />
                    ) : (
                      <span className="text-4xl">{wonItem.emoji || "🎁"}</span>
                    )}
                    <span>{wonItem.name}</span>
                  </div>
                </div>
              )}
            </DialogTitle>
          </DialogHeader>
          
          {wonItem?.effect && (
            <p className="text-center text-muted-foreground italic px-4">
              {wonItem.effect}
            </p>
          )}

          {spinMultiplier > 1 && (
            <div className="text-center text-xs font-semibold text-orange-600 dark:text-orange-400 px-4 py-2">
              Spin avec multiplicateur x{spinMultiplier}
            </div>
          )}

          <DialogFooter className="flex flex-col sm:flex-row gap-3 sm:gap-2">
            <Button
              onClick={handleStore}
              disabled={storeMutation.isPending || consumeMutation.isPending}
              variant="outline"
              className="flex-1 gap-2"
              data-testid="button-store-spin"
            >
              📦 Stocker
            </Button>
            <Button
              onClick={handleConsume}
              disabled={storeMutation.isPending || consumeMutation.isPending}
              className="flex-1 gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
              data-testid="button-consume-spin"
            >
              ✨ Consommer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!storedRewardToConsume} onOpenChange={(open) => !open && setStoredRewardToConsume(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              {storedRewardToConsume && (
                <div className="flex flex-col items-center gap-3">
                  <div className="flex items-center justify-center gap-3">
                    {storedRewardToConsume.outcomeImageUrl ? (
                      <img src={storedRewardToConsume.outcomeImageUrl} alt={storedRewardToConsume.outcomeLabel} className="w-12 h-12 object-contain" />
                    ) : (
                      <span className="text-4xl">{storedRewardToConsume.outcomeEmoji || "🎁"}</span>
                    )}
                    <span>{storedRewardToConsume.outcomeLabel}</span>
                  </div>
                </div>
              )}
            </DialogTitle>
          </DialogHeader>
          
          {storedRewardToConsume?.wheelItem?.effect && (
            <p className="text-center text-muted-foreground italic px-4">
              {storedRewardToConsume.wheelItem.effect}
            </p>
          )}

          <div className="text-center text-sm text-muted-foreground px-4 py-2">
            Voulez-vous consommer cette récompense stockée?
            {storedRewardToConsume && storedRewardToConsume.multiplier > 1 && (
              <div className="mt-2 text-xs font-semibold text-orange-600 dark:text-orange-400">
                Spin avec multiplicateur x{storedRewardToConsume.multiplier}
              </div>
            )}
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-3 sm:gap-2">
            <Button
              onClick={() => setStoredRewardToConsume(null)}
              disabled={consumeStoredMutation.isPending}
              variant="outline"
              className="flex-1"
            >
              Annuler
            </Button>
            <Button
              onClick={() => {
                if (storedRewardToConsume) {
                  consumeStoredMutation.mutate(storedRewardToConsume.id);
                  setStoredRewardToConsume(null);
                }
              }}
              disabled={consumeStoredMutation.isPending}
              className="flex-1 gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            >
              ✨ Consommer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Probabilities Dialog */}
      <Dialog open={showProbabilities} onOpenChange={setShowProbabilities}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              Probabilités avec Multiplicateur X{multiplier}
            </DialogTitle>
          </DialogHeader>

          {probabilities && (
            <div className="space-y-4">
              <div className="text-center text-sm text-muted-foreground">
                <p>Formule exponentielle : p^(1/{probabilities.boostFactor.toFixed(2)})</p>
                <p className="text-xs mt-1">Plus une récompense est rare, plus elle est boostée</p>
              </div>

              <div className="grid gap-3">
                {probabilities.items
                  .sort((a: any, b: any) => b.finalPercentage - a.finalPercentage)
                  .map((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-lg border-2"
                      style={{ 
                        borderColor: item.color,
                        backgroundColor: `${item.color}15`
                      }}
                    >
                      <div className="flex-shrink-0">
                        {item.imageUrl ? (
                          <img 
                            src={item.imageUrl} 
                            alt={item.name} 
                            className="w-10 h-10 object-contain"
                          />
                        ) : (
                          <span className="text-3xl">{item.emoji || "🎁"}</span>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate">{item.name}</div>
                        <div className="text-xs text-muted-foreground">
                          Base: {item.basePercentage.toFixed(1)}% → Ajusté: {item.adjustedPercentage.toFixed(2)}%
                        </div>
                      </div>

                      <div className="flex-shrink-0 text-right">
                        <div className="text-2xl font-bold" style={{ color: item.color }}>
                          {item.finalPercentage.toFixed(2)}%
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          normalisé
                        </div>
                      </div>
                    </div>
                  ))}
              </div>

              <div className="text-center text-xs text-muted-foreground pt-2 border-t">
                Les récompenses rares gagnent plus de chances, les communes en perdent
              </div>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setShowProbabilities(false)} className="w-full">
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>

    {storedSpins.length > 0 && (
      <Card className="p-6 bg-gradient-to-br from-orange-50 to-yellow-50 dark:from-orange-950/20 dark:to-yellow-950/20 mt-6">
        <h3 
          className="text-2xl font-bold mb-4 bg-gradient-to-r from-orange-600 to-yellow-600 bg-clip-text text-transparent"
          style={{ fontFamily: casinoFontData?.value || 'inherit' }}
        >
          Récompenses Stockées
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {storedSpins.map((spin) => {
            const wheelItemForSpin = wheelItems.find(item => item.id === spin.wheelItemId);
            const rewardColor = wheelItemForSpin?.color || '#FFA500';
            return (
              <div
                key={spin.id}
                onClick={() => {
                  setStoredRewardToConsume({ ...spin, wheelItem: wheelItemForSpin });
                }}
                className="relative border-2 rounded-lg p-3 hover:shadow-lg hover:scale-105 transition-all cursor-pointer overflow-hidden"
                style={{ 
                  borderColor: rewardColor
                }}
              >
                {/* Blur effect background */}
                <div 
                  className="absolute inset-0 blur-xl opacity-60"
                  style={{ backgroundColor: rewardColor }}
                />
                
                {/* Content */}
                <div className="relative z-10">
                  {(spin.multiplier && spin.multiplier > 1) && (
                    <div className="absolute top-1 right-1 bg-orange-600 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                      x{spin.multiplier}
                    </div>
                  )}
                  <div className="flex flex-col items-center gap-2">
                    {spin.outcomeImageUrl ? (
                      <img 
                        src={spin.outcomeImageUrl} 
                        alt={spin.outcomeLabel} 
                        className="w-12 h-12 object-contain"
                      />
                    ) : (
                      <span className="text-3xl">{spin.outcomeEmoji || "🎁"}</span>
                    )}
                    <span className="text-xs font-medium text-center line-clamp-2 drop-shadow-sm">
                      {spin.outcomeLabel}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    )}
    </>
  );
}
