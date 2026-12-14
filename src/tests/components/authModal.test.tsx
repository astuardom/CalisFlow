import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthModal } from "../../components/ui/AuthModal";
import type { UseCloudSyncResult } from "../../hooks/useCloudSync";

function createMockCloud(overrides: Partial<UseCloudSyncResult> = {}): UseCloudSyncResult {
  return {
    isConfigured: true,
    user: null,
    status: "idle",
    lastSyncedAt: null,
    errorMessage: null,
    signInWithMagicLink: vi.fn().mockResolvedValue({ ok: true, message: "Enlace enviado" }),
    signInWithPassword: vi.fn().mockResolvedValue({ ok: true, message: "Sesión iniciada" }),
    signUpWithPassword: vi.fn().mockResolvedValue({
      ok: true,
      message: "¡Cuenta creada! Revisa tu bandeja de entrada para confirmar tu correo.",
    }),
    signOut: vi.fn().mockResolvedValue(undefined),
    syncNow: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

describe("AuthModal stability during parent re-renders", () => {
  it("preserves active tab, typed inputs, and feedback when parent re-renders", async () => {
    const cloud = createMockCloud();
    const onSaveDisplayName = vi.fn();
    const onNotify = vi.fn();

    const { rerender } = render(
      <AuthModal
        isOpen={true}
        initialTab="login"
        currentDisplayName=""
        cloud={cloud}
        onSaveDisplayName={onSaveDisplayName}
        onClose={() => undefined}
        onNotify={onNotify}
      />
    );

    // Switch from login to signup tab
    fireEvent.click(screen.getByRole("tab", { name: /crear cuenta/i }));
    const nameInput = screen.getByLabelText(/tu nombre/i) as HTMLInputElement;
    const emailInput = screen.getByLabelText(/correo electrónico/i) as HTMLInputElement;
    const passwordInput = screen.getByLabelText(/contraseña/i) as HTMLInputElement;

    fireEvent.change(nameInput, { target: { value: "Alex" } });
    fireEvent.change(emailInput, { target: { value: "alex@example.com" } });
    fireEvent.change(passwordInput, { target: { value: "ClaveSegura123" } });

    // Simulate parent re-render (e.g. 30s hydration tick with new inline onClose reference)
    rerender(
      <AuthModal
        isOpen={true}
        initialTab="login"
        currentDisplayName=""
        cloud={cloud}
        onSaveDisplayName={onSaveDisplayName}
        onClose={() => undefined}
        onNotify={onNotify}
      />
    );

    expect(screen.getByRole("tab", { name: /crear cuenta/i })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect((screen.getByLabelText(/tu nombre/i) as HTMLInputElement).value).toBe("Alex");
    expect((screen.getByLabelText(/correo electrónico/i) as HTMLInputElement).value).toBe(
      "alex@example.com"
    );

    // Submit signup and simulate parent updating currentDisplayName right after
    fireEvent.click(screen.getByRole("button", { name: /crear cuenta gratis y guardar/i }));

    await waitFor(() => {
      expect(cloud.signUpWithPassword).toHaveBeenCalledWith(
        "alex@example.com",
        "ClaveSegura123",
        "Alex"
      );
    });

    rerender(
      <AuthModal
        isOpen={true}
        initialTab="login"
        currentDisplayName="Alex"
        cloud={cloud}
        onSaveDisplayName={onSaveDisplayName}
        onClose={() => undefined}
        onNotify={onNotify}
      />
    );

    expect(
      screen.getByText(/revisa tu bandeja de entrada para confirmar tu correo/i)
    ).toBeInTheDocument();
  });

  it("closes modal immediately after signup when instant session is returned", async () => {
    const onClose = vi.fn();
    const onNotify = vi.fn();
    const cloud = createMockCloud({
      signUpWithPassword: vi.fn().mockResolvedValue({
        ok: true,
        signedIn: true,
        message: "¡Cuenta creada! Sesión iniciada y guardando tu progreso...",
      }),
    });

    render(
      <AuthModal
        isOpen={true}
        initialTab="signup"
        currentDisplayName=""
        cloud={cloud}
        onSaveDisplayName={vi.fn()}
        onClose={onClose}
        onNotify={onNotify}
      />
    );

    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: "instant@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/contraseña/i), {
      target: { value: "ClaveSegura123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /crear cuenta gratis y guardar/i }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
