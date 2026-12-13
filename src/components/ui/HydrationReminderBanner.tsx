import { Check, Clock, Droplets, X } from "lucide-react";
import type { HydrationSlot } from "../../domain/types";

interface HydrationReminderBannerProps {
  slot: HydrationSlot | null;
  remainingMl: number;
  visible: boolean;
  onMarkTaken: (slot: HydrationSlot) => void;
  onSnooze: () => void;
  onDismiss: () => void;
}

export function HydrationReminderBanner({
  slot,
  remainingMl,
  visible,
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
        className="rounded-2xl bg-sky-950 text-white border border-sky-800 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-md animate-view-enter"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300 flex items-center justify-center shrink-0">
            <Droplets className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm text-white">
              Tienes que tomar{" "}
              <span className="font-telemetry text-sky-300">{slot.amountMl} cc</span> de agua ahora
            </div>
            <div className="text-xs text-sky-100/80 mt-0.5">
              Toma programada de las <span className="font-telemetry">{slot.timeLabel}</span> · Te
              faltan <span className="font-telemetry">{(remainingMl / 1000).toFixed(1)} L</span> hoy
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onMarkTaken(slot)}
            className="min-h-[40px] px-3.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-sky-950 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Ya tomé {slot.amountMl} cc</span>
          </button>
          <button
            type="button"
            onClick={onSnooze}
            className="min-h-[40px] px-3 rounded-xl bg-sky-900 hover:bg-sky-800 border border-sky-700 text-sky-100 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+15 min</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Cerrar recordatorio de agua"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-sky-900/70 hover:bg-sky-800 text-sky-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
