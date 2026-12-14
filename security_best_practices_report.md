# Security Best Practices Report — CalisFlow

## Executive Summary

Static security audit and dependency review performed across `src/`, `public/`, `supabase/schema.sql`, `vercel.json`, `index.html`, and Git history.

- **Critical findings:** `0` (no active XSS via `dangerouslySetInnerHTML`/`innerHTML`, no SQL injection, no secrets committed in Git, no production dependency vulnerabilities).
- **Production dependencies (`npm audit --omit=dev`):** `0` vulnerabilities. *(3 advisories exist only in dev-time test tooling: `vitest`, `@vitest/mocker`, `tinypool`.)*
- **High findings:** `4`
- **Medium findings:** `6`
- **Low findings:** `5`

---

## High Severity Findings

### [SEC-01] Cross-account data leakage & overwrite on shared devices after `signOut`
- **Locations:** [useCloudSync.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/hooks/useCloudSync.ts#L51-L62), [useCloudSync.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/hooks/useCloudSync.ts#L194-L201), [cloudSync.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/services/cloudSync.ts#L15-L36), [AuthModal.tsx](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/components/ui/AuthModal.tsx#L212-L218)
- **Impact:** Health/biometric data (weight, injuries, habits, history) remains in `localStorage` after logout and can overwrite another user's cloud account if a second user signs in on the same browser.
- **Fix:** Track the owning `userId` in `localStorage`, offer/default to clearing local state on `signOut()`, and never push local state to a different `targetUser.id`.

### [SEC-02] Cloud sync race conditions (premature auto-push & post-logout rehydration)
- **Locations:** [useCloudSync.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/hooks/useCloudSync.ts#L50-L66), [useCloudSync.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/hooks/useCloudSync.ts#L84-L139)
- **Impact:** On slow mobile networks (>1.8s), the debounced auto-push can overwrite newer cloud state before initial `fetchCloudState` finishes, or an in-flight fetch can apply remote state after `signOut()`.
- **Fix:** Gate auto-push until initial sync finishes for `user.id`, track a `syncEpochRef` invalidated on auth change/logout, and rely solely on `onAuthStateChange` (`INITIAL_SESSION`).

### [SEC-03] Missing `Content-Security-Policy` (CSP), `Permissions-Policy`, and `COOP` headers
- **Locations:** [vercel.json](file:///c:/Users/Equipo/Documents/Git/CalisFlow/vercel.json#L28-L34), [offline.html](file:///c:/Users/Equipo/Documents/Git/CalisFlow/public/offline.html#L77)
- **Impact:** Without a CSP restricting `script-src` and `connect-src`, any future injection bug could read Supabase tokens from `localStorage` and exfiltrate user data.
- **Fix:** Add `Content-Security-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, and `X-Frame-Options: DENY` in `vercel.json`, and remove inline `onclick` in `public/offline.html`.

### [SEC-04] Unbounded `jsonb` payload and missing explicit `REVOKE`/`GRANT` in Supabase SQL
- **Locations:** [schema.sql](file:///c:/Users/Equipo/Documents/Git/CalisFlow/supabase/schema.sql#L4-L10), [schema.sql](file:///c:/Users/Equipo/Documents/Git/CalisFlow/supabase/schema.sql#L34-L56)
- **Impact:** Any authenticated user can POST arbitrarily large JSONB documents directly to PostgREST, risking storage/egress quota exhaustion, and explicit role privileges (`REVOKE` from `anon`/`public`, `GRANT` to `authenticated`) should be enforced in DDL.
- **Fix:** Add `CHECK` constraints (`jsonb_typeof(state) = 'object'`, `octet_length(state::text) <= 131072`, `schema_version between 1 and 10`) plus explicit `REVOKE ALL ... FROM public, anon` and `GRANT SELECT, INSERT, UPDATE, DELETE ... TO authenticated`.

---

## Medium Severity Findings

### [SEC-05] Potential Open Redirect in Service Worker `notificationclick`
- **Location:** [sw.js](file:///c:/Users/Equipo/Documents/Git/CalisFlow/public/sw.js#L53-L75)
- **Fix:** Validate `new URL(targetUrl, self.location.origin).origin === self.location.origin` before calling `clients.openWindow()`.

### [SEC-06] Opaque cross-origin caching & broad CDN allowlist in Service Worker
- **Locations:** [sw.js](file:///c:/Users/Equipo/Documents/Git/CalisFlow/public/sw.js#L18-L25), [sw.js](file:///c:/Users/Equipo/Documents/Git/CalisFlow/public/sw.js#L108-L166)
- **Fix:** Use `crossOrigin="anonymous"` on GIF `<img>` elements, cache only `response.ok` (drop `response.type === "opaque"`), scope CDN allowlist to the exact repo path prefix, and bypass SW caching for `/api/*` or `Authorization` headers.

### [SEC-07] Loose external URL allowlist, encoded path traversal on `exercise.file`, and mutable catalog tag
- **Locations:** [mediaFallback.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/services/mediaFallback.ts#L4-L29), [exerciseCatalog.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/services/exerciseCatalog.ts#L101-L115), [constants.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/data/constants.ts#L1-L3)
- **Fix:** Allowlist only the expected CDN origins/repo path in `isSafeHttpsUrl`, validate `exercise.file` with a strict regex (`/^[a-zA-Z0-9/_-]+\.(?:gif|webp|png|jpe?g)$/i`), and re-sanitize cached exercises in `readCachedCatalog`.

### [SEC-08] Missing size/cardinality limits on JSON backup import and `storage.ts` collections
- **Locations:** [ProgressView.tsx](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/features/progress/ProgressView.tsx#L168-L185), [backup.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/services/backup.ts#L29-L39), [storage.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/services/storage.ts#L179-L325)
- **Fix:** Reject backup files > 256 KB, reject arrays in `parseImportedBackup`, strip `__proto__`/`constructor`/`prototype` via reviver, validate ISO dates in `updatedAt`, and cap array/object sizes (`swappedExercises`, `completedSessions`, `sessionDates`, `hydration` days).

### [SEC-09] Mutable `search_path` in Postgres trigger function and missing `DELETE` RLS policy
- **Locations:** [schema.sql](file:///c:/Users/Equipo/Documents/Git/CalisFlow/supabase/schema.sql#L17-L25), [schema.sql](file:///c:/Users/Equipo/Documents/Git/CalisFlow/supabase/schema.sql#L34-L56)
- **Fix:** Add `set search_path = ''` to `set_calisflow_updated_at()`, use `(select auth.uid()) = user_id` in policies, and add a `FOR DELETE` policy for user data deletion.

### [SEC-10] Auth hardening (`flowType: "pkce"`, password minimum 8 chars, form validation in `CloudSyncCard`, error state in `AuthModal`)
- **Locations:** [supabaseClient.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/services/supabaseClient.ts#L33-L39), [CloudSyncCard.tsx](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/components/ui/CloudSyncCard.tsx#L199-L228), [AuthModal.tsx](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/components/ui/AuthModal.tsx#L78-L194)
- **Fix:** Explicitly set `flowType: "pkce"`, require ≥8-char passwords, validate before signup in `CloudSyncCard`, persist `displayName` only after `res.ok`, and render `cloud.status === "error"` visibly in `AuthModal`.

---

## Low Severity Findings

- **[SEC-11]** Map raw Supabase error messages to generic Spanish user messages and hide internal env-var instructions behind `import.meta.env.DEV` ([useCloudSync.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/hooks/useCloudSync.ts#L70), [AuthModal.tsx](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/components/ui/AuthModal.tsx#L154-L159)).
- **[SEC-12]** Add RFC 5545 text escaping / CRLF stripping in [calendarExport.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/services/calendarExport.ts#L19-L108) for defense in depth.
- **[SEC-13]** Guard against accidentally configuring a `sb_secret_` or `service_role` key in [supabaseClient.ts](file:///c:/Users/Equipo/Documents/Git/CalisFlow/src/services/supabaseClient.ts#L10-L26).
- **[SEC-14]** Expand [.gitignore](file:///c:/Users/Equipo/Documents/Git/CalisFlow/.gitignore) with `.vercel`, `.supabase/`, `*.pem`, `*.key` and consider removing `legacy/` from the deployment repo.
- **[SEC-15]** Tighten `X-Frame-Options` from `SAMEORIGIN` to `DENY` in [vercel.json](file:///c:/Users/Equipo/Documents/Git/CalisFlow/vercel.json#L32).
