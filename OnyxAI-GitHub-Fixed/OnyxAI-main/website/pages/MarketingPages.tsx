import React, { useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Download,
  ExternalLink,
  HardDrive,
  Laptop,
  Lock,
  Mic,
  Monitor,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { DigitalHumanFace } from '../../desktop/renderer/components/DigitalHumanFace.tsx';
import { ONYX_BRAND } from '../../shared/constants/brand.ts';
import type { FaceCustomization, FaceState, WebsiteRoute } from '../../shared/types/onyx.ts';

const DEFAULT_PREVIEW_FACE: FaceCustomization = {
  faceColor: '#E2E8F0',
  eyeColor: '#38BDF8',
  particleDensity: 'balanced',
  animationIntensity: 1.0,
  wireframeOpacity: 0.36,
  faceScale: 1.02,
  visualEffects: true,
};

interface MarketingPagesProps {
  route: 'home' | 'features' | 'live-preview' | 'download' | 'creator';
  onNavigate: (route: WebsiteRoute) => void;
  onLaunchDesktopWorkspace: () => void;
}

export const MarketingPages: React.FC<MarketingPagesProps> = ({
  route,
  onNavigate,
  onLaunchDesktopWorkspace,
}) => {
  const [previewState, setPreviewState] = useState<FaceState>('idle');
  const [previewCustomization, setPreviewCustomization] =
    useState<FaceCustomization>(DEFAULT_PREVIEW_FACE);
  const [demoSpeechAmp, setDemoSpeechAmp] = useState<number>(0);

  const triggerPreviewState = (next: FaceState) => {
    setPreviewState(next);
    if (next === 'speaking') {
      setDemoSpeechAmp(0.68);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(
          'ONYX Digital Human Face online. Beyond Commands. Beyond Ordinary.',
        );
        utt.rate = 1.0;
        utt.pitch = 0.96;
        utt.onboundary = () => {
          setDemoSpeechAmp(0.35 + Math.random() * 0.55);
        };
        utt.onend = () => {
          setDemoSpeechAmp(0);
          setPreviewState('idle');
        };
        window.speechSynthesis.speak(utt);
      }
    } else {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setDemoSpeechAmp(0);
    }
  };

  if (route === 'home') {
    return (
      <div className="space-y-24 pb-20">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-12 lg:pt-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-xs text-[#94A3B8] tracking-wide">
                <span>Personal AI Desktop Intelligence</span>
                <span className="mx-2">·</span>
                <span>Windows & Local-First Ecosystem</span>
                <span className="mx-2">·</span>
                <span>Created by {ONYX_BRAND.creator}</span>
              </div>

              <h1
                className="font-display font-bold text-[#E4E7EC] tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.85rem)', textWrap: 'balance' }}
              >
                {ONYX_BRAND.tagline}
              </h1>

              <p className="text-base text-[#94A3B8] leading-relaxed max-w-xl">
                ONYX unites a sculptural 3D digital human presence, deterministic multi-provider intelligence routing, permission-gated Windows automation, and offline local inference inside an obsidian-grade workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={onLaunchDesktopWorkspace}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#E4E7EC] text-[#060709] font-semibold text-sm hover:bg-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open Live ONYX Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('download')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0F1014] border border-[#262A33] text-[#E2E8F0] hover:border-[#38BDF8]/60 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4 text-[#38BDF8]" />
                  <span>Windows Desktop Release</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-[430px] rounded-xl border border-[#262A33] bg-[#0F1014] overflow-hidden flex flex-col">
              <div className="flex-1 min-h-[370px]">
                <DigitalHumanFace
                  state={previewState}
                  speechAmplitude={demoSpeechAmp}
                  customization={previewCustomization}
                  interactiveControls={false}
                />
              </div>
              <div className="px-4 py-3 border-t border-[#262A33] bg-[#060709] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#94A3B8]">Interactive 3D Presence State:</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['idle', 'listening', 'thinking', 'speaking', 'private'] as FaceState[]).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => triggerPreviewState(st)}
                        className={`px-2.5 py-1 rounded text-xs capitalize transition-colors whitespace-nowrap shrink-0 ${
                          previewState === st
                            ? 'bg-[#38BDF8] text-[#060709] font-semibold'
                            : 'bg-[#171A20] text-[#E2E8F0] hover:bg-[#262A33]'
                        }`}
                      >
                        {st}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Architectural Proof Strip */}
          <div className="mt-10 pt-8 border-t border-[#262A33] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="text-2xl font-display font-semibold text-[#E4E7EC] tabular-nums">
                5 Providers
              </div>
              <div className="text-xs text-[#94A3B8] mt-1">
                Gemini, OpenRouter, Custom HTTPS, Ollama & LM Studio offline adapters
              </div>
            </div>
            <div>
              <div className="text-2xl font-display font-semibold text-[#E4E7EC] tabular-nums">
                9 Facial States
              </div>
              <div className="text-xs text-[#94A3B8] mt-1">
                Real-time WebGL neural mesh with hardware-free 2D graceful fallback
              </div>
            </div>
            <div>
              <div className="text-2xl font-display font-semibold text-[#E4E7EC] tabular-nums">
                100% Local-First
              </div>
              <div className="text-xs text-[#94A3B8] mt-1">
                Full offline conversations & memory control with zero mandatory cloud account
              </div>
            </div>
            <div>
              <div className="text-2xl font-display font-semibold text-[#E4E7EC] tabular-nums">
                Context Isolated
              </div>
              <div className="text-xs text-[#94A3B8] mt-1">
                Sandboxed Electron renderer, DPAPI vault & explicit OS permission confirmations
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Asymmetric Bento */}
        <section className="max-w-7xl mx-auto px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2
              className="text-2xl sm:text-3xl font-display font-semibold text-[#E4E7EC]"
              style={{ textWrap: 'balance' }}
            >
              Engineered as a Complete Personal Computing Ecosystem
            </h2>
            <p className="text-sm text-[#94A3B8]">
              Every subsystem in ONYX separates interface aesthetics from strict OS security boundaries and truthful provider routing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2 p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-3">
              <div className="text-xs font-mono text-[#38BDF8]">01. Deterministic Multi-Provider Intelligence</div>
              <h3 className="text-lg font-display font-semibold text-[#E4E7EC]">
                Cloud Scale When Connected. Sovereign Local Models When Offline.
              </h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Route reasoning, multimodal image analysis, and live dialogue through Google Gemini or OpenRouter online, and switch smoothly to local Ollama or LM Studio servers when disconnected — without ever silently rerouting requests to paid APIs.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-3">
              <div className="text-xs font-mono text-[#38BDF8]">02. Sculptural 3D Presence</div>
              <h3 className="text-lg font-display font-semibold text-[#E4E7EC]">
                Speech-Synchronized Human Topology
              </h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Articulated ocular tracking, natural blinking, and real phoneme-bound jaw kinematics optimized for ordinary Windows laptops without a dedicated GPU.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-3">
              <div className="text-xs font-mono text-[#38BDF8]">03. Explicit Voice & Privacy</div>
              <h3 className="text-lg font-display font-semibold text-[#E4E7EC]">
                Instant Interrupt & Whisper Mode
              </h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Support for English, Hindi, and Hinglish cadences with push-to-talk, instant mute, and zero background microphone monitoring.
              </p>
            </div>

            <div className="md:col-span-2 p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-3">
              <div className="text-xs font-mono text-[#38BDF8]">04. Central GitHub CI/CD & Electron Auto-Updater</div>
              <h3 className="text-lg font-display font-semibold text-[#E4E7EC]">
                Independent Website Deploys & Signed Desktop Releases
              </h3>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Synchronize development changes from Google AI Studio to GitHub. GitHub Actions automatically verifies and deploys website updates while gating Windows NSIS installers behind explicit release approvals.
              </p>
            </div>
          </div>
        </section>

        {/* Bottom Conversion Block */}
        <section className="max-w-7xl mx-auto px-6">
          <div className="p-8 sm:p-10 rounded-xl bg-[#0F1014] border border-[#262A33] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl font-display font-semibold text-[#E4E7EC]">
                Experience the ONYX Foundation Today
              </h2>
              <p className="text-sm text-[#94A3B8]">
                Test the live interactive workspace right in your browser or inspect the Windows Electron architecture and documentation.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onLaunchDesktopWorkspace}
                className="px-5 py-2.5 rounded-lg bg-[#E4E7EC] text-[#060709] text-sm font-semibold hover:bg-white whitespace-nowrap shrink-0"
              >
                Launch ONYX Workspace
              </button>
              <button
                type="button"
                onClick={() => onNavigate('docs')}
                className="px-5 py-2.5 rounded-lg bg-[#171A20] border border-[#262A33] text-[#E2E8F0] text-sm font-medium hover:border-[#38BDF8]/60 whitespace-nowrap shrink-0"
              >
                Read Architecture Docs
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (route === 'features') {
    const capabilities = [
      {
        num: '01',
        title: 'Conversation Centre & Multimodal Vision',
        status: 'Operational in Phase 1',
        desc: 'Stream real-time responses, search persistent local conversation history, attach screenshots or code files for visual analysis, and recover deleted sessions from the Recovery Centre.',
        icon: Monitor,
      },
      {
        num: '02',
        title: 'Real-Time 3D Digital Human Face',
        status: 'Operational in Phase 1',
        desc: 'Anatomically sculpted cranial and facial particle-wireframe topology supporting 9 distinct emotional and operational states, software-WebGL pacing, and instant 2D fallback.',
        icon: Cpu,
      },
      {
        num: '03',
        title: 'Explicit Voice & Bilingual Speech',
        status: 'Operational Foundation',
        desc: 'Live speech-to-text transcription, immediate interruption when ONYX is speaking, Whisper Mode, and customizable speed, pitch, formality, and English/Hindi/Hinglish profiles.',
        icon: Mic,
      },
      {
        num: '04',
        title: 'Permission-Gated Windows Control',
        status: 'IPC Core Ready · Expanded in Phase 4',
        desc: 'Sandboxed Electron main-process bridge (`contextIsolation: true`) requiring explicit user approval before creating project folders, opening File Explorer, or launching tools.',
        icon: Laptop,
      },
      {
        num: '05',
        title: 'User-Approved Memory & Versioned Snapshots',
        status: 'Operational in Phase 1',
        desc: 'Review, add, or revoke every fact ONYX remembers. Create instant point-in-time snapshots and restore previous states without mandatory cloud accounts.',
        icon: HardDrive,
      },
      {
        num: '06',
        title: 'Zero-Leakage Credential Security',
        status: 'Operational in Phase 1',
        desc: 'Server-side Gemini SDK execution and Windows DPAPI `safeStorage` encryption ensure API keys never enter frontend bundles, logs, or public GitHub commits.',
        icon: ShieldCheck,
      },
    ];

    return (
      <div className="max-w-7xl mx-auto px-6 py-14 space-y-12">
        <div className="max-w-2xl space-y-3">
          <div className="text-xs text-[#38BDF8] font-mono">System Capabilities</div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#E4E7EC]">
            Built for Real Work, Security, and Sovereign Control
          </h1>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            Transparent engineering status across every ONYX subsystem — distinguishing operational Phase 1 modules from scheduled native expansions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {capabilities.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.num}
                className="p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#38BDF8]">
                    {cap.num}. {cap.status}
                  </span>
                  <Icon className="w-4 h-4 text-[#94A3B8]" />
                </div>
                <h2 className="text-lg font-display font-semibold text-[#E4E7EC]">
                  {cap.title}
                </h2>
                <p className="text-sm text-[#94A3B8] leading-relaxed">{cap.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (route === 'live-preview') {
    return (
      <div className="max-w-7xl mx-auto px-6 py-14 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-mono text-[#38BDF8]">Interactive Product Demonstration</div>
            <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#E4E7EC]">
              Inspect the 3D Digital Human Face & Launch Workspace
            </h1>
            <p className="text-sm text-[#94A3B8]">
              Test real-time facial states, mesh finishes, particle density, and speech synchronization below, or enter the full split-screen ONYX Conversation & Control Centre workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={onLaunchDesktopWorkspace}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#E4E7EC] text-[#060709] text-sm font-semibold hover:bg-white whitespace-nowrap shrink-0"
          >
            <span>Enter Full ONYX Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 h-[520px] rounded-xl border border-[#262A33] bg-[#0F1014] overflow-hidden">
            <DigitalHumanFace
              state={previewState}
              speechAmplitude={demoSpeechAmp}
              customization={previewCustomization}
              onUpdateCustomization={setPreviewCustomization}
            />
          </div>

          <div className="lg:col-span-4 p-6 rounded-xl border border-[#262A33] bg-[#0F1014] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h2 className="text-base font-display font-semibold text-[#E4E7EC]">
                Trigger Real-Time Behavioral States
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    'idle',
                    'listening',
                    'thinking',
                    'speaking',
                    'happy',
                    'serious',
                    'error',
                    'executing',
                    'private',
                  ] as FaceState[]
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => triggerPreviewState(st)}
                    className={`px-3 py-2 rounded-md text-xs capitalize text-left transition-colors ${
                      previewState === st
                        ? 'bg-[#38BDF8] text-[#060709] font-semibold'
                        : 'bg-[#060709] border border-[#262A33] text-[#E2E8F0] hover:border-[#38BDF8]/50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-2 text-xs text-[#94A3B8]">
              <div className="text-[#E4E7EC] font-medium">Hardware Efficiency Note</div>
              <p>
                Automatically detects software WebGL drivers and paces frame synchronization so ordinary Windows laptops stay cool and responsive without a dedicated graphics card.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (route === 'download') {
    return (
      <div className="max-w-7xl mx-auto px-6 py-14 space-y-12">
        <div className="max-w-2xl space-y-3">
          <div className="text-xs font-mono text-[#38BDF8]">Desktop Distribution</div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#E4E7EC]">
            ONYX for Windows Desktop
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Native Electron desktop shell with Windows DPAPI credential isolation, `Alt+Space` global shortcut, and `electron-updater` release channel support.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 p-6 sm:p-8 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#262A33] pb-5">
              <div>
                <h2 className="text-xl font-display font-semibold text-[#E4E7EC]">
                  Windows 10 / 11 (64-bit) NSIS Edition
                </h2>
                <div className="text-xs text-[#94A3B8] mt-1 font-mono tabular-nums">
                  Version {ONYX_BRAND.versions.desktop} · Released {ONYX_BRAND.versions.releaseDate} · Phase 1 Foundation
                </div>
              </div>
              <Lock className="w-6 h-6 text-[#38BDF8]" />
            </div>

            <div className="space-y-3 text-sm text-[#94A3B8]">
              <p className="text-[#E2E8F0] font-medium">
                Truthful Build & Distribution Status (Strict Rule #19 & #20)
              </p>
              <p>
                Per ONYX Release Governance, installers are never fabricated or simulated. The complete Electron main process (`desktop/electron/main.ts`), sandboxed preload (`desktop/electron/preload.ts`), `electron-builder.yml`, and automated GitHub Actions release workflow (`.github/workflows/desktop-release.yml`) are built in this repository.
              </p>
              <p>
                Once synchronized to GitHub and tagged (`git tag v1.0.0-alpha.1`), GitHub Actions compiles and publishes the signed `ONYX-Setup-1.0.0-alpha.1-win-x64.exe` installer and `latest.yml` auto-update manifest.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-2 font-mono text-xs text-[#E2E8F0]">
              <div className="text-[#94A3B8]"># Build Windows .exe Installer Locally or via CI:</div>
              <div>npm run build:desktop-renderer</div>
              <div>cd desktop &amp;&amp; npm install &amp;&amp; npm run pack:win</div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onLaunchDesktopWorkspace}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E4E7EC] text-[#060709] text-xs font-semibold hover:bg-white whitespace-nowrap shrink-0"
              >
                <Terminal className="w-4 h-4" />
                <span>Try Interactive Web Workspace Now</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('changelog')}
                className="px-4 py-2.5 rounded-lg bg-[#171A20] border border-[#262A33] text-xs text-[#E2E8F0] hover:border-[#38BDF8]/50 whitespace-nowrap shrink-0"
              >
                View Release Changelog
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-3 text-xs">
              <h3 className="text-sm font-display font-semibold text-[#E4E7EC]">
                Windows System Requirements
              </h3>
              <div className="divide-y divide-[#262A33] text-[#94A3B8]">
                <div className="py-2 flex justify-between">
                  <span>Operating System</span>
                  <span className="text-[#E2E8F0]">Windows 10 (21H2+) or Windows 11 x64</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span>Processor</span>
                  <span className="text-[#E2E8F0]">Dual-core 2.0 GHz+ x64</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span>Memory</span>
                  <span className="text-[#E2E8F0]">4 GB RAM (8 GB+ for local Ollama)</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span>Graphics</span>
                  <span className="text-[#E2E8F0]">Integrated GPU (No dedicated GPU required)</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span>Disk Space</span>
                  <span className="text-[#E2E8F0]">350 MB for ONYX core</span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-2 text-xs text-[#94A3B8]">
              <h3 className="text-sm font-display font-semibold text-[#E4E7EC]">
                Prepared Cross-Platform Targets
              </h3>
              <p>• macOS Apple Silicon / Intel (`.dmg`) — Configured in `electron-builder.yml` (Upcoming release phase)</p>
              <p>• Linux x64 (`AppImage`) — Configured in `electron-builder.yml` (Upcoming release phase)</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // About Creator Page (Exact required biography for Aditya Singh)
  return (
    <div className="max-w-4xl mx-auto px-6 py-16 space-y-10">
      <div className="space-y-3">
        <div className="text-xs font-mono text-[#38BDF8]">Creator & Architect</div>
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#E4E7EC]">
          Created by {ONYX_BRAND.creator}
        </h1>
      </div>

      <div className="p-8 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-6">
        <p className="text-base sm:text-lg text-[#E2E8F0] leading-relaxed">
          {ONYX_BRAND.creatorBio}
        </p>

        <div className="pt-4 border-t border-[#262A33] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div>
            <div className="text-[#94A3B8]">Creator Personal Website</div>
            <div className="text-[#E4E7EC] font-mono mt-0.5">
              {ONYX_BRAND.creatorWebsitePlaceholder}
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#171A20] border border-[#262A33] text-[#94A3B8]">
            <ExternalLink className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Official Domain Placeholder</span>
          </span>
        </div>
      </div>
    </div>
  );
};
