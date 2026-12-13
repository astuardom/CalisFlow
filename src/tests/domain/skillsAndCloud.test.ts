import { describe, expect, it } from "vitest";
import {
  getCalisthenicsRank,
  getSkillProgressSummary,
  toggleSkillNode,
} from "../../domain/skillTrees";
import { resolveCloudStateConflict } from "../../services/cloudSync";
import { createInitialPersistedState } from "../../services/storage";

describe("skillTrees progression", () => {
  it("tracks XP, rank, and next recommended skill per branch", () => {
    let unlocked: string[] = [];
    unlocked = toggleSkillNode(unlocked, "push-1");
    unlocked = toggleSkillNode(unlocked, "push-2");
    unlocked = toggleSkillNode(unlocked, "core-1");
    unlocked = toggleSkillNode(unlocked, "invalid-skill");

    expect(unlocked).toEqual(["push-1", "push-2", "core-1"]);

    const summary = getSkillProgressSummary(unlocked);
    expect(summary.unlockedCount).toBe(3);
    expect(summary.totalCount).toBe(20);
    expect(summary.totalXp).toBe(200);
    expect(summary.rankTitle).toBe("Iniciado en Casa");
    expect(summary.nextRecommendedNodes.find((n) => n.branchId === "push")?.id).toBe("push-3");

    expect(getCalisthenicsRank(850)).toBe("Control Corporal");
    expect(getCalisthenicsRank(2500)).toBe("Maestro Calisténico");
  });
});

describe("cloudSync conflict resolution", () => {
  it("prefers newer remote state or remote completed onboarding over fresh local state", () => {
    const localFresh = {
      ...createInitialPersistedState(),
      onboardingCompleted: false,
      updatedAt: "2026-12-13T16:00:00.000Z",
    };
    const remoteCompleted = {
      ...createInitialPersistedState(),
      onboardingCompleted: true,
      updatedAt: "2026-12-12T10:00:00.000Z",
    };

    expect(resolveCloudStateConflict(localFresh, remoteCompleted).winner).toBe("remote");

    const localNewer = {
      ...remoteCompleted,
      updatedAt: "2026-12-13T18:00:00.000Z",
    };
    expect(resolveCloudStateConflict(localNewer, remoteCompleted).winner).toBe("local");
    expect(resolveCloudStateConflict(localNewer, null).winner).toBe("local");
  });
});
