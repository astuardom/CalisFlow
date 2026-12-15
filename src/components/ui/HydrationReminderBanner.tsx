import { BellRing, Check, Clock, Droplets, X } from "lucide-react";
import type { HydrationSlot } from "../../domain/types";

interface HydrationReminderBannerProps {
  slot: HydrationSlot | null;
  remainingMl: number;
  visible: boolean;
  canRequestSystemPush?: boolean;
  onEnableSystemPush?: () => void;
  onMarkTaken: (slot: HydrationSlot) => void;
  onSnooze: () => void;
  onDismiss: () => void;
}

export function HydrationReminderBanner({
  slot,
  remainingMl,
  visible,
  canRequestSystemPush = false,
  onEnableSystemPush,
  onMarkTaken,
  onSnooze,
  onDismiss,
}: HydrationReminderBannerProps) {
  if (!visible || !slot) return null;

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3">
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl bg-obsidian text-canvas border border-obsidian-border px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-md animate-view-enter"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-water-bright/15 border border-water-bright/35 text-water-bright flex items-center justify-center shrink-0">
            <Droplets className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm text-canvas">
              Tienes que tomar{" "}
              <span className="font-telemetry text-water-bright">{slot.amountMl} cc</span> de agua ahora
            </div>
            <div className="text-xs text-canvas/80 mt-0.5">
              Toma programada de las <span className="font-telemetry">{slot.timeLabel}</span> · Te
              faltan <span className="font-telemetry">{(remainingMl / 1000).toFixed(1)} L</span> hoy
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onMarkTaken(slot)}
            className="min-h-[40px] px-3.5 rounded-xl bg-water-bright hover:opacity-90 text-obsidian font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-opacity"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Ya tomé {slot.amountMl} cc</span>
          </button>
          {canRequestSystemPush && onEnableSystemPush && (
            <button
              type="button"
              onClick={onEnableSystemPush}
              className="min-h-[40px] px-3 rounded-xl bg-volt/15 hover:bg-volt/25 border border-volt/40 text-volt font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Activar push</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSnooze}
            className="min-h-[40px] px-3 rounded-xl bg-obsidian-card hover:bg-obsidian-border border border-obsidian-border text-canvas font-semibold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+15 min</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar recordatorio de agua"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-obsidian-card hover:bg-obsidian-border text-canvas/80 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
