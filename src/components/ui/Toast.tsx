interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] bg-ink text-canvas text-sm font-medium px-4 py-3 rounded-2xl shadow-xl border border-obsidian-border transition-opacity duration-200 pointer-events-none ${
        message ? "opacity-100" : "opacity-0"
      }`}
    >
      {message ?? ""}
    </div>
  );
}
