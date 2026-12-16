// App-wide switches for work that is built but not shipping yet.

// The first-sign-in camera walkthrough is built and its files/tests/migration
// stay in place, but the auto-start is vaulted until the decision is made.
export const ENABLE_CAMERA_ANIMATION = false; // Vaulted: decision pending.

// The in-app receipt camera (components/camera/ReceiptCamera.tsx), a
// getUserMedia full-screen capture screen. Default OFF: with the env var unset
// the composer camera button keeps using the OS photo input exactly as before,
// and the camera chunk is never requested. Inlined at build time, so turning it
// on is an env var plus a redeploy — never a runtime lookup.
export const IN_APP_CAMERA = process.env.NEXT_PUBLIC_IN_APP_CAMERA === 'true';

// AI Smart: the tool loop behind POST /api/ask (and /api/route, /api/ai/confirm,
// /api/ask/*). Two gates, both required, so nothing turns on by accident — a
// build-time public flag (the same inlining as IN_APP_CAMERA above) and a
// server-side deployment check. The founder approved AI Smart for production on
// Nov 15 2026, but the deployment check stayed preview-only, so production kept
// answering 404 with the flag on (found Dec 15 2026). Local development and an
// unset VERCEL_ENV stay off. A preview pointed at the production database is
// still refused by aiEnvRefusal (lib/tools/env-guard.ts).
export const AI_TOOLS = process.env.NEXT_PUBLIC_AI_TOOLS === 'true';

// Tiers (TIERS-SPEC.md): the Pro / Plus plans and their gates. Phase 1 only
// computes entitlements — nothing is gated yet, so this is off everywhere.
// Exactly 'true' turns it on (the same inlining as IN_APP_CAMERA above); an
// unset, empty or '1' value stays off.
export const NEXT_PUBLIC_TIERS = process.env.NEXT_PUBLIC_TIERS === 'true';

/** Vercel preview and production only; local dev and an unset env stay off (fails closed). */
export function aiToolsForEnv(vercelEnv: string | undefined): boolean {
  return vercelEnv === 'preview' || vercelEnv === 'production';
}

/**
 * Bank tracking (mock phase 1: review stack, bank accounts, Expenses and
 * Books). SPEC.txt keeps it behind a flag and off in production. VERCEL_ENV is
 * read on the server in (app)/layout.tsx and passed down as a prop — the same
 * pattern as subscriptionsEnabled. Fails closed: only a Vercel *preview* build
 * turns the screens on, so production, local development and a missing or empty
 * VERCEL_ENV all stay dark. Pure, so it is unit-testable.
 */
export function bankTrackingForEnv(vercelEnv: string | undefined): boolean {
  return vercelEnv === 'preview';
}
