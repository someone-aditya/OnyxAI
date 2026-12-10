# ONYX — Personal AI Desktop Assistant & Intelligence Ecosystem

**Beyond Commands. Beyond Ordinary.**  
Created by **Aditya Singh**.

ONYX is a modular personal AI desktop assistant ecosystem combining an independently deployable official website, a context-isolated Windows Electron desktop application, a real-time Three.js 3D Digital Human Face, deterministic multi-provider AI routing, offline local inference support, and automated GitHub Actions CI/CD pipelines.

---

## 1. Repository Architecture

```text
/
├── shared/                        # Shared package consumed by Website, Desktop & Backend
│   ├── constants/brand.ts         # Official Obsidian/Silver palette, versions, OpenRouter guide
│   ├── types/onyx.ts              # Domain TypeScript contracts
│   ├── ipc/contracts.ts           # Typed Electron IPC channels & OnyxDesktopBridge
│   └── ui/OnyxBrandMark.tsx       # Geometric ONYX emblem & wordmark
├── website/                       # Independently deployable Official 10-Page ONYX Website
│   ├── WebsiteApp.tsx             # 3-zone top navigation shell & footer
│   └── pages/                     # Home, Features, Live Preview, Download, Docs, Creator, Changelog, Support, Auth
├── desktop/                       # Native Windows Electron Application
│   ├── electron/main.ts           # Hardened Electron main process (DPAPI safeStorage, autoUpdater, IPC)
│   ├── electron/preload.ts        # Frozen sandboxed contextBridge preload
│   ├── electron-builder.yml       # Windows NSIS (.exe), macOS (.dmg), Linux (AppImage) packaging config
│   ├── package.json               # Standalone desktop Electron manifest
│   └── renderer/                  # Split-screen Conversation Centre, 3D Digital Human Face & 16-section Control Centre
├── backend/                       # Modular Node.js / Express Service Layer
│   ├── services/aiService.ts      # Server-side @google/genai SSE streaming & local Ollama/LM Studio probes
│   ├── services/systemService.ts  # Real OS CPU, RAM, filesystem & network telemetry
│   ├── storage/localDb.ts         # Atomic local persistence, user-approved memory, snapshots & Recovery Centre
│   └── routes/api.ts              # REST + SSE API endpoints
├── .github/workflows/             # Central GitHub CI/CD & Publishing Pipelines
│   ├── website-ci-cd.yml          # Ordinary sync: lint, tests & independent website deployment artifact
│   └── desktop-release.yml        # Tag/approval-gated Windows NSIS installer & electron-updater build
├── scripts/run-tests.ts           # Automated functional & security verification suite
└── server.ts                      # Full-stack Express + Vite server entry point (Port 3000)
```

---

## 2. Entry Points & Independent Build Targets

- **Full-Stack Unified Dev Server (Google AI Studio & Local Dev):** `server.ts` + `index.html` → `src/main.tsx` → `src/App.tsx`
- **Standalone Website Build:** `npm run build:website` (`VITE_BUILD_TARGET=website`)
- **Standalone Desktop Renderer Build:** `npm run build:desktop-renderer` (`VITE_BUILD_TARGET=desktop`)
- **Native Electron Main Entry:** `desktop/electron/main.ts` (loads `desktop/electron/preload.ts` with `contextIsolation: true` and `sandbox: true`)

---

## AI Provider Error Recovery

Gemini requests retry transient failures before streaming starts (up to three attempts). Provider errors are classified into actionable messages such as model busy (503), rate limited (429), authentication (401/403), invalid model (404), and invalid request (400). ONYX does not silently switch providers or paid models. A failure after streaming has begun is not automatically replayed, to avoid duplicating partial responses or actions.

## Cross-platform Build Targets

Use `npm run build:website` or `npm run build:desktop-renderer`. These commands set `VITE_BUILD_TARGET` through a Node script and work across Windows, macOS and Linux shells. Accepted targets are `website`, `desktop`, and the default `unified` build.

## 3. Local Development & Testing

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add GEMINI_API_KEY in .env (automatically injected in Google AI Studio Secrets)

# 3. Run TypeScript static verification & automated test suite
npm run lint
npm test

# 4. Start full-stack server on http://localhost:3000
npm run dev
```

### Packaging the Windows Desktop `.exe` Installer

```bash
npm run build:desktop-renderer
cd desktop
npm install
npm run pack:win
```

---

## 4. Google AI Studio → GitHub Synchronization & Publishing Workflow

1. **Google AI Studio (Development Environment):** Features are built and verified in AI Studio using `npm run lint`, `npm test`, and `npm run build`.
2. **GitHub (`main` Source of Truth):** Pushing approved commits to `main` triggers `.github/workflows/website-ci-cd.yml`, automatically running tests and building a website artifact. A hosting provider (for example GitHub Pages, Cloudflare Pages or Vercel) must still be configured before the website is publicly deployed.
3. **Approved Windows Release (`v*` Tag):** Creating a signed release tag (for example `git tag v1.0.0-alpha.1 && git push origin v1.0.0-alpha.1`) triggers `.github/workflows/desktop-release.yml` on `windows-latest`, building and publishing `ONYX-Setup-<version>-win-x64.exe` and updater metadata to the configured GitHub Releases repository. Ensure the repository owner/name and release credentials match your actual GitHub repository.

---

## 5. Phase 1 Truthful Status & Next Phase

- **Operational in Phase 1:** Modular monorepo, shared Obsidian design system, all 10 official website pages, Electron context-isolated main/preload shell, real-time Three.js 3D Digital Human Face (9 states + speech-bound jaw motion + software-WebGL pacing + 2D fallback), server-side Gemini 4 streaming + multimodal image/file analysis, Web Speech STT/TTS with instant interrupt, truthful OS hardware telemetry, user-approved long-term memory, versioned snapshots, Recovery Centre, optional scrypt-authenticated local accounts, and GitHub Actions CI/CD workflows.
- **Next Scheduled Phase:** **Phase 2 — Intelligence** (Full OpenRouter Windows DPAPI vault binding, custom HTTPS model adapter execution, smart latency/cost router, and token/cost telemetry dashboard).
