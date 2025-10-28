import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ShoppingCart, Repeat, MoreVertical, Pencil, Trash2, Wallet } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import coinImage from "@assets/coin0_1759507264593.png";
import ticketImage from "@assets/Ticket Rouge_1759508287392.png";

interface RewardCardProps {
  id: string;
  emoji?: string;
  name: string;
  cost: number;
  pointType: "ticket" | "coin";
  color: string;
  imageUrl?: string;
  isInfinite?: boolean;
  maxQuantity?: number;
  currentQuantity?: number;
  progress?: number;
  isProgressionEnabled?: boolean;
  progressionCurrent?: number;
  progressionGoal?: number;
  progressionColor1?: string;
  progressionColor2?: string;
  onBuy?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onAddProgression?: () => void;
  hideIfOutOfStock?: boolean;
}

export function RewardCard({
  id,
  emoji,
  name,
  cost,
  pointType,
  color,
  imageUrl,
  isInfinite = false,
  maxQuantity,
  currentQuantity,
  progress = 0,
  isProgressionEnabled = false,
  progressionCurrent = 0,
  progressionGoal,
  progressionColor1 = "#3b82f6",
  progressionColor2 = "#8b5cf6",
  onBuy,
  onEdit,
  onDelete,
  onAddProgression,
  hideIfOutOfStock = false,
}: RewardCardProps) {
  const bgColor = `${color}1A`;
  const isOutOfStock = !isInfinite && currentQuantity !== undefined && currentQuantity <= 0;
  const isLimited = !isInfinite && maxQuantity !== undefined;
  const actualProgressionGoal = progressionGoal || cost;

  if (hideIfOutOfStock && isOutOfStock) {
    return null;
  }
  
  return (
    <Card 
      className={`p-4 hover-elevate relative overflow-hidden ${isOutOfStock ? 'opacity-50' : ''}`}
      style={{ backgroundColor: bgColor }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between">
          {imageUrl ? (
            <img src={imageUrl} alt={name} className="w-16 h-16 object-contain rounded-lg" />
          ) : (
            <div className="text-4xl">{emoji}</div>
          )}
          <div className="flex items-center gap-2">
            {isInfinite ? (
              <Badge variant="outline" className="gap-1">
                <Repeat className="w-3 h-3" />
                <span className="text-xs">Infini</span>
              </Badge>
            ) : isLimited && (
              <Badge variant={isOutOfStock ? "destructive" : "outline"} className="gap-1">
                <span className="text-xs">
                  {currentQuantity}/{maxQuantity}
                </span>
              </Badge>
            )}
            {(onEdit || onDelete) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-50 hover:opacity-100"
                    data-testid={`button-reward-menu-${id}`}
                  >
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {onEdit && (
                    <DropdownMenuItem onClick={onEdit} data-testid={`menu-edit-reward-${id}`}>
                      <Pencil className="w-3 h-3 mr-2" />
                      Modifier
                    </DropdownMenuItem>
                  )}
                  {onDelete && (
                    <DropdownMenuItem 
                      onClick={onDelete}
                      className="text-destructive"
                      data-testid={`menu-delete-reward-${id}`}
                    >
                      <Trash2 className="w-3 h-3 mr-2" />
                      Supprimer
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
        
        <div>
          <h3 className="font-semibold text-base mb-1" data-testid="text-reward-name">{name}</h3>
          <div className="flex items-center gap-1 font-mono text-sm">
            {pointType === "ticket" ? (
              <img src={ticketImage} alt="Ticket" className="w-4 h-4" />
            ) : (
              <img src={coinImage} alt="Coin" className="w-4 h-4" />
            )}
            <span data-testid="text-reward-cost">{cost}</span>
          </div>
        </div>

        {progress > 0 && (
          <div className="space-y-2">
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {progress}% saved
            </p>
          </div>
        )}

        {isProgressionEnabled && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progression</span>
              <span className="font-mono font-semibold">
                {progressionCurrent} / {actualProgressionGoal}
              </span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full transition-all"
                style={{
                  width: `${(progressionCurrent / actualProgressionGoal) * 100}%`,
                  background: `linear-gradient(90deg, ${progressionColor1}, ${progressionColor2})`
                }}
              />
            </div>
          </div>
        )}

        <div className="flex gap-2">
          {isProgressionEnabled && onAddProgression && progressionCurrent < actualProgressionGoal && (
            <Button 
              size="sm" 
              onClick={onAddProgression}
              variant="outline"
              className="gap-2"
              data-testid="button-add-progression"
            >
              <Wallet className="w-4 h-4" />
            </Button>
          )}
          <Button 
            size="sm" 
            onClick={onBuy}
            disabled={isOutOfStock || (isProgressionEnabled && progressionCurrent < actualProgressionGoal)}
            className="flex-1 gap-2"
            data-testid="button-buy-reward"
          >
            <ShoppingCart className="w-4 h-4" />
            {isOutOfStock ? "Rupture de stock" : 
             (isProgressionEnabled && progressionCurrent < actualProgressionGoal) ? "Débloquer" : "Buy Now"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
