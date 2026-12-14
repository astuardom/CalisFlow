import { describe, expect, it } from "vitest";
import { API_BASE } from "../../data/constants";
import { MAX_BACKUP_BYTES, parseImportedBackup } from "../../services/backup";
import { escapeIcsText } from "../../services/calendarExport";
import { resolveCloudStateConflict } from "../../services/cloudSync";
import { buildMediaCandidates, isSafeHttpsUrl } from "../../services/mediaFallback";
import { createInitialPersistedState, sanitizePersistedEnvelope } from "../../services/storage";
import { isForbiddenPrivateSupabaseKey } from "../../services/supabaseClient";

describe("security hardening regressions", () => {
  it("prevents cross-account overwrite when a different user signs in on a shared device", () => {
    const userALocal = {
      ...createInitialPersistedState(),
      onboardingCompleted: true,
      updatedAt: "2026-12-13T20:00:00.000Z",
    };

    const forNewUserB = resolveCloudStateConflict(userALocal, null, {
      localOwnerUserId: "user-a-uuid",
      targetUserId: "user-b-uuid",
    });
    expect(forNewUserB.winner).toBe("reset");
    expect(forNewUserB.state.onboardingCompleted).toBe(false);

    const userBRemote = {
      ...createInitialPersistedState(),
      onboardingCompleted: true,
      updatedAt: "2026-12-10T10:00:00.000Z",
    };
    const forExistingUserB = resolveCloudStateConflict(userALocal, userBRemote, {
      localOwnerUserId: "user-a-uuid",
      targetUserId: "user-b-uuid",
    });
    expect(forExistingUserB.winner).toBe("remote");
  });

  it("enforces strict origin allowlist and rejects path traversal in media URLs", () => {
    expect(isSafeHttpsUrl(`${API_BASE}/pectorals/push-up.gif`)).toBe(true);
    expect(isSafeHttpsUrl("https://evil.example.com/tracker.gif")).toBe(false);
    expect(isSafeHttpsUrl("javascript:alert(1)")).toBe(false);

    const maliciousCandidates = buildMediaCandidates({
      gifUrl: "https://attacker.tld/a.gif",
      file: "../../other-org/repo/secret.gif",
    });
    expect(maliciousCandidates).toEqual([]);

    const encodedTraversal = buildMediaCandidates({
      gifUrl: "",
      file: "pectorals/%2e%2e/secret.gif",
    });
    expect(encodedTraversal).toEqual([]);
  });

  it("rejects oversized backups, arrays, and strips prototype-pollution keys", () => {
    const huge = "x".repeat(MAX_BACKUP_BYTES + 10);
    expect(parseImportedBackup(huge)).toBeNull();
    expect(parseImportedBackup("[]")).toBeNull();

    const payload = JSON.stringify({
      __proto__: { polluted: true },
      profile: { age: 30 },
    });
    const parsed = parseImportedBackup(payload);
    expect(parsed).not.toBeNull();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("detects accidental secret or service_role Supabase keys", () => {
    expect(isForbiddenPrivateSupabaseKey("sb_secret_123456")).toBe(true);
    expect(isForbiddenPrivateSupabaseKey("sb_publishable_kwx8bQoJOhhm")).toBe(false);

    // Fake JWT with role: service_role
    const header = btoa(JSON.stringify({ alg: "HS256" }));
    const body = btoa(JSON.stringify({ role: "service_role" }));
    expect(isForbiddenPrivateSupabaseKey(`${header}.${body}.sig`)).toBe(true);
  });

  it("escapes CRLF and special RFC 5545 characters in .ics text", () => {
    const escaped = escapeIcsText("Hola\r\nATTACH:https://evil.test;a,b");
    expect(escaped).not.toContain("\r");
    expect(escaped).not.toContain("\n");
    expect(escaped).toContain("\\;");
    expect(escaped).toContain("\\,");
  });

  it("sanitizes invalid updatedAt timestamps and caps swappedExercises cardinality", () => {
    const manySwaps = Object.fromEntries(
      Array.from({ length: 300 }, (_, i) => [`1-0-${i}`, `ex-${i}`])
    );
    const sanitized = sanitizePersistedEnvelope({
      updatedAt: "not-a-valid-date",
      profile: {},
      swappedExercises: manySwaps,
    });
    expect(Number.isNaN(Date.parse(sanitized.updatedAt))).toBe(false);
    expect(Object.keys(sanitized.swappedExercises).length).toBeLessThanOrEqual(200);
  });
});
