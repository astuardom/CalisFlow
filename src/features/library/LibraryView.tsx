import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ExerciseGif } from "../../components/ui/ExerciseGif";
import { MUSCLE_LABELS } from "../../data/constants";
import { filterLibraryExercises } from "../../domain/exerciseFilter";
import type { Exercise } from "../../domain/types";

interface LibraryViewProps {
  pool: Exercise[];
  onSelectExercise: (exercise: Exercise) => void;
}

const PAGE_SIZE = 24;

export function LibraryView({ pool, onSelectExercise }: LibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("all");
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const muscles = useMemo(
    () => Array.from(new Set(pool.map((item) => item.muscle))).sort(),
    [pool]
  );

  const filtered = useMemo(
    () => filterLibraryExercises(pool, muscleFilter, searchQuery),
    [pool, muscleFilter, searchQuery]
  );

  const visibleExercises = filtered.slice(0, visibleLimit);
  const remainingCount = Math.max(0, filtered.length - visibleExercises.length);

  const handleResetFilters = () => {
    setSearchQuery("");
    setMuscleFilter("all");
    setVisibleLimit(PAGE_SIZE);
  };

  return (
    <div className="animate-view-enter pb-24 md:pb-8 space-y-5">
      <section className="bg-surface p-5 sm:p-6 rounded-3xl border border-border-subtle">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-extrabold text-ink">Biblioteca en casa</h1>
          <span className="font-telemetry text-xs font-bold text-ink-muted">
            {filtered.length} compatibles con tu hogar
          </span>
        </div>
        <p className="text-sm text-ink-muted mt-1 mb-4">
          Todos los ejercicios están filtrados según tu equipamiento y nivel actual.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="library-search-input" className="sr-only">
              Buscar ejercicio por nombre o músculo
            </label>
            <input
              id="library-search-input"
              type="search"
              placeholder="Buscar ejercicio (ej. flexiones, sentadilla, plancha)..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleLimit(PAGE_SIZE);
              }}
              className="w-full min-h-[46px] pl-10 pr-10 rounded-2xl border border-border-subtle bg-canvas text-sm text-ink placeholder:text-ink-muted"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setVisibleLimit(PAGE_SIZE);
                }}
                aria-label="Limpiar búsqueda"
                className="w-9 h-9 rounded-xl hover:bg-surface-muted flex items-center justify-center text-ink-muted hover:text-ink absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="sm:w-60">
            <label htmlFor="library-muscle-select" className="sr-only">
              Filtrar por grupo muscular
            </label>
            <select
              id="library-muscle-select"
              value={muscleFilter}
              onChange={(e) => {
                setMuscleFilter(e.target.value);
                setVisibleLimit(PAGE_SIZE);
              }}
              className="w-full min-h-[46px] px-4 rounded-2xl border border-border-subtle bg-canvas text-sm font-semibold text-ink cursor-pointer"
            >
              <option value="all">Todos los músculos</option>
              {muscles.map((muscle) => (
                <option key={muscle} value={muscle}>
                  {MUSCLE_LABELS[muscle] ?? muscle}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="bg-surface rounded-3xl p-10 border border-border-subtle text-center space-y-3">
          <p className="font-bold text-base text-ink">
            No encontramos ejercicios con esos filtros.
          </p>
          <p className="text-sm text-ink-muted">
            Prueba con otro término o restablece el filtro muscular.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="min-h-[44px] px-5 rounded-xl bg-ink text-canvas text-sm font-bold cursor-pointer"
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {visibleExercises.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelectExercise(ex)}
                className="bg-surface rounded-2xl p-4 border border-border-subtle hover:border-kinetic text-left cursor-pointer transition-colors flex flex-col"
              >
                <div className="h-40 w-full bg-white rounded-xl overflow-hidden flex items-center justify-center mb-3 border border-border-subtle/70">
                  <ExerciseGif exercise={ex} className="max-h-full w-auto object-contain" />
                </div>
                <span className="text-xs font-semibold text-kinetic">
                  {MUSCLE_LABELS[ex.muscle] ?? ex.muscle}
                </span>
                <h2 className="font-bold text-sm text-ink mt-1 line-clamp-2">{ex.name}</h2>
              </button>
            ))}
          </div>

          {remainingCount > 0 && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="min-h-[48px] px-6 rounded-2xl bg-surface border border-border-subtle hover:border-ink text-sm font-bold text-ink cursor-pointer transition-colors"
              >
                Mostrar más ejercicios ({remainingCount} restantes)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
