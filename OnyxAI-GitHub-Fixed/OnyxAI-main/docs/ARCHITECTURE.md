# ONYX System Architecture Reference

## 1. Guiding Principles
1. **Strict Separation of Surfaces:** The Official ONYX Website (`/website`) and the Windows Desktop Application (`/desktop`) share brand identity and TypeScript contracts (`/shared`), yet build and deploy independently.
2. **Zero Covert Telemetry or Secret Leakage:** API credentials reside exclusively in server environment variables (`GEMINI_API_KEY`) or Electron `safeStorage` (Windows DPAPI). No client component imports `@google/genai` or reads raw secrets.
3. **Hardware-Inclusive 3D Presence:** `DigitalHumanFace.tsx` detects software WebGL drivers (`SwiftShader`, `llvmpipe`, `Basic Render`) to pace frames via `gl.fenceSync` and provides an automatic 2D vector presence fallback if WebGL is unavailable.

## 2. Electron Security Boundary
- `contextIsolation: true`
- `sandbox: true`
- `nodeIntegration: false`
- `preload.ts` exposes a frozen `window.onyxDesktop` object over typed channels in `shared/ipc/contracts.ts`.
- Native Windows actions (such as creating project folders or opening Explorer) check `PermissionPolicy` and require explicit user confirmation before executing.

## 3. Independent Versioning & Release Channels
- Website Version (`1.0.0`), Desktop Version (`1.0.0-alpha.1`), Backend Version (`1.0.0`), and Cloud Config Version (`2026.12.1`) evolve independently so web copy or remote configuration updates never force a desktop binary reinstall.
- `desktop/electron-builder.yml` sets `deleteAppDataOnUninstall: false` and `allowDowngrade: false`, ensuring user conversations, memories, and encrypted credentials remain untouched across updates.
