import { useCallback, useEffect, useMemo, useState } from "react";
import { Header } from "./components/layout/Header";
import { MobileBottomNav } from "./components/layout/MobileBottomNav";
import { AuthModal, type AuthModalInitialTab } from "./components/ui/AuthModal";
import { ExerciseDetailModal } from "./components/ui/ExerciseDetailModal";
import { HydrationReminderBanner } from "./components/ui/HydrationReminderBanner";
import { PwaStatusBars } from "./components/ui/PwaInstallBar";
import { SwapExerciseModal } from "./components/ui/SwapExerciseModal";
import { Toast } from "./components/ui/Toast";
import { calculateRecommendedWater, getHydrationSummary } from "./domain/hydration";
import { findSwapCandidates } from "./domain/planGenerator";
import { findProgressionVariant } from "./domain/progressions";
import type { Exercise } from "./domain/types";
import { DashboardView } from "./features/dashboard/DashboardView";
import { HydrationView } from "./features/hydration/HydrationView";
import { LandingView } from "./features/landing/LandingView";
import { LibraryView } from "./features/library/LibraryView";
import { AnalyzingView } from "./features/onboarding/AnalyzingView";
import { OnboardingWizard } from "./features/onboarding/OnboardingWizard";
import { OverviewView } from "./features/overview/OverviewView";
import { ProgressView } from "./features/progress/ProgressView";
import { SkillsView } from "./features/skills/SkillsView";
import { WorkoutView } from "./features/workout/WorkoutView";
import { AppStateProvider, useAppState } from "./hooks/useAppState";
import { useCloudSync } from "./hooks/useCloudSync";
import { useExerciseCatalog } from "./hooks/useExerciseCatalog";
import { useHydrationReminders } from "./hooks/useHydrationReminders";
import { usePwa } from "./hooks/usePwa";
import { useToast } from "./hooks/useToast";
import { useWeeklyPlan } from "./hooks/useWeeklyPlan";
import {
  getNotificationPermissionState,
  sendHydrationActivationNotification,
} from "./services/notifications";
import { updateDocumentThemeColor } from "./services/pwa";

interface SwapTarget {
  dayIdx: number;
  slotIdx: number;
  exercise: Exercise;
}

function CalisFlowApp() {
  const app = useAppState();
  const catalog = useExerciseCatalog();
  const pwa = usePwa();
  const toast = useToast();
  const hydrationReminders = useHydrationReminders(
    app.hydration,
    (enabled) => app.updateHydrationSettings({ notificationsEnabled: enabled }),
    app.onboardingCompleted
  );
  const cloud = useCloudSync(
    app.persistedState,
    app.applyCloudState,
    app.clearLocalStateOnSignOut
  );
  const { biometrics, filteredPool, weeklyPlan } = useWeeklyPlan(
    catalog.exercises,
    app.profile,
    app.selectedWeek,
    app.swappedExercises,
    app.progress.intensityOffset
  );

  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [swapTarget, setSwapTarget] = useState<SwapTarget | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalInitialTab>("signup");

  const openAuthModal = useCallback((tab: AuthModalInitialTab = "signup") => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);
  const closeDetailModal = useCallback(() => setDetailExercise(null), []);
  const closeSwapModal = useCallback(() => setSwapTarget(null), []);
  const handleSaveDisplayName = useCallback(
    (nextName: string) => app.updateProfileField("displayName", nextName),
    [app]
  );

  // Hydrate displayName from Supabase user metadata when logging in on a new device
  useEffect(() => {
    const metaName = cloud.user?.user_metadata?.display_name;
    if (typeof metaName === "string" && metaName.trim() && !app.profile.displayName) {
      app.updateProfileField("displayName", metaName.trim().slice(0, 40));
    }
  }, [app, cloud.user]);

  const previewExercise = useMemo(() => {
    const pushup = filteredPool.find(
      (ex) => ex.muscle === "pectorals" && Boolean(ex.gifUrl)
    );
    return pushup ?? filteredPool[0] ?? catalog.exercises[0] ?? null;
  }, [catalog.exercises, filteredPool]);

  const swapCandidates = useMemo(() => {
    if (!swapTarget) return [];
    const day = weeklyPlan[swapTarget.dayIdx];
    const excludedIds = day ? day.exercises.map((item) => item.id) : [swapTarget.exercise.id];
    return findSwapCandidates(
      filteredPool,
      swapTarget.exercise.muscle,
      excludedIds,
      app.profile.injuries
    );
  }, [app.profile.injuries, filteredPool, swapTarget, weeklyPlan]);

  const handleConfirmSwap = useCallback(
    (replacement: Exercise) => {
      if (!swapTarget) return;
      app.swapExerciseAtSlot(app.selectedWeek, swapTarget.dayIdx, swapTarget.slotIdx, replacement.id);
      setSwapTarget(null);
      toast.showToast(`Ejercicio cambiado por ${replacement.name}`);
    },
    [app, swapTarget, toast]
  );

  const handleAdjustDifficulty = useCallback(
    (dayIdx: number, slotIdx: number, exercise: Exercise, direction: "easier" | "harder") => {
      const day = weeklyPlan[dayIdx];
      const excludedIds = day ? day.exercises.map((item) => item.id) : [exercise.id];
      const variant = findProgressionVariant(
        exercise,
        direction,
        filteredPool,
        excludedIds,
        app.profile.injuries
      );
      if (!variant) {
        toast.showToast(
          direction === "easier"
            ? "Ya estás en una variante accesible para este músculo con tu equipo."
            : "No hay una variante más exigente disponible con tu equipo actual."
        );
        return;
      }
      app.swapExerciseAtSlot(app.selectedWeek, dayIdx, slotIdx, variant.id);
      toast.showToast(
        `${direction === "easier" ? "Versión más fácil" : "Progresión más exigente"}: ${variant.name}`
      );
    },
    [app, filteredPool, toast, weeklyPlan]
  );

  const handleStartWorkout = useCallback(
    (dayIdx: number) => {
      const targetDay = weeklyPlan[dayIdx];
      if (!targetDay || targetDay.exercises.length === 0) {
        toast.showToast("Aún no hay ejercicios listos para iniciar la sesión.");
        return;
      }
      app.startWorkoutForDay(dayIdx);
    },
    [app, toast, weeklyPlan]
  );

  const ensureSystemWaterPushFromGesture = useCallback(() => {
    if (!app.hydration.settings.notificationsEnabled) return;
    if (getNotificationPermissionState() !== "default") return;
    void hydrationReminders.enableNotifications().then((result) => {
      if (result === "granted") {
        void sendHydrationActivationNotification({
          dailyGoalMl: hydrationReminders.summary.dailyGoalMl,
          servingMl: app.hydration.settings.servingMl,
          nextTimeLabel: hydrationReminders.summary.nextSlot?.timeLabel,
        });
        toast.showToast("Notificaciones automáticas de agua activadas.");
      }
    });
  }, [
    app.hydration.settings.notificationsEnabled,
    app.hydration.settings.servingMl,
    hydrationReminders,
    toast,
  ]);

  const handleCompleteOnboarding = useCallback(() => {
    const recommendedGoalMl = app.hydration.settings.isCustomGoal
      ? app.hydration.settings.dailyGoalMl
      : calculateRecommendedWater(app.profile).dailyGoalMl;
    const servingMl = app.hydration.settings.servingMl;
    const previewSummary = getHydrationSummary({
      ...app.hydration,
      settings: {
        ...app.hydration.settings,
        dailyGoalMl: recommendedGoalMl,
        notificationsEnabled: true,
      },
    });

    app.completeOnboarding();

    // Request OS/browser notification permission directly from the user click gesture
    const currentPermission = getNotificationPermissionState();
    if (currentPermission === "default") {
      void hydrationReminders.enableNotifications().then((result) => {
        if (result === "granted") {
          void sendHydrationActivationNotification({
            dailyGoalMl: recommendedGoalMl,
            servingMl,
            nextTimeLabel: previewSummary.nextSlot?.timeLabel,
          });
          toast.showToast("Avisos automáticos de agua activados.");
        }
      });
    } else if (currentPermission === "granted") {
      void sendHydrationActivationNotification({
        dailyGoalMl: recommendedGoalMl,
        servingMl,
        nextTimeLabel: previewSummary.nextSlot?.timeLabel,
      });
    }
  }, [app, hydrationReminders, toast]);

  const handleCompleteAnalyzing = useCallback(() => {
    app.setView("overview");
  }, [app]);

  const isWorkoutMode = app.view === "workout";

  useEffect(() => {
    updateDocumentThemeColor(isWorkoutMode ? "#0B161E" : "#F2F5F7");
  }, [isWorkoutMode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedView = params.get("view");
    if (
      app.onboardingCompleted &&
      (requestedView === "overview" ||
        requestedView === "library" ||
        requestedView === "dashboard" ||
        requestedView === "progress" ||
        requestedView === "hydration" ||
        requestedView === "skills")
    ) {
      app.setView(requestedView);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInstallPwa = useCallback(async () => {
    const outcome = await pwa.promptInstall();
    if (outcome === "accepted") {
      toast.showToast("CalisFlow se instaló en tu dispositivo");
    }
  }, [pwa, toast]);

  return (
    <div className="min-h-dvh flex flex-col">
      <Header
        view={app.view}
        onboardingStep={app.onboardingStep}
        onboardingCompleted={app.onboardingCompleted}
        canPromptInstall={pwa.canPromptInstall}
        isCloudSignedIn={Boolean(cloud.user)}
        displayName={app.profile.displayName}
        onOpenAuth={(tab) => openAuthModal(tab)}
        onInstallApp={() => {
          void handleInstallPwa();
        }}
        onGoHome={app.goHome}
        onSelectView={app.setView}
        onStartOnboarding={() => app.startOnboarding(1)}
      />

      <PwaStatusBars
        isOffline={pwa.isOffline}
        updateAvailable={pwa.updateAvailable}
        canPromptInstall={pwa.canPromptInstall}
        installDismissed={pwa.installDismissed}
        showIosGuide={pwa.showIosGuide}
        isWorkoutMode={isWorkoutMode}
        onInstall={() => {
          void handleInstallPwa();
        }}
        onDismissInstall={pwa.dismissInstallBanner}
        onCloseIosGuide={pwa.closeIosGuide}
        onApplyUpdate={pwa.applyUpdate}
      />

      <HydrationReminderBanner
        slot={hydrationReminders.activeReminderSlot}
        remainingMl={hydrationReminders.summary.remainingMl}
        visible={
          app.onboardingCompleted &&
          app.hydration.settings.notificationsEnabled &&
          !isWorkoutMode &&
          app.view !== "onboarding" &&
          app.view !== "analyzing"
        }
        canRequestSystemPush={hydrationReminders.permission === "default"}
        onEnableSystemPush={ensureSystemWaterPushFromGesture}
        onMarkTaken={(slot) => {
          app.toggleHydrationSlot(slot.id);
          ensureSystemWaterPushFromGesture();
          toast.showToast(`¡Bien! Registrados ${slot.amountMl} cc de agua.`);
        }}
        onSnooze={() => {
          hydrationReminders.snoozeActiveReminder(15);
          toast.showToast("Recordatorio pospuesto 15 minutos.");
        }}
        onDismiss={hydrationReminders.clearActiveReminder}
      />

      {isWorkoutMode ? (
        <main className="flex-1">
          <WorkoutView
            day={weeklyPlan[app.activeWorkoutDayIdx]}
            selectedWeek={app.selectedWeek}
            initialAutoFlow={app.profile.autoFlow}
            initialVoiceEnabled={app.profile.voiceEnabled}
            includeWarmup={app.profile.includeWarmup}
            includeCooldown={app.profile.includeCooldown}
            injuries={app.profile.injuries}
            onAutoFlowChange={(next) => app.updateProfileField("autoFlow", next)}
            onVoiceEnabledChange={(next) => app.updateProfileField("voiceEnabled", next)}
            onExit={() => app.setView("dashboard")}
            onCompleteSession={app.completeWorkoutSession}
            onSubmitRpe={app.submitSessionRpe}
            isCloudSignedIn={Boolean(cloud.user)}
            onOpenAuth={() => {
              app.setView("overview");
              openAuthModal("signup");
            }}
          />
        </main>
      ) : (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {app.view === "landing" && (
            <LandingView
              previewExercise={previewExercise}
              totalHomeExercises={filteredPool.length}
              onStartOnboarding={() => app.startOnboarding(1)}
              onOpenLogin={() => openAuthModal("login")}
            />
          )}

          {app.view === "onboarding" && (
            <OnboardingWizard
              step={app.onboardingStep}
              profile={app.profile}
              onStepChange={app.setOnboardingStep}
              onExit={app.goHome}
              onComplete={handleCompleteOnboarding}
              onUpdateField={app.updateProfileField}
              onToggleInjury={app.toggleInjury}
              onToggleEquipment={app.toggleEquipment}
            />
          )}

          {app.view === "analyzing" && (
            <AnalyzingView
              biometrics={biometrics}
              dailyWaterMl={app.hydration.settings.dailyGoalMl}
              servingMl={app.hydration.settings.servingMl}
              filteredCount={filteredPool.length}
              catalogStatus={catalog.status}
              onDone={handleCompleteAnalyzing}
            />
          )}

          {app.view === "overview" && (
            <OverviewView
              profile={app.profile}
              biometrics={biometrics}
              progress={app.progress}
              hydrationSummary={hydrationReminders.summary}
              weeklyPlan={weeklyPlan}
              selectedWeek={app.selectedWeek}
              selectedDayIndex={app.selectedDayIndex}
              isCloudSignedIn={Boolean(cloud.user)}
              onOpenAuth={(tab) => openAuthModal(tab)}
              onSelectDayAndOpenPlan={(dayIdx) => {
                app.selectDay(dayIdx);
                app.setView("dashboard");
              }}
              onStartWorkout={handleStartWorkout}
              onMarkNextWater={() => {
                const marked = app.markNextHydrationDone();
                ensureSystemWaterPushFromGesture();
                toast.showToast(
                  marked
                    ? `Registrados ${marked.amountMl} cc de agua (${marked.timeLabel}).`
                    : `Registrados +${app.hydration.settings.servingMl} cc extra de agua.`
                );
              }}
              onNavigate={app.setView}
              onOpenProfile={(step) => app.startOnboarding(step ?? 1)}
              onNotify={toast.showToast}
            />
          )}

          {app.view === "dashboard" && (
            <DashboardView
              profile={app.profile}
              biometrics={biometrics}
              progress={app.progress}
              hydrationSummary={hydrationReminders.summary}
              hydrationNotificationsEnabled={app.hydration.settings.notificationsEnabled}
              weeklyPlan={weeklyPlan}
              selectedWeek={app.selectedWeek}
              selectedDayIndex={app.selectedDayIndex}
              catalogStatus={catalog.status}
              catalogSource={catalog.source}
              onSelectWeek={app.selectWeek}
              onSelectDay={app.selectDay}
              onStartWorkout={handleStartWorkout}
              onOpenExerciseDetail={setDetailExercise}
              onRequestSwap={(dayIdx, slotIdx, exercise) =>
                setSwapTarget({ dayIdx, slotIdx, exercise })
              }
              onAdjustExerciseDifficulty={handleAdjustDifficulty}
              onEditProfileStep={(step) => app.startOnboarding(step)}
              onChangeTrainingStyle={(style) => {
                app.updateProfileField("trainingStyle", style);
                const labels = {
                  hybrid: "Híbrido (principal en escalera)",
                  ladder: "Escalera (Ladder)",
                  classic: "Clásico (series fijas)",
                };
                toast.showToast(`Modo cambiado a: ${labels[style]}`);
              }}
              onToggleAutoFlow={() => {
                const next = !app.profile.autoFlow;
                app.updateProfileField("autoFlow", next);
                toast.showToast(next ? "Modo manos libres activado" : "Modo manual activado");
              }}
              onToggleVoice={() => {
                const next = !app.profile.voiceEnabled;
                app.updateProfileField("voiceEnabled", next);
                toast.showToast(next ? "Guía por voz activada" : "Guía por voz desactivada");
              }}
              onToggleWarmup={() => {
                const next = !app.profile.includeWarmup;
                app.updateProfileField("includeWarmup", next);
                toast.showToast(
                  next ? "Calentamiento articular incluido (3 min)" : "Calentamiento desactivado"
                );
              }}
              onToggleCooldown={() => {
                const next = !app.profile.includeCooldown;
                app.updateProfileField("includeCooldown", next);
                toast.showToast(
                  next ? "Vuelta a la calma incluida (2 min)" : "Estiramiento final desactivado"
                );
              }}
              onResetIntensity={() => {
                app.resetIntensityOffset();
                toast.showToast("Calibración RPE restablecida a 0.");
              }}
              onMarkNextWater={() => {
                const marked = app.markNextHydrationDone();
                ensureSystemWaterPushFromGesture();
                toast.showToast(
                  marked
                    ? `Registrados ${marked.amountMl} cc de agua (${marked.timeLabel}).`
                    : `Registrados +${app.hydration.settings.servingMl} cc extra de agua.`
                );
              }}
              onOpenHydration={() => app.setView("hydration")}
              onReloadCatalog={() => {
                void catalog.reloadCatalog();
              }}
            />
          )}

          {app.view === "hydration" && (
            <HydrationView
              profile={app.profile}
              settings={app.hydration.settings}
              summary={hydrationReminders.summary}
              permission={hydrationReminders.permission}
              onUpdateSettings={app.updateHydrationSettings}
              onToggleSlot={(slotId) => {
                app.toggleHydrationSlot(slotId);
              }}
              onMarkNextDone={() => {
                const marked = app.markNextHydrationDone();
                toast.showToast(
                  marked
                    ? `¡Genial! Toma de ${marked.amountMl} cc completada.`
                    : `Registrados +${app.hydration.settings.servingMl} cc extra.`
                );
              }}
              onAddExtraWater={app.addExtraWater}
              onEnableNotifications={hydrationReminders.enableNotifications}
              onSendTestNotification={hydrationReminders.sendTestNotification}
              onNotify={toast.showToast}
            />
          )}

          {app.view === "library" && (
            <LibraryView pool={filteredPool} onSelectExercise={setDetailExercise} />
          )}

          {app.view === "skills" && (
            <SkillsView
              unlockedSkillIds={app.progress.unlockedSkillIds}
              onToggleSkill={(skillId) => {
                const unlocked = app.toggleSkill(skillId);
                toast.showToast(
                  unlocked ? "¡Hito desbloqueado! +XP sumado a tu rango." : "Hito desmarcado."
                );
              }}
            />
          )}

          {app.view === "progress" && (
            <ProgressView
              profile={app.profile}
              progress={app.progress}
              persistedState={app.persistedState}
              cloud={cloud}
              onRecordWeight={app.recordWeight}
              onImportBackup={app.importStateBackup}
              onNotify={toast.showToast}
            />
          )}
        </main>
      )}

      <MobileBottomNav
        view={app.view}
        onboardingCompleted={app.onboardingCompleted}
        onSelectView={app.setView}
        onStartWorkout={() => handleStartWorkout(app.selectedDayIndex)}
      />

      <ExerciseDetailModal
        exercise={detailExercise}
        equipment={app.profile.equipment}
        injuries={app.profile.injuries}
        onClose={closeDetailModal}
      />

      <SwapExerciseModal
        currentExercise={swapTarget?.exercise ?? null}
        candidates={swapCandidates}
        onSelect={handleConfirmSwap}
        onClose={closeSwapModal}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialTab={authModalTab}
        currentDisplayName={app.profile.displayName}
        cloud={cloud}
        onSaveDisplayName={handleSaveDisplayName}
        onClose={closeAuthModal}
        onNotify={toast.showToast}
      />

      <Toast message={toast.message} />
    </div>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <CalisFlowApp />
    </AppStateProvider>
  );
}
