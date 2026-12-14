import { ArrowLeft, ArrowRight, Check, Minus, Plus } from "lucide-react";
import { useMemo } from "react";
import { BIOMETRIC_LIMITS } from "../../data/constants";
import {
  ACTIVITY_OPTIONS,
  ALCOHOL_OPTIONS,
  DAYS_PER_WEEK_OPTIONS,
  EQUIPMENT_OPTIONS,
  GOAL_OPTIONS,
  INJURY_OPTIONS,
  LEVEL_OPTIONS,
  SESSION_MINUTES_OPTIONS,
  SLEEP_OPTIONS,
  SMOKING_OPTIONS,
  TRAINING_STYLE_OPTIONS,
} from "../../data/onboardingOptions";
import { calculateBiometrics } from "../../domain/biometrics";
import { calculateRecommendedWater, formatLiters } from "../../domain/hydration";
import type { EquipmentType, InjuryType, UserProfile } from "../../domain/types";

interface OnboardingWizardProps {
  step: number;
  profile: UserProfile;
  onStepChange: (step: number) => void;
  onExit: () => void;
  onComplete: () => void;
  onUpdateField: <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => void;
  onToggleInjury: (injury: InjuryType) => void;
  onToggleEquipment: (equipment: EquipmentType) => void;
}

const TOTAL_STEPS = 6;

interface NumberStepperProps {
  id: string;
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
}

function NumberStepper({ id, label, unit, value, min, max, onChange }: NumberStepperProps) {
  return (
    <div className="bg-canvas p-3.5 rounded-2xl border border-border-subtle">
      <label htmlFor={id} className="block text-xs font-semibold text-ink-muted">
        {label} ({unit})
      </label>
      <div className="mt-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`Disminuir ${label}`}
          className="w-10 h-10 rounded-xl bg-surface border border-border-subtle hover:bg-surface-muted flex items-center justify-center text-ink cursor-pointer transition-colors shrink-0"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (Number.isFinite(parsed) && parsed > 0) {
              onChange(parsed);
            }
          }}
          className="w-full text-center font-telemetry text-xl font-bold text-ink bg-transparent focus-visible:outline-none"
        />
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          aria-label={`Aumentar ${label}`}
          className="w-10 h-10 rounded-xl bg-surface border border-border-subtle hover:bg-surface-muted flex items-center justify-center text-ink cursor-pointer transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function OnboardingWizard({
  step,
  profile,
  onStepChange,
  onExit,
  onComplete,
  onUpdateField,
  onToggleInjury,
  onToggleEquipment,
}: OnboardingWizardProps) {
  const biometrics = useMemo(() => calculateBiometrics(profile), [profile]);
  const recommendedWater = useMemo(() => calculateRecommendedWater(profile), [profile]);
  const pct = Math.round((step / TOTAL_STEPS) * 100);

  const handleBack = () => {
    if (step > 1) onStepChange(step - 1);
    else onExit();
  };

  const handleNext = () => {
    if (step < TOTAL_STEPS) onStepChange(step + 1);
    else onComplete();
  };

  return (
    <div className="max-w-2xl mx-auto pb-24 sm:pb-8">
      <div className="mb-5">
        <div className="flex items-center justify-between text-xs font-semibold text-ink-muted mb-2">
          <span>
            Paso {step} de {TOTAL_STEPS}
          </span>
          <span className="font-telemetry">{pct}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Progreso de evaluación"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="w-full h-2 bg-surface-muted rounded-full overflow-hidden"
        >
          <div
            className="h-full bg-kinetic transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div
        key={step}
        className="bg-surface rounded-3xl p-5 sm:p-7 border border-border-subtle shadow-xs animate-view-enter"
      >
        {step === 1 && (
          <div>
            <h1 className="text-2xl font-extrabold text-ink">¿Cuál es tu objetivo principal?</h1>
            <p className="text-sm text-ink-muted mt-1 mb-5">
              Ajustaremos el volumen, los descansos y el tipo de bloques según tu meta.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GOAL_OPTIONS.map((option) => {
                const selected = profile.goal === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateField("goal", option.id)}
                    className={`min-h-[68px] p-4 rounded-2xl border-2 text-left cursor-pointer transition-colors ${
                      selected
                        ? "border-kinetic bg-kinetic-soft"
                        : "border-border-subtle bg-surface hover:border-ink/30"
                    }`}
                  >
                    <div className="font-bold text-sm text-ink">{option.title}</div>
                    <div className="text-xs text-ink-muted mt-1">{option.sub}</div>
                  </button>
                );
              })}
            </div>

            <h2 className="text-sm font-bold text-ink mt-6 mb-3">Tu nivel actual en calistenia</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {LEVEL_OPTIONS.map((level) => {
                const selected = profile.level === level.id;
                return (
                  <button
                    key={level.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateField("level", level.id)}
                    className={`min-h-[60px] p-3.5 rounded-2xl border-2 text-left cursor-pointer transition-colors ${
                      selected
                        ? "border-kinetic bg-kinetic-soft"
                        : "border-border-subtle bg-surface hover:border-ink/30"
                    }`}
                  >
                    <div className="font-bold text-sm text-ink">{level.label}</div>
                    <div className="text-xs text-ink-muted mt-0.5">{level.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h1 className="text-2xl font-extrabold text-ink">Tus datos físicos</h1>
            <p className="text-sm text-ink-muted mt-1 mb-5">
              Calculamos en vivo tu IMC y requerimiento energético diario.
            </p>

            <div className="grid grid-cols-2 gap-3 mb-4">
              {(
                [
                  { id: "male", label: "Hombre" },
                  { id: "female", label: "Mujer" },
                ] as const
              ).map((option) => {
                const selected = profile.gender === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateField("gender", option.id)}
                    className={`min-h-[48px] px-4 rounded-2xl border-2 font-bold text-sm cursor-pointer transition-colors ${
                      selected
                        ? "border-kinetic bg-kinetic-soft text-ink"
                        : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumberStepper
                id="input-age"
                label="Edad"
                unit="años"
                value={profile.age}
                min={BIOMETRIC_LIMITS.age.min}
                max={BIOMETRIC_LIMITS.age.max}
                onChange={(val) => onUpdateField("age", val)}
              />
              <NumberStepper
                id="input-height"
                label="Estatura"
                unit="cm"
                value={profile.height}
                min={BIOMETRIC_LIMITS.height.min}
                max={BIOMETRIC_LIMITS.height.max}
                onChange={(val) => onUpdateField("height", val)}
              />
              <NumberStepper
                id="input-weight"
                label="Peso actual"
                unit="kg"
                value={profile.weight}
                min={BIOMETRIC_LIMITS.weight.min}
                max={BIOMETRIC_LIMITS.weight.max}
                onChange={(val) => onUpdateField("weight", val)}
              />
              <NumberStepper
                id="input-target-weight"
                label="Peso objetivo"
                unit="kg"
                value={profile.targetWeight}
                min={BIOMETRIC_LIMITS.targetWeight.min}
                max={BIOMETRIC_LIMITS.targetWeight.max}
                onChange={(val) => onUpdateField("targetWeight", val)}
              />
            </div>

            <div className="mt-5 p-4 rounded-2xl bg-recovery-soft border border-recovery-border flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-recovery">
                  IMC estimado:{" "}
                  <span className="font-telemetry font-bold text-sm">{biometrics.bmi}</span> (
                  {biometrics.bmiCategory})
                </div>
                <div className="text-xs text-recovery mt-0.5">
                  Meta calórica sugerida:{" "}
                  <span className="font-telemetry font-bold">~{biometrics.calories} kcal/día</span>
                </div>
                <div className="text-xs text-recovery mt-0.5">
                  Hidratación recomendada:{" "}
                  <span className="font-telemetry font-bold">
                    {formatLiters(recommendedWater.dailyGoalMl)}/día
                  </span>{" "}
                  ({Math.ceil(recommendedWater.dailyGoalMl / 300)} tomas de 300 cc)
                </div>
              </div>
              <span className="font-telemetry text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/80 text-recovery border border-recovery-border">
                Δ {profile.targetWeight - profile.weight > 0 ? "+" : ""}
                {profile.targetWeight - profile.weight} kg
              </span>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h1 className="text-2xl font-extrabold text-ink">¿Cómo es tu rutina diaria?</h1>
            <p className="text-sm text-ink-muted mt-1 mb-5">
              Tu actividad laboral y descanso nocturno determinan la carga ideal.
            </p>

            <div className="space-y-2.5">
              {ACTIVITY_OPTIONS.map((option) => {
                const selected = profile.activity === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateField("activity", option.id)}
                    className={`w-full min-h-[60px] p-4 rounded-2xl border-2 text-left cursor-pointer transition-colors ${
                      selected
                        ? "border-kinetic bg-kinetic-soft"
                        : "border-border-subtle bg-surface hover:border-ink/30"
                    }`}
                  >
                    <div className="font-bold text-sm text-ink">{option.label}</div>
                    <div className="text-xs text-ink-muted mt-0.5">{option.sub}</div>
                  </button>
                );
              })}
            </div>

            <h2 className="text-sm font-bold text-ink mt-6 mb-3">Horas de sueño promedio</h2>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2.5">
              {SLEEP_OPTIONS.map((option) => {
                const selected = profile.sleep === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateField("sleep", option.id)}
                    className={`min-h-[48px] px-3 rounded-2xl border-2 font-bold text-xs sm:text-sm cursor-pointer transition-colors ${
                      selected
                        ? "border-kinetic bg-kinetic-soft text-ink"
                        : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 4 && (
          <div>
            <h1 className="text-2xl font-extrabold text-ink">Hábitos y recuperación</h1>
            <p className="text-sm text-ink-muted mt-1 mb-6">
              Usamos estos datos solo para calibrar tus descansos entre series.
            </p>

            <h2 className="text-sm font-bold text-ink mb-2.5">¿Fumas o vapeas?</h2>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2.5 mb-6">
              {SMOKING_OPTIONS.map((option) => {
                const selected = profile.smoking === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateField("smoking", option.id)}
                    className={`min-h-[48px] px-3 rounded-2xl border-2 font-bold text-xs sm:text-sm cursor-pointer transition-colors ${
                      selected
                        ? "border-kinetic bg-kinetic-soft text-ink"
                        : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <h2 className="text-sm font-bold text-ink mb-2.5">Consumo de alcohol</h2>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2.5">
              {ALCOHOL_OPTIONS.map((option) => {
                const selected = profile.alcohol === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateField("alcohol", option.id)}
                    className={`min-h-[48px] px-3 rounded-2xl border-2 font-bold text-xs sm:text-sm cursor-pointer transition-colors ${
                      selected
                        ? "border-kinetic bg-kinetic-soft text-ink"
                        : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 p-4 rounded-2xl bg-canvas border border-border-subtle flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-muted">
                Índice de recuperación estimado
              </span>
              <span className="font-telemetry text-sm font-bold text-recovery">
                {biometrics.recovery}% · Descanso {biometrics.recommendedRest}s
              </span>
            </div>
          </div>
        )}

        {step === 5 && (
          <div>
            <h1 className="text-2xl font-extrabold text-ink">Molestias o zonas a cuidar</h1>
            <p className="text-sm text-ink-muted mt-1 mb-5">
              Evitaremos ejercicios de alto impacto en esas zonas y activaremos avisos técnicos.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {INJURY_OPTIONS.map((option) => {
                const active = profile.injuries.includes(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleInjury(option.id)}
                    className={`min-h-[64px] p-4 rounded-2xl border-2 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      active
                        ? "border-kinetic bg-kinetic-soft"
                        : "border-border-subtle bg-surface hover:border-ink/30"
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-ink">{option.label}</div>
                      <div className="text-xs text-ink-muted mt-0.5">{option.sub}</div>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        active ? "bg-kinetic text-white" : "bg-surface-muted text-transparent"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 6 && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-2xl font-extrabold text-ink">¿Qué tienes disponible en casa?</h1>
              <span className="font-telemetry text-xs font-bold px-2.5 py-1 rounded-full bg-kinetic-soft border border-kinetic-border text-kinetic">
                {profile.equipment.length}{" "}
                {profile.equipment.length === 1 ? "seleccionada" : "seleccionadas"}
              </span>
            </div>
            <p className="text-sm text-ink-muted mt-1 mb-4">
              Puedes seleccionar varias opciones a la vez. Adaptaremos tu plan a todo lo que marques
              (cero máquinas).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6">
              {EQUIPMENT_OPTIONS.map((option) => {
                const active = profile.equipment.includes(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleEquipment(option.id)}
                    className={`min-h-[64px] p-3.5 rounded-2xl border-2 text-left flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                      active
                        ? "border-kinetic bg-kinetic-soft"
                        : "border-border-subtle bg-surface hover:border-ink/30"
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-ink">{option.label}</div>
                      <div className="text-xs text-ink-muted mt-0.5">{option.sub}</div>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        active ? "bg-kinetic text-white" : "bg-surface-muted text-transparent"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-xs font-bold text-ink mb-2">Días por semana</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {DAYS_PER_WEEK_OPTIONS.map((days) => {
                    const selected = profile.daysPerWeek === days;
                    return (
                      <button
                        key={days}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onUpdateField("daysPerWeek", days)}
                        className={`min-h-[46px] rounded-xl border-2 font-telemetry font-bold text-sm cursor-pointer transition-colors ${
                          selected
                            ? "border-ink bg-ink text-volt"
                            : "border-border-subtle bg-surface text-ink hover:border-ink/40"
                        }`}
                      >
                        {days} días
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-ink mb-2">Duración objetivo por sesión</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SESSION_MINUTES_OPTIONS.map((minutes) => {
                    const selected = profile.sessionMinutes === minutes;
                    return (
                      <button
                        key={minutes}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onUpdateField("sessionMinutes", minutes)}
                        className={`min-h-[46px] rounded-xl border-2 font-telemetry font-bold text-sm cursor-pointer transition-colors ${
                          selected
                            ? "border-ink bg-ink text-volt"
                            : "border-border-subtle bg-surface text-ink hover:border-ink/40"
                        }`}
                      >
                        {minutes} min
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-ink mb-2">Formato de series</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {TRAINING_STYLE_OPTIONS.map((style) => {
                    const selected = profile.trainingStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onUpdateField("trainingStyle", style.id)}
                        className={`p-3 rounded-2xl border-2 text-left cursor-pointer transition-colors ${
                          selected
                            ? "border-kinetic bg-kinetic-soft"
                            : "border-border-subtle bg-surface hover:border-ink/30"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-xs text-ink">{style.label}</span>
                          {style.badge && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-ink text-volt">
                              {style.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-ink-muted mt-1 leading-snug">{style.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={profile.autoFlow}
                onClick={() => onUpdateField("autoFlow", !profile.autoFlow)}
                className="w-full p-3.5 rounded-2xl border border-border-subtle bg-canvas flex items-center justify-between gap-3 text-left cursor-pointer hover:border-ink/40 transition-colors"
              >
                <div>
                  <div className="font-bold text-sm text-ink">
                    Entrenamiento autónomo (manos libres)
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    Temporizador de comienzo, ejecución y descanso sin pulsar siguiente.
                  </div>
                </div>
                <span
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 flex items-center ${
                    profile.autoFlow ? "bg-kinetic justify-end" : "bg-control-off justify-start"
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            </div>
          </div>
        )}

        <div className="hidden sm:flex items-center justify-between gap-3 mt-7 pt-5 border-t border-border-subtle">
          <button
            type="button"
            onClick={handleBack}
            className="min-h-[48px] px-5 rounded-2xl border border-border-subtle bg-surface hover:bg-surface-muted text-ink font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Atrás</span>
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="flex-1 min-h-[48px] px-6 rounded-2xl bg-kinetic hover:bg-kinetic-hover text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
          >
            <span>{step === TOTAL_STEPS ? "Generar mi plan en casa" : "Continuar"}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Barra fija inferior en móvil para navegación con pulgar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border-subtle p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2.5 max-w-2xl mx-auto">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Paso anterior"
            className="min-h-[48px] px-4 rounded-2xl border border-border-subtle bg-surface text-ink font-bold text-sm inline-flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="flex-1 min-h-[48px] px-5 rounded-2xl bg-kinetic hover:bg-kinetic-hover text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{step === TOTAL_STEPS ? "Generar mi plan" : "Continuar"}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
