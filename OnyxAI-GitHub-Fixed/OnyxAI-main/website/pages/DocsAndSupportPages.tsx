import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import {
  ONYX_BRAND,
  OPENROUTER_GUIDE_STEPS,
  OPENROUTER_OFFICIAL_LINKS,
} from '../../shared/constants/brand.ts';

interface DocsAndSupportPagesProps {
  route: 'docs' | 'changelog' | 'support';
}

export const DocsAndSupportPages: React.FC<DocsAndSupportPagesProps> = ({ route }) => {
  const [docTab, setDocTab] = useState<'architecture' | 'openrouter' | 'cicd' | 'roadmap'>('architecture');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportCategory, setSupportCategory] = useState('Provider Setup');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportResult, setSupportResult] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSupportResult(null);
    const res = await fetch('/api/support/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: supportEmail,
        category: supportCategory,
        message: supportMessage,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSupportResult({ ok: false, text: data.error || 'Validation failed.' });
      return;
    }
    setSupportResult({
      ok: true,
      text: `Support request logged locally (Reference: ${data.ticket.id}).`,
    });
    setSupportEmail('');
    setSupportMessage('');
  };

  if (route === 'docs') {
    return (
      <div className="max-w-7xl mx-auto px-6 py-14 space-y-10">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-mono text-[#38BDF8]">Technical Reference</div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#E4E7EC]">
            ONYX Architecture & Setup Documentation
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Modular system design, provider connection tutorials, GitHub CI/CD workflows, and Phase 1–8 execution roadmap.
          </p>
        </div>

        {/* Clean Segmented Filter Tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0F1014] border border-[#262A33]">
          {(
            [
              ['architecture', 'System Architecture'],
              ['openrouter', 'OpenRouter & Local AI Guide'],
              ['cicd', 'AI Studio → GitHub CI/CD'],
              ['roadmap', '8-Phase Build Status'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setDocTab(id)}
              className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                docTab === id
                  ? 'bg-[#171A20] text-[#E4E7EC] border border-[#262A33]'
                  : 'text-[#94A3B8] hover:text-[#E2E8F0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {docTab === 'architecture' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
            <div className="p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-3">
              <h2 className="text-base font-display font-semibold text-[#E4E7EC]">
                Repository Module Boundaries
              </h2>
              <pre className="p-4 rounded-lg bg-[#060709] border border-[#262A33] font-mono text-[#E2E8F0] overflow-x-auto leading-relaxed">
{`/shared        -> Brand tokens, TypeScript contracts, IPC channels, UI marks
/website       -> Official 10-page ONYX Website (independently buildable)
/desktop       -> Windows Electron Main, Sandboxed Preload, 3D Renderer
/backend       -> Express API, Server-side @google/genai, Local DB, Telemetry
/.github       -> Automated Website CI/CD & Approval-Gated Desktop Releases
/scripts       -> Automated Functional & Security Verification Suite`}
              </pre>
            </div>

            <div className="p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-3 text-[#94A3B8] leading-relaxed">
              <h2 className="text-base font-display font-semibold text-[#E4E7EC]">
                Security & Context Isolation Model
              </h2>
              <p>
                • <strong className="text-[#E2E8F0]">Electron Process Hardening:</strong> `contextIsolation: true`, `sandbox: true`, and `nodeIntegration: false` are strictly enforced in `desktop/electron/main.ts`.
              </p>
              <p>
                • <strong className="text-[#E2E8F0]">Zero Exposed Keys:</strong> Server-side `@google/genai` executes exclusively on the backend (`backend/services/aiService.ts`), while desktop provider credentials encrypt through OS-native `safeStorage` (Windows DPAPI).
              </p>
              <p>
                • <strong className="text-[#E2E8F0]">Independent Build Targets:</strong> `npm run build:website` compiles a standalone web deployment bundle, whereas `desktop/electron-builder.yml` packages the standalone offline-capable Windows application.
              </p>
            </div>
          </div>
        )}

        {docTab === 'openrouter' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
            <div className="lg:col-span-7 p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-4">
              <h2 className="text-base font-display font-semibold text-[#E4E7EC]">
                9-Step OpenRouter Configuration Guide
              </h2>
              <ol className="space-y-2.5">
                {OPENROUTER_GUIDE_STEPS.map((s) => (
                  <li key={s.step} className="p-3 rounded bg-[#060709] border border-[#262A33]">
                    <div className="font-semibold text-[#E4E7EC]">
                      {s.step}. {s.title}
                    </div>
                    <div className="text-[#94A3B8] mt-0.5">{s.detail}</div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-3">
                <h3 className="text-sm font-display font-semibold text-[#E4E7EC]">
                  Official OpenRouter Endpoints
                </h3>
                {OPENROUTER_OFFICIAL_LINKS.map((l) => (
                  <div key={l.url} className="flex flex-col gap-0.5">
                    <span className="text-[#94A3B8]">{l.label}</span>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[#38BDF8] hover:underline"
                    >
                      {l.url}
                    </a>
                  </div>
                ))}
                <p className="text-amber-300 pt-2">
                  Note: Free models on OpenRouter are subject to rate limits, queue availability, and usage caps. ONYX never promises unlimited free API access.
                </p>
              </div>

              <div className="p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-2 text-[#94A3B8]">
                <h3 className="text-sm font-display font-semibold text-[#E4E7EC]">
                  Offline Local Inference (Ollama & LM Studio)
                </h3>
                <p>Run `ollama serve` on `127.0.0.1:11434` or LM Studio Server on `127.0.0.1:1234` for 100% offline local conversations without an account or internet connection.</p>
              </div>
            </div>
          </div>
        )}

        {docTab === 'cicd' && (
          <div className="p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-4 text-xs text-[#94A3B8] leading-relaxed">
            <h2 className="text-base font-display font-semibold text-[#E4E7EC]">
              Google AI Studio → GitHub Central Publishing Workflow
            </h2>
            <p>
              1. <strong className="text-[#E2E8F0]">Develop in Google AI Studio:</strong> Edit shared components, website pages, or desktop renderer features in AI Studio and run `npm test` + `npm run lint`.
            </p>
            <p>
              2. <strong className="text-[#E2E8F0]">Synchronize to GitHub (`main` branch):</strong> Ordinary code sync triggers `.github/workflows/website-ci-cd.yml` which installs dependencies, runs tests, verifies TypeScript types, builds the website, and deploys website artifacts — without publishing unfinished desktop installers.
            </p>
            <p>
              3. <strong className="text-[#E2E8F0]">Approved Desktop Release (`v*` tag or manual approval):</strong> Creating an approved version tag triggers `.github/workflows/desktop-release.yml` on `windows-latest`, packaging the NSIS `.exe` installer and `latest.yml` SHA-512 checksums for `electron-updater`.
            </p>
          </div>
        )}

        {docTab === 'roadmap' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {[
              ['Phase 1 — Foundation', 'Active & Verified', 'Monorepo architecture, shared obsidian design system, 10-page website, Electron main/preload shell, 3D Digital Human Face, server-side Gemini streaming, local DB, CI/CD workflows.'],
              ['Phase 2 — Intelligence', 'Next Phase', 'Full OpenRouter DPAPI key binding, custom HTTPS model adapters, smart latency/cost router, and usage analytics ledger.'],
              ['Phase 3 — Human Interaction', 'Foundation Live · Expanding', 'Wake-word engine, neural streaming TTS voices, and Web Audio acoustic VAD refinement.'],
              ['Phase 4 — Desktop Intelligence', 'IPC Contract Ready', 'Expanded Windows process control, active window vision capture (`desktopCapturer`), and multi-step Desktop Autopilot queue.'],
              ['Phase 5 — Creator Studio', 'Planned', 'Embedded live code editor, project scaffolding, terminal sandbox, and cross-platform app packager.'],
              ['Phase 6 — Ecosystem', 'Local Foundation Live', 'Cloud cross-device delta sync and signed third-party plugin sandbox runtime.'],
              ['Phase 7 — Publishing Infrastructure', 'Workflows Configured', 'Live GitHub Actions webhook telemetry inside Developer Control Centre and staged beta rollout percentages.'],
              ['Phase 8 — Testing & Release', 'Initial Suite Active', 'End-to-end Windows hardware certification, code-signing certificate integration, and public v1.0 GA installer.'],
            ].map(([title, status, detail]) => (
              <div key={title} className="p-5 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-display font-semibold text-sm text-[#E4E7EC]">{title}</span>
                  <span className="font-mono text-[#38BDF8]">{status}</span>
                </div>
                <p className="text-[#94A3B8] leading-relaxed">{detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (route === 'changelog') {
    return (
      <div className="max-w-5xl mx-auto px-6 py-14 space-y-10">
        <div className="space-y-2">
          <div className="text-xs font-mono text-[#38BDF8]">Independent Version Ledger</div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#E4E7EC]">
            ONYX Release Changelog
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Website, Desktop, Backend, and Remote Configuration versions are tracked independently so website updates never force unnecessary desktop reinstalls.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono text-xs">
          <div className="p-4 rounded-xl bg-[#0F1014] border border-[#262A33]">
            <div className="text-[#94A3B8]">Website</div>
            <div className="text-base text-[#E4E7EC] mt-1">v{ONYX_BRAND.versions.website}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#0F1014] border border-[#262A33]">
            <div className="text-[#94A3B8]">Windows Desktop</div>
            <div className="text-base text-[#38BDF8] mt-1">v{ONYX_BRAND.versions.desktop}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#0F1014] border border-[#262A33]">
            <div className="text-[#94A3B8]">Backend Service</div>
            <div className="text-base text-[#E4E7EC] mt-1">v{ONYX_BRAND.versions.backend}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#0F1014] border border-[#262A33]">
            <div className="text-[#94A3B8]">Cloud Config</div>
            <div className="text-base text-[#E4E7EC] mt-1">{ONYX_BRAND.versions.cloudConfig}</div>
          </div>
        </div>

        <div className="p-6 sm:p-8 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262A33] pb-4">
            <h2 className="text-lg font-display font-semibold text-[#E4E7EC]">
              Phase 1 Foundation Release ({ONYX_BRAND.versions.releaseDate})
            </h2>
            <span className="text-xs font-mono text-[#38BDF8]">Channel: Foundation Alpha</span>
          </div>
          <ul className="space-y-2 text-sm text-[#94A3B8]">
            <li>• Established modular monorepo architecture across `/shared`, `/website`, `/desktop`, and `/backend`.</li>
            <li>• Built real-time Three.js 3D Digital Human Face with sculpted human facial proportions, 9 operational states, speech-bound jaw deformation, software-WebGL frame pacing, and 2D vector fallback.</li>
            <li>• Implemented Conversation Centre with server-side `@google/genai` streaming, multimodal attachment support, explicit Web Speech STT/TTS controls, and Recovery Centre soft-delete restoration.</li>
            <li>• Created 16-section ONYX Control Centre with truthful OS hardware telemetry, beginner-friendly provider guides, user-approved memory controls, and versioned snapshots.</li>
            <li>• Configured Electron context-isolated main/preload shell (`electron-builder.yml`) and separate GitHub Actions Website CI/CD & Desktop Release pipelines.</li>
          </ul>
        </div>
      </div>
    );
  }

  // Support Page
  return (
    <div className="max-w-6xl mx-auto px-6 py-14 space-y-12">
      <div className="space-y-2 max-w-2xl">
        <div className="text-xs font-mono text-[#38BDF8]">Diagnostics & Assistance</div>
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#E4E7EC]">
          ONYX Support & Troubleshooting
        </h1>
        <p className="text-sm text-[#94A3B8]">
          Common solutions for provider setup, offline Ollama connections, and WebGL display drivers, plus direct issue logging.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-4 text-xs">
          {[
            {
              q: 'Gemini reports "Server secret GEMINI_API_KEY not detected"',
              a: 'Attach your Gemini key inside Google AI Studio (Settings -> Secrets) or set GEMINI_API_KEY in your local .env file, then run Test Connection inside Control Centre -> AI Providers.',
            },
            {
              q: 'Local Ollama shows unreachable on 127.0.0.1:11434',
              a: 'Install Ollama locally, run `ollama serve`, pull at least one model (`ollama pull llama3.2`), and re-run Test Connection. No internet or ONYX account is needed.',
            },
            {
              q: '3D Digital Human Face switches to 2D Vector Presence',
              a: 'ONYX automatically activates its 2D vector fallback if hardware WebGL is disabled in your browser or Windows display driver, keeping the assistant 100% functional on any PC.',
            },
          ].map((faq) => (
            <div key={faq.q} className="p-5 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-1.5">
              <h2 className="text-sm font-display font-semibold text-[#E4E7EC]">{faq.q}</h2>
              <p className="text-[#94A3B8] leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSupportSubmit}
          className="lg:col-span-6 p-6 sm:p-8 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-4 text-xs"
        >
          <h2 className="text-base font-display font-semibold text-[#E4E7EC]">
            Submit Technical Support Log
          </h2>

          <div>
            <label className="block text-[#94A3B8] mb-1.5">Your Email Address</label>
            <input
              type="email"
              required
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              placeholder="engineer@domain.com"
              className="w-full px-3.5 py-2.5 rounded-md bg-[#060709] border border-[#262A33] text-[#E2E8F0] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <label className="block text-[#94A3B8] mb-1.5">Subsystem Category</label>
            <select
              value={supportCategory}
              onChange={(e) => setSupportCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-md bg-[#060709] border border-[#262A33] text-[#E2E8F0]"
            >
              <option value="Provider Setup">AI Provider & Model Routing</option>
              <option value="Windows Desktop">Windows Electron Desktop App</option>
              <option value="Voice & 3D Face">Voice & 3D Digital Human Face</option>
              <option value="Accounts & Backups">Optional Account & Snapshots</option>
            </select>
          </div>

          <div>
            <label className="block text-[#94A3B8] mb-1.5">Diagnostic Description</label>
            <textarea
              rows={4}
              required
              value={supportMessage}
              onChange={(e) => setSupportMessage(e.target.value)}
              placeholder="Describe the exact behavior or error message..."
              className="w-full px-3.5 py-2.5 rounded-md bg-[#060709] border border-[#262A33] text-[#E2E8F0] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          {supportResult && (
            <div
              className={`p-3 rounded-md border flex items-center gap-2 ${
                supportResult.ok
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              {supportResult.ok && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>{supportResult.text}</span>
            </div>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E4E7EC] text-[#060709] font-semibold hover:bg-white transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Support Request</span>
          </button>
        </form>
      </div>
    </div>
  );
};
