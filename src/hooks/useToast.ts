import { useCallback, useEffect, useRef, useState } from "react";

export function useToast(durationMs: number = 2800) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const showToast = useCallback(
    (nextMessage: string) => {
      clearTimer();
      setMessage(nextMessage);
      timerRef.current = window.setTimeout(() => {
        setMessage(null);
        timerRef.current = null;
      }, durationMs);
    },
    [clearTimer, durationMs]
  );

  const dismissToast = useCallback(() => {
    clearTimer();
    setMessage(null);
  }, [clearTimer]);

  useEffect(() => clearTimer, [clearTimer]);

  return { message, showToast, dismissToast };
}
