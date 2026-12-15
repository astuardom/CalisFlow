import { describe, expect, it } from "vitest";
import {
  LEGACY_STORAGE_KEY_V3,
  STORAGE_KEY_V4,
  loadPersistedState,
} from "../../services/storage";

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe("storage persistence and v3 -> v4 migration", () => {
  it("migrates legacy calisflow_profile_v3 and coerces string biometrics", () => {
    const storage = createMemoryStorage({
      [LEGACY_STORAGE_KEY_V3]: JSON.stringify({
        profile: {
          goal: "muscle",
          age: "34",
          height: "182",
          weight: "84",
          daysPerWeek: 5,
          equipment: ["floor", "chair"],
          injuries: ["none", "knees"],
        },
        progress: {
          completedSessions: ["W1-D1", "W1-D1"],
          streak: 2,
        },
      }),
    });

    const loaded = loadPersistedState(storage);

    expect(loaded.schemaVersion).toBe(4);
    expect(loaded.onboardingCompleted).toBe(true);
    expect(loaded.profile.age).toBe(34);
    expect(loaded.profile.height).toBe(182);
    expect(loaded.profile.equipment).toEqual(["floor", "chair"]);
    expect(loaded.profile.injuries).toEqual(["knees"]);
    expect(loaded.progress.completedSessions).toEqual(["W1-D1"]);
    expect(storage.getItem(STORAGE_KEY_V4)).not.toBeNull();
  });

  it("handles corrupted JSON or malicious fields safely without crashing", () => {
    const broken = createMemoryStorage({ [STORAGE_KEY_V4]: "{invalid json" });
    const fallback = loadPersistedState(broken);
    expect(fallback.onboardingCompleted).toBe(false);
    expect(fallback.profile.age).toBe(28);

    const malicious = createMemoryStorage({
      [STORAGE_KEY_V4]: JSON.stringify({
        onboardingCompleted: true,
        profile: {
          age: "<script>alert(1)</script>",
          goal: "hacked_goal",
          daysPerWeek: 99,
        },
        progress: {
          completedSessions: "not-an-array",
          streak: -10,
        },
      }),
    });

    const sanitized = loadPersistedState(malicious);
    expect(sanitized.profile.age).toBe(28);
    expect(sanitized.profile.goal).toBe("toning");
    expect(sanitized.profile.daysPerWeek).toBe(6);
    expect(sanitized.progress.completedSessions).toEqual([]);
    expect(sanitized.progress.streak).toBe(0);
  });
});
