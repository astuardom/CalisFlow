import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PwaStatusBars } from "../../components/ui/PwaInstallBar";
import { isRunningStandalone, updateDocumentThemeColor } from "../../services/pwa";

describe("PWA helpers and status UI", () => {
  it("updates document meta theme-color dynamically for workout mode", () => {
    updateDocumentThemeColor("#0F1115");
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    expect(meta?.content).toBe("#0F1115");

    updateDocumentThemeColor("#F4F3EE");
    expect(meta?.content).toBe("#F4F3EE");
  });

  it("detects non-standalone browser mode safely in jsdom", () => {
    expect(isRunningStandalone()).toBe(false);
  });

  it("renders install prompt, offline status, and update CTA cleanly", () => {
    const onInstall = vi.fn();
    const onDismiss = vi.fn();
    const onApplyUpdate = vi.fn();

    render(
      <PwaStatusBars
        isOffline={true}
        updateAvailable={true}
        canPromptInstall={true}
        installDismissed={false}
        showIosGuide={false}
        isWorkoutMode={false}
        onInstall={onInstall}
        onDismissInstall={onDismiss}
        onCloseIosGuide={vi.fn()}
        onApplyUpdate={onApplyUpdate}
      />
    );

    expect(screen.getByText(/sin conexión a internet/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /actualizar ahora/i }));
    expect(onApplyUpdate).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /instalar app/i }));
    expect(onInstall).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /ocultar aviso de instalación/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
