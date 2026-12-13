import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthModal } from "../../components/ui/AuthModal";
import { FALLBACK_EXERCISES } from "../../data/fallbackCatalog";
import type { WorkoutDay } from "../../domain/types";
import { LibraryView } from "../../features/library/LibraryView";
import { WorkoutView } from "../../features/workout/WorkoutView";
import type { UseCloudSyncResult } from "../../hooks/useCloudSync";

afterEach(() => {
  vi.useRealTimers();
});

describe("LibraryView interaction and XSS safety", () => {
  it("keeps focus while typing and safely handles HTML/XSS characters without executing", () => {
    const onSelect = vi.fn();
    render(<LibraryView pool={FALLBACK_EXERCISES} onSelectExercise={onSelect} />);

    const input = screen.getByLabelText(/buscar ejercicio/i) as HTMLInputElement;
    input.focus();
    const payload = '"><img src=x onerror=alert(1)>';
    fireEvent.change(input, { target: { value: payload } });

    expect(document.activeElement).toBe(input);
    expect(input.value).toBe(payload);
    expect(screen.getByText(/no encontramos ejercicios/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /limpiar filtros/i }));
    expect(input.value).toBe("");
    expect(screen.getByText(/Flexiones Clásicas en Suelo/i)).toBeInTheDocument();
  });
});

describe("WorkoutView hands-free autonomous flow", () => {
  it("progresses automatically from start prep -> active work -> micro-rest -> next rung without clicks", () => {
    vi.useFakeTimers();

    const sampleDay: WorkoutDay = {
      dayNumber: 1,
      title: "Empuje en Escalera",
      focus: "Pecho",
      duration: 15,
      estimatedMinutes: 12,
      exercises: [
        {
          ...FALLBACK_EXERCISES[0],
          scheme: "ladder",
          sets: 2,
          ladderRungs: [2, 3],
          ladderRounds: 1,
          rungRestSeconds: 15,
          isTimeBased: false,
          repsLabel: "Escalera 2→3 (1 ronda)",
          restSeconds: 30,
          injuryWarning: null,
          homePropTip: "En suelo.",
        },
      ],
    };

    const onComplete = vi.fn().mockReturnValue({
      streak: 1,
      historyId: "W1-D1-test",
      intensityOffset: 0,
    });
    const onSubmitRpe = vi.fn().mockReturnValue(1);

    render(
      <WorkoutView
        day={sampleDay}
        selectedWeek={1}
        initialAutoFlow={true}
        initialVoiceEnabled={false}
        includeWarmup={false}
        includeCooldown={false}
        injuries={["none"]}
        onAutoFlowChange={vi.fn()}
        onVoiceEnabledChange={vi.fn()}
        onExit={vi.fn()}
        onCompleteSession={onComplete}
        onSubmitRpe={onSubmitRpe}
      />
    );

    // 1. Starts automatically in 5s prep phase
    expect(screen.getByText(/temporizador de comienzo/i)).toBeInTheDocument();
    expect(screen.getByText("2 reps")).toBeInTheDocument();

    // 2. After 5s prep, automatically enters active work phase (10s for 2 reps)
    act(() => {
      vi.advanceTimersByTime(5200);
    });
    expect(screen.getByText(/avance automático activo/i)).toBeInTheDocument();

    // 3. After 10s work, automatically transitions to 15s micro-rest before next rung (3 reps)
    act(() => {
      vi.advanceTimersByTime(10200);
    });
    expect(screen.getByText(/micro-descanso entre peldaños/i)).toBeInTheDocument();
    expect(screen.getByText("3 reps")).toBeInTheDocument();

    // 4. After 15s micro-rest, automatically starts work for rung 2 (3 reps -> 10s)
    act(() => {
      vi.advanceTimersByTime(15200);
    });
    expect(screen.getByText(/avance automático activo/i)).toBeInTheDocument();
    expect(screen.getByText("3 reps")).toBeInTheDocument();

    // 5. After 10s of final rung, automatically finishes workout and shows summary + RPE calibration
    act(() => {
      vi.advanceTimersByTime(10200);
    });
    expect(onComplete).toHaveBeenCalledWith(
      1,
      1,
      expect.objectContaining({ dayTitle: "Empuje en Escalera", totalBlocks: 2 })
    );
    expect(screen.getByText(/¡sesión terminada!/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /fácil/i }));
    expect(onSubmitRpe).toHaveBeenCalledWith("W1-D1-test", "easy");
    expect(screen.getByText(/subimos ligeramente repeticiones/i)).toBeInTheDocument();
  });
});

describe("AuthModal optional signup flow", () => {
  it("submits optional name, email, and password cleanly on signup", async () => {
    const signUpMock = vi.fn().mockResolvedValue({ ok: true, message: "Cuenta creada." });
    const onSaveName = vi.fn();
    const onNotify = vi.fn();

    const cloudMock: UseCloudSyncResult = {
      isConfigured: true,
      user: null,
      status: "idle",
      lastSyncedAt: null,
      errorMessage: null,
      signInWithMagicLink: vi.fn(),
      signInWithPassword: vi.fn(),
      signUpWithPassword: signUpMock,
      signOut: vi.fn(),
      syncNow: vi.fn(),
    };

    render(
      <AuthModal
        isOpen={true}
        initialTab="signup"
        cloud={cloudMock}
        onSaveDisplayName={onSaveName}
        onClose={vi.fn()}
        onNotify={onNotify}
      />
    );

    fireEvent.change(screen.getByLabelText(/tu nombre/i), { target: { value: "Alex" } });
    fireEvent.change(screen.getByLabelText(/correo electrónico/i), {
      target: { value: "alex@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/contraseña/i), { target: { value: "calistenia123" } });
    fireEvent.click(screen.getByRole("button", { name: /crear cuenta gratis y guardar/i }));

    await waitFor(() => {
      expect(onSaveName).toHaveBeenCalledWith("Alex");
      expect(signUpMock).toHaveBeenCalledWith("alex@example.com", "calistenia123", "Alex");
      expect(onNotify).toHaveBeenCalledWith("Cuenta creada.");
    });
  });
});
