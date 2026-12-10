import React, { useEffect, useState } from 'react';
import {
  Activity,
  Archive,
  Blocks,
  Brain,
  CheckCircle2,
  Cpu,
  Eye,
  GitBranch,
  HelpCircle,
  KeyRound,
  Laptop,
  Lock,
  Mic,
  Palette,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Trash2,
  UploadCloud,
  User,
  Wrench,
  X,
} from 'lucide-react';
import {
  ONYX_BRAND,
  OPENROUTER_GUIDE_STEPS,
  OPENROUTER_OFFICIAL_LINKS,
} from '../../../shared/constants/brand.ts';
import type {
  AIModelItem,
  AuditLogEntry,
  BackupSnapshot,
  ControlCentreSection,
  Conversation,
  FaceCustomization,
  FaceState,
  MemoryEntry,
  PermissionPolicy,
  ProviderId,
  ProviderStatus,
  SystemTelemetry,
  UserAccountSession,
  VoiceSettings,
} from '../../../shared/types/onyx.ts';

interface ControlCentreModalProps {
  isOpen: boolean;
  initialSection?: ControlCentreSection;
  onClose: () => void;
  providers: ProviderStatus[];
  onRefreshProviders: (target?: ProviderId) => Promise<void>;
  models: AIModelItem[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  onAddCustomModel: (model: AIModelItem) => void;
  voiceSettings: VoiceSettings;
  onUpdateVoiceSettings: (next: VoiceSettings) => void;
  onTestVoice: () => void;
  faceCustomization: FaceCustomization;
  onUpdateFaceCustomization: (next: FaceCustomization) => void;
  faceState: FaceState;
  onPreviewFaceState: (state: FaceState) => void;
  privateMode: boolean;
  onTogglePrivateMode: () => void;
  permissions: PermissionPolicy;
  onUpdatePermissions: (next: PermissionPolicy) => void;
  telemetry: SystemTelemetry | null;
  onRefreshTelemetry: () => Promise<void>;
  deletedConversations: Conversation[];
  onRestoreDeletedConversation: (id: string) => Promise<void>;
  onReloadConversations: () => Promise<void>;
  accountSession: UserAccountSession | null;
  onOpenWebsiteAuth: () => void;
  onLogoutAccount: () => Promise<void>;
}

const SECTION_ITEMS: Array<{
  id: ControlCentreSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'providers', label: 'AI Providers', icon: KeyRound },
  { id: 'models', label: 'Model Manager', icon: Sparkles },
  { id: 'voice', label: 'Voice System', icon: Mic },
  { id: 'face', label: 'Digital Face', icon: Eye },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'memory', label: 'Long-Term Memory', icon: Brain },
  { id: 'privacy', label: 'Privacy Enclave', icon: Lock },
  { id: 'permissions', label: 'Permissions & Audit', icon: Shield },
  { id: 'computer-control', label: 'Computer Control', icon: Laptop },
  { id: 'integrations', label: 'Browser & Vision', icon: Wrench },
  { id: 'plugins', label: 'Plugin Marketplace', icon: Blocks },
  { id: 'accounts', label: 'Accounts & Sync', icon: User },
  { id: 'backups', label: 'Backups & Recovery', icon: Archive },
  { id: 'updates', label: 'Desktop Updates', icon: UploadCloud },
  { id: 'monitor', label: 'System Monitor', icon: Activity },
  { id: 'developer', label: 'Developer Control', icon: GitBranch },
];

export const ControlCentreModal: React.FC<ControlCentreModalProps> = ({
  isOpen,
  initialSection = 'providers',
  onClose,
  providers,
  onRefreshProviders,
  models,
  selectedModelId,
  onSelectModel,
  onAddCustomModel,
  voiceSettings,
  onUpdateVoiceSettings,
  onTestVoice,
  faceCustomization,
  onUpdateFaceCustomization,
  faceState,
  onPreviewFaceState,
  privateMode,
  onTogglePrivateMode,
  permissions,
  onUpdatePermissions,
  telemetry,
  onRefreshTelemetry,
  deletedConversations,
  onRestoreDeletedConversation,
  onReloadConversations,
  accountSession,
  onOpenWebsiteAuth,
  onLogoutAccount,
}) => {
  const [activeSection, setActiveSection] = useState<ControlCentreSection>(initialSection);
  const [tutorialModalProvider, setTutorialModalProvider] = useState<ProviderId | null>(null);
  const [probingProvider, setProbingProvider] = useState<string | null>(null);

  // Model Manager filters
  const [modelSearch, setModelSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState<'all' | ProviderId>('all');
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'local' | 'paid'>('all');
  const [customOllamaName, setCustomOllamaName] = useState('');

  // Memory state
  const [memories, setMemories] = useState<MemoryEntry[]>([]);
  const [newMemTitle, setNewMemTitle] = useState('');
  const [newMemContent, setNewMemContent] = useState('');
  const [newMemCategory, setNewMemCategory] = useState<MemoryEntry['category']>('preference');

  // Audit logs & Backups
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [backups, setBackups] = useState<BackupSnapshot[]>([]);
  const [backupLabel, setBackupLabel] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Updater state
  const [releaseChannel, setReleaseChannel] = useState<'stable' | 'beta' | 'dev'>('stable');
  const [updateCheckResult, setUpdateCheckResult] = useState<string | null>(null);

  // Native automation confirmation test state
  const [pendingAutomationTarget, setPendingAutomationTarget] = useState<string | null>(null);
  const [automationFeedback, setAutomationFeedback] = useState<string | null>(null);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (!isOpen) return;
    if (activeSection === 'memory') {
      void fetch('/api/memories')
        .then((r) => r.json())
        .then((d) => setMemories(d.memories ?? []))
        .catch(() => undefined);
    } else if (activeSection === 'permissions') {
      void fetch('/api/audit-logs')
        .then((r) => r.json())
        .then((d) => setAuditLogs(d.logs ?? []))
        .catch(() => undefined);
    } else if (activeSection === 'backups') {
      void fetch('/api/backups')
        .then((r) => r.json())
        .then((d) => setBackups(d.backups ?? []))
        .catch(() => undefined);
    }
  }, [isOpen, activeSection]);

  if (!isOpen) return null;

  const filteredModels = models.filter((m) => {
    if (providerFilter !== 'all' && m.provider !== providerFilter) return false;
    if (tierFilter !== 'all' && m.tier !== tierFilter) return false;
    if (modelSearch.trim()) {
      const q = modelSearch.toLowerCase();
      return m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q);
    }
    return true;
  });

  const handleProbeProvider = async (id?: ProviderId) => {
    setProbingProvider(id || 'all');
    await onRefreshProviders(id);
    setProbingProvider(null);
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemTitle.trim() || !newMemContent.trim()) return;
    const res = await fetch('/api/memories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: newMemCategory,
        title: newMemTitle.trim(),
        content: newMemContent.trim(),
        approvedByUser: true,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setMemories((prev) => [data.memory, ...prev]);
      setNewMemTitle('');
      setNewMemContent('');
    }
  };

  const handleDeleteMemory = async (id: string) => {
    const res = await fetch(`/api/memories/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setMemories((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const handleCreateSnapshot = async () => {
    const res = await fetch('/api/backups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: backupLabel }),
    });
    if (res.ok) {
      const data = await res.json();
      setBackups((prev) => [data.backup, ...prev]);
      setBackupLabel('');
      setStatusNotice(`Created versioned snapshot "${data.backup.label}".`);
    }
  };

  const handleRestoreSnapshot = async (id: string) => {
    const res = await fetch(`/api/backups/${id}/restore`, { method: 'POST' });
    if (res.ok) {
      await onReloadConversations();
      setStatusNotice('Snapshot restored successfully.');
    }
  };

  const handleCheckUpdates = async () => {
    if (window.onyxDesktop) {
      const res = await window.onyxDesktop.checkForUpdates(releaseChannel);
      setUpdateCheckResult(`${res.statusMessage} (Current: ${res.currentVersion} · Channel: ${res.channel})`);
    } else {
      const res = await fetch('/api/system/versions');
      const data = await res.json();
      setUpdateCheckResult(
        `Web Workspace Preview running v${data.versions.website}. Desktop electron-updater checks GitHub Releases automatically inside packaged Windows builds (Current target: v${data.versions.desktop} on ${releaseChannel} channel).`,
      );
    }
  };

  const executeConfirmedAutomation = async (folderName: string) => {
    setPendingAutomationTarget(null);
    if (!window.onyxDesktop) {
      setAutomationFeedback(
        'Blocked honestly: Browser JavaScript cannot directly control Windows File Explorer. Run ONYX via the Electron desktop process (`npm run dev:electron` inside /desktop) to execute native IPC commands.',
      );
      return;
    }
    const result = await window.onyxDesktop.requestAutomation(
      {
        actionType: 'create-project-folder',
        target: folderName,
        userConfirmed: true,
      },
      permissions,
    );
    setAutomationFeedback(result.message);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-5xl h-[86vh] rounded-xl bg-[#0F1014] border border-[#262A33] flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-[#262A33] bg-[#060709] flex items-center justify-between">
          <div>
            <h2 className="text-lg font-display font-semibold text-[#E4E7EC]">
              ONYX Control Centre
            </h2>
            <p className="text-xs text-[#94A3B8]">
              System configuration, intelligence routing, privacy boundaries, and publishing status
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Control Centre"
            className="p-2 rounded-md text-[#94A3B8] hover:text-white hover:bg-[#171A20]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex min-h-0">
          {/* Section Navigation Sidebar */}
          <nav className="w-56 shrink-0 border-r border-[#262A33] bg-[#060709] overflow-y-auto p-2.5 space-y-0.5">
            {SECTION_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    setStatusNotice(null);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#171A20] text-[#E4E7EC] border border-[#262A33]'
                      : 'text-[#94A3B8] hover:text-[#E2E8F0] hover:bg-[#0F1014]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#38BDF8]' : ''}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Section Viewport */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {statusNotice && (
              <div className="p-3 rounded-lg bg-[#171A20] border border-[#38BDF8]/40 text-xs text-[#E2E8F0]">
                {statusNotice}
              </div>
            )}

            {/* 1. AI PROVIDERS */}
            {activeSection === 'providers' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                      AI Provider & Vault Manager
                    </h3>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      Credentials are strictly isolated inside server environment secrets or Windows DPAPI Electron safeStorage — never exposed in frontend code or browser localStorage.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleProbeProvider()}
                    disabled={probingProvider !== null}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#171A20] border border-[#262A33] text-xs text-[#E4E7EC] hover:border-[#38BDF8]/60 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${probingProvider ? 'animate-spin' : ''}`} />
                    <span>Verify All Connections</span>
                  </button>
                </div>

                <div className="divide-y divide-[#262A33] border border-[#262A33] rounded-lg bg-[#060709]">
                  {providers.map((p) => (
                    <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-[#E4E7EC]">{p.name}</span>
                          <span className="text-xs text-[#64748B]">·</span>
                          <span className="text-xs text-[#94A3B8]">
                            {p.mode === 'offline' ? 'Offline Local Engine' : 'Cloud Provider'}
                          </span>
                        </div>
                        <div className="text-xs text-[#94A3B8]">
                          Status:{' '}
                          <span className={p.reachable ? 'text-emerald-400' : 'text-[#94A3B8]'}>
                            {p.statusText}
                          </span>
                          {p.latencyMs !== null && (
                            <span className="ml-2 font-mono tabular-nums text-[#64748B]">
                              ({p.latencyMs} ms)
                            </span>
                          )}
                        </div>
                        {p.errorDetail && (
                          <div className="text-xs text-amber-400/90 font-mono">{p.errorDetail}</div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setTutorialModalProvider(p.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#171A20] border border-[#262A33] text-xs text-[#E2E8F0] hover:border-[#38BDF8]/60 whitespace-nowrap shrink-0"
                        >
                          <HelpCircle className="w-3.5 h-3.5 text-[#38BDF8]" />
                          <span>(?) Setup Guide</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleProbeProvider(p.id)}
                          disabled={probingProvider === p.id}
                          className="px-3 py-1.5 rounded bg-[#E4E7EC] text-[#060709] text-xs font-semibold hover:bg-white whitespace-nowrap shrink-0"
                        >
                          {probingProvider === p.id ? 'Testing...' : 'Test Connection'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. MODEL MANAGER */}
            {activeSection === 'models' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                    Model Manager & Deterministic Routing
                  </h3>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    ONYX routes each conversation strictly to its configured provider and never silently switches to paid models.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      placeholder="Search models..."
                      className="w-full pl-8 pr-3 py-2 rounded-md bg-[#060709] border border-[#262A33] text-xs text-[#E2E8F0]"
                    />
                  </div>
                  <select
                    value={providerFilter}
                    onChange={(e) => setProviderFilter(e.target.value as 'all' | ProviderId)}
                    className="px-3 py-2 rounded-md bg-[#060709] border border-[#262A33] text-xs text-[#E2E8F0]"
                  >
                    <option value="all">All Providers</option>
                    <option value="gemini">Google Gemini</option>
                    <option value="openrouter">OpenRouter</option>
                    <option value="ollama">Ollama (Local)</option>
                    <option value="lmstudio">LM Studio (Local)</option>
                  </select>
                  <select
                    value={tierFilter}
                    onChange={(e) => setTierFilter(e.target.value as 'all' | 'free' | 'local' | 'paid')}
                    className="px-3 py-2 rounded-md bg-[#060709] border border-[#262A33] text-xs text-[#E2E8F0]"
                  >
                    <option value="all">All Tiers</option>
                    <option value="free">Free Tier</option>
                    <option value="local">Local Offline</option>
                    <option value="paid">Paid Tier</option>
                  </select>
                </div>

                <div className="divide-y divide-[#262A33] border border-[#262A33] rounded-lg bg-[#060709]">
                  {filteredModels.map((m) => {
                    const isSelected = m.id === selectedModelId;
                    return (
                      <div key={m.id} className="p-4 flex items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-sm font-medium text-[#E4E7EC]">
                            <span>{m.name}</span>
                            <span className="text-xs text-[#64748B]">·</span>
                            <span className="text-xs font-mono text-[#38BDF8]">{m.provider}</span>
                            <span className="text-xs text-[#64748B]">·</span>
                            <span className="text-xs text-[#94A3B8]">{m.tier}</span>
                          </div>
                          <div className="text-xs text-[#94A3B8]">{m.notes}</div>
                          <div className="text-[11px] text-[#64748B] font-mono">
                            Capabilities: {m.capabilities.join(' / ')} · Context: {m.contextWindow}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectModel(m.id)}
                          className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 ${
                            isSelected
                              ? 'bg-[#38BDF8] text-[#060709] font-semibold'
                              : 'bg-[#171A20] border border-[#262A33] text-[#E2E8F0] hover:border-[#38BDF8]/60'
                          }`}
                        >
                          {isSelected ? 'Active Model' : 'Select Model'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-2.5">
                  <h4 className="text-xs font-semibold text-[#E4E7EC]">
                    Register Custom Local Ollama Model Tag
                  </h4>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customOllamaName}
                      onChange={(e) => setCustomOllamaName(e.target.value)}
                      placeholder="e.g. qwen2.5-coder:7b"
                      className="flex-1 px-3 py-2 rounded bg-[#0F1014] border border-[#262A33] text-xs text-[#E2E8F0]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!customOllamaName.trim()) return;
                        onAddCustomModel({
                          id: `ollama/${customOllamaName.trim()}`,
                          name: `Ollama Local — ${customOllamaName.trim()}`,
                          provider: 'ollama',
                          tier: 'local',
                          capabilities: ['text', 'streaming'],
                          contextWindow: 'Local Context',
                          available: true,
                          notes: 'User-registered local Ollama model tag.',
                        });
                        setCustomOllamaName('');
                      }}
                      className="px-3.5 py-2 rounded bg-[#171A20] border border-[#262A33] text-xs text-[#E4E7EC] hover:border-[#38BDF8]"
                    >
                      Add Local Model
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 3. VOICE SYSTEM */}
            {activeSection === 'voice' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                      Voice Interaction & Persona Synthesis
                    </h3>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      Microphone capture requires explicit user activation. Never records in the background.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onTestVoice}
                    className="px-3.5 py-2 rounded-md bg-[#E4E7EC] text-[#060709] text-xs font-semibold hover:bg-white whitespace-nowrap shrink-0"
                  >
                    Test Spoken Voice
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-3">
                    <label className="flex items-center justify-between text-xs text-[#E2E8F0]">
                      <span>Spoken Responses (Text-to-Speech)</span>
                      <input
                        type="checkbox"
                        checked={voiceSettings.ttsEnabled}
                        onChange={(e) =>
                          onUpdateVoiceSettings({ ...voiceSettings, ttsEnabled: e.target.checked })
                        }
                        className="accent-[#38BDF8]"
                      />
                    </label>

                    <label className="flex items-center justify-between text-xs text-[#E2E8F0]">
                      <span>Whisper Mode (Reduced Volume & Calm Cadence)</span>
                      <input
                        type="checkbox"
                        checked={voiceSettings.whisperMode}
                        onChange={(e) =>
                          onUpdateVoiceSettings({ ...voiceSettings, whisperMode: e.target.checked })
                        }
                        className="accent-[#38BDF8]"
                      />
                    </label>

                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        Speaking Speed ({voiceSettings.speed.toFixed(2)}x)
                      </label>
                      <input
                        type="range"
                        min={0.75}
                        max={1.35}
                        step={0.05}
                        value={voiceSettings.speed}
                        onChange={(e) =>
                          onUpdateVoiceSettings({ ...voiceSettings, speed: Number(e.target.value) })
                        }
                        className="w-full accent-[#38BDF8]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        Voice Pitch ({voiceSettings.pitch.toFixed(2)})
                      </label>
                      <input
                        type="range"
                        min={0.75}
                        max={1.25}
                        step={0.05}
                        value={voiceSettings.pitch}
                        onChange={(e) =>
                          onUpdateVoiceSettings({ ...voiceSettings, pitch: Number(e.target.value) })
                        }
                        className="w-full accent-[#38BDF8]"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-3 text-xs">
                    <div>
                      <label className="block text-[#94A3B8] mb-1">Language & Dialect</label>
                      <select
                        value={voiceSettings.language}
                        onChange={(e) =>
                          onUpdateVoiceSettings({
                            ...voiceSettings,
                            language: e.target.value as VoiceSettings['language'],
                          })
                        }
                        className="w-full bg-[#0F1014] border border-[#262A33] rounded px-2.5 py-2 text-[#E2E8F0]"
                      >
                        <option value="en-US">English (en-US)</option>
                        <option value="hi-IN">Hindi (hi-IN)</option>
                        <option value="hinglish">Hinglish (Conversational Bilingual)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[#94A3B8] mb-1">Assistant Personality</label>
                      <select
                        value={voiceSettings.personality}
                        onChange={(e) =>
                          onUpdateVoiceSettings({
                            ...voiceSettings,
                            personality: e.target.value as VoiceSettings['personality'],
                          })
                        }
                        className="w-full bg-[#0F1014] border border-[#262A33] rounded px-2.5 py-2 text-[#E2E8F0]"
                      >
                        {['Professional', 'Friendly', 'Creative', 'Technical', 'Minimal', 'Humorous'].map(
                          (p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ),
                        )}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[#94A3B8] mb-1">Response Length</label>
                        <select
                          value={voiceSettings.responseLength}
                          onChange={(e) =>
                            onUpdateVoiceSettings({
                              ...voiceSettings,
                              responseLength: e.target.value as VoiceSettings['responseLength'],
                            })
                          }
                          className="w-full bg-[#0F1014] border border-[#262A33] rounded px-2 py-2 text-[#E2E8F0]"
                        >
                          <option value="concise">Concise</option>
                          <option value="balanced">Balanced</option>
                          <option value="detailed">Detailed</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[#94A3B8] mb-1">Tone</label>
                        <select
                          value={voiceSettings.formality}
                          onChange={(e) =>
                            onUpdateVoiceSettings({
                              ...voiceSettings,
                              formality: e.target.value as VoiceSettings['formality'],
                            })
                          }
                          className="w-full bg-[#0F1014] border border-[#262A33] rounded px-2 py-2 text-[#E2E8F0]"
                        >
                          <option value="formal">Formal</option>
                          <option value="casual">Casual</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. DIGITAL FACE */}
            {activeSection === 'face' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                    3D Digital Human Face Calibration
                  </h3>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Customize WebGL neural mesh density, lighting finishes, and preview real-time behavioral states.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-3">
                  <div className="text-xs font-medium text-[#E4E7EC]">Preview Facial Expression State</div>
                  <div className="flex flex-wrap gap-2">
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
                        onClick={() => onPreviewFaceState(st)}
                        className={`px-3 py-1.5 rounded text-xs capitalize transition-colors ${
                          faceState === st
                            ? 'bg-[#38BDF8] text-[#060709] font-semibold'
                            : 'bg-[#171A20] border border-[#262A33] text-[#E2E8F0]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-3">
                    <div>
                      <label className="block text-[#94A3B8] mb-1">
                        Animation Intensity ({faceCustomization.animationIntensity.toFixed(2)})
                      </label>
                      <input
                        type="range"
                        min={0.2}
                        max={1.4}
                        step={0.1}
                        value={faceCustomization.animationIntensity}
                        onChange={(e) =>
                          onUpdateFaceCustomization({
                            ...faceCustomization,
                            animationIntensity: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#38BDF8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#94A3B8] mb-1">
                        Wireframe Lattice Opacity ({Math.round(faceCustomization.wireframeOpacity * 100)}%)
                      </label>
                      <input
                        type="range"
                        min={0.1}
                        max={0.85}
                        step={0.05}
                        value={faceCustomization.wireframeOpacity}
                        onChange={(e) =>
                          onUpdateFaceCustomization({
                            ...faceCustomization,
                            wireframeOpacity: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#38BDF8]"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-3">
                    <label className="flex items-center justify-between text-[#E2E8F0]">
                      <span>Orbital Synaptic Halo Effects</span>
                      <input
                        type="checkbox"
                        checked={faceCustomization.visualEffects}
                        onChange={(e) =>
                          onUpdateFaceCustomization({
                            ...faceCustomization,
                            visualEffects: e.target.checked,
                          })
                        }
                        className="accent-[#38BDF8]"
                      />
                    </label>
                    <div>
                      <label className="block text-[#94A3B8] mb-1">Mesh Subdivision Profile</label>
                      <select
                        value={faceCustomization.particleDensity}
                        onChange={(e) =>
                          onUpdateFaceCustomization({
                            ...faceCustomization,
                            particleDensity: e.target.value as FaceCustomization['particleDensity'],
                          })
                        }
                        className="w-full bg-[#0F1014] border border-[#262A33] rounded px-2.5 py-2 text-[#E2E8F0]"
                      >
                        <option value="low">Low — Integrated GPU Power Saver</option>
                        <option value="balanced">Balanced — Standard Desktop</option>
                        <option value="high">High — Dense Sculptural Mesh</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 5. APPEARANCE */}
            {activeSection === 'appearance' && (
              <div className="space-y-4">
                <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                  Obsidian Design System & Private Mode
                </h3>
                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-[#E4E7EC]">Stealth Private Mode</div>
                    <div className="text-xs text-[#94A3B8]">
                      Transitions workspace canvas to Stealth Violet (#0B0714) and pauses memory retention.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onTogglePrivateMode}
                    className={`px-3.5 py-2 rounded text-xs font-semibold ${
                      privateMode
                        ? 'bg-[#A78BFA] text-[#060709]'
                        : 'bg-[#171A20] border border-[#262A33] text-[#E2E8F0]'
                    }`}
                  >
                    {privateMode ? 'Private Mode Active' : 'Enable Private Mode'}
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-2">
                  {Object.entries(ONYX_BRAND.palette).map(([name, hex]) => (
                    <div key={name} className="p-2.5 rounded border border-[#262A33] bg-[#060709] text-xs">
                      <div className="w-full h-7 rounded mb-2 border border-white/10" style={{ backgroundColor: hex }} />
                      <div className="text-[#E2E8F0] capitalize truncate">{name}</div>
                      <div className="font-mono text-[11px] text-[#64748B]">{hex}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. MEMORY */}
            {activeSection === 'memory' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                    User-Controlled Long-Term Memory
                  </h3>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    ONYX only injects memories you explicitly approve here. Review or delete any entry at any time.
                  </p>
                </div>

                <form onSubmit={handleAddMemory} className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={newMemTitle}
                      onChange={(e) => setNewMemTitle(e.target.value)}
                      placeholder="Memory title (e.g. Preferred Stack)"
                      className="sm:col-span-2 px-3 py-2 rounded bg-[#0F1014] border border-[#262A33] text-xs text-[#E2E8F0]"
                    />
                    <select
                      value={newMemCategory}
                      onChange={(e) => setNewMemCategory(e.target.value as MemoryEntry['category'])}
                      className="px-3 py-2 rounded bg-[#0F1014] border border-[#262A33] text-xs text-[#E2E8F0]"
                    >
                      <option value="preference">Preference</option>
                      <option value="project">Project Context</option>
                      <option value="note">Knowledge Note</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newMemContent}
                      onChange={(e) => setNewMemContent(e.target.value)}
                      placeholder="Approved fact or preference for ONYX to remember..."
                      className="flex-1 px-3 py-2 rounded bg-[#0F1014] border border-[#262A33] text-xs text-[#E2E8F0]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded bg-[#E4E7EC] text-[#060709] text-xs font-semibold hover:bg-white whitespace-nowrap shrink-0"
                    >
                      Approve & Save
                    </button>
                  </div>
                </form>

                <div className="divide-y divide-[#262A33] border border-[#262A33] rounded-lg bg-[#060709]">
                  {memories.length === 0 ? (
                    <p className="p-4 text-xs text-[#64748B]">No stored memories.</p>
                  ) : (
                    memories.map((m) => (
                      <div key={m.id} className="p-3.5 flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-semibold text-[#E4E7EC]">
                            {m.title} <span className="text-[#64748B] font-normal">· {m.category}</span>
                          </div>
                          <div className="text-xs text-[#94A3B8] mt-0.5">{m.content}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMemory(m.id)}
                          className="p-1.5 rounded text-[#64748B] hover:text-red-400 hover:bg-[#171A20]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 7. PRIVACY */}
            {activeSection === 'privacy' && (
              <div className="space-y-4">
                <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                  Privacy Enclave Guarantees
                </h3>
                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-2.5 text-xs text-[#94A3B8]">
                  <p className="text-[#E2E8F0] font-medium">Zero Covert Monitoring Policy</p>
                  <p>1. Microphone input is physically disconnected until you click the Microphone button.</p>
                  <p>2. Screen & document vision operates strictly on files you explicitly attach or share.</p>
                  <p>3. Local conversations and projects work offline without creating an ONYX cloud account.</p>
                  <p>4. API secrets never touch public repositories, frontend bundles, or telemetry logs.</p>
                </div>
              </div>
            )}

            {/* 8. PERMISSIONS & AUDIT LOG */}
            {activeSection === 'permissions' && (
              <div className="space-y-5">
                <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                  OS Permission Boundaries & Security Audit Log
                </h3>
                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {(
                    [
                      ['microphone', 'Explicit Microphone Input Allowed'],
                      ['screenCapture', 'Explicit Screen Attachment Analysis'],
                      ['fileSystemRead', 'Permitted Workspace Read Access'],
                      ['fileSystemWriteConfirmationRequired', 'Require Confirmation Before File Writes'],
                      ['appLaunchConfirmationRequired', 'Require Confirmation Before Launching Apps'],
                      ['backgroundTasks', 'Allow Approved Background Tasks'],
                    ] as Array<[keyof PermissionPolicy, string]>
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between p-2 rounded bg-[#0F1014] border border-[#262A33]">
                      <span className="text-[#E2E8F0]">{label}</span>
                      <input
                        type="checkbox"
                        checked={permissions[key]}
                        onChange={(e) =>
                          onUpdatePermissions({ ...permissions, [key]: e.target.checked })
                        }
                        className="accent-[#38BDF8]"
                      />
                    </label>
                  ))}
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-[#E4E7EC] mb-2">Recent Security Audit Log</h4>
                  <div className="max-h-56 overflow-y-auto divide-y divide-[#262A33] border border-[#262A33] rounded-lg bg-[#060709] text-xs">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                        <div>
                          <span className="font-medium text-[#E4E7EC]">{log.action}</span>
                          <span className="text-[#64748B]"> · {log.category}</span>
                          <p className="text-[#94A3B8] mt-0.5">{log.detail}</p>
                        </div>
                        <span className="font-mono text-[11px] text-[#64748B] tabular-nums shrink-0">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 9. COMPUTER CONTROL */}
            {activeSection === 'computer-control' && (
              <div className="space-y-4">
                <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                  Native Windows Automation & IPC Layer
                </h3>
                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">Current Host Runtime</span>
                    <span className="font-mono text-[#38BDF8]">
                      {window.onyxDesktop
                        ? `Electron Sandboxed Preload (${window.onyxDesktop.platform})`
                        : 'Browser Workspace Preview (Native OS IPC Sandboxed)'}
                    </span>
                  </div>
                  <p className="text-[#94A3B8]">
                    Per Strict Rule #8, ONYX never pretends browser JavaScript can control your Windows operating system. Native File Explorer, folder creation, and process launches run exclusively through `desktop/electron/main.ts` with mandatory user confirmation.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-3 text-xs">
                  <div className="font-medium text-[#E4E7EC]">
                    Test Permission-Gated Project Folder Creation
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingAutomationTarget('onyx-demo-project')}
                    className="px-3.5 py-2 rounded bg-[#171A20] border border-[#262A33] text-[#E4E7EC] hover:border-[#38BDF8]"
                  >
                    Request Action: Create "onyx-demo-project"
                  </button>

                  {pendingAutomationTarget && (
                    <div className="p-3 rounded bg-[#0F1014] border border-amber-500/40 space-y-2">
                      <div className="text-amber-300 font-medium">
                        Permission Confirmation Required
                      </div>
                      <p className="text-[#94A3B8]">
                        Allow ONYX to create directory `{pendingAutomationTarget}` inside Documents/ONYX-Workspace?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => executeConfirmedAutomation(pendingAutomationTarget)}
                          className="px-3 py-1.5 rounded bg-[#E4E7EC] text-[#060709] font-semibold"
                        >
                          Approve Execution
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingAutomationTarget(null)}
                          className="px-3 py-1.5 rounded bg-[#171A20] text-[#94A3B8]"
                        >
                          Deny
                        </button>
                      </div>
                    </div>
                  )}

                  {automationFeedback && (
                    <p className="text-[#38BDF8] font-mono">{automationFeedback}</p>
                  )}
                </div>
              </div>
            )}

            {/* 10. INTEGRATIONS & BROWSER INTELLIGENCE */}
            {activeSection === 'integrations' && (
              <div className="space-y-4 text-xs">
                <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                  Screen, Vision & Authorized Browser Intelligence
                </h3>
                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-2 text-[#94A3B8]">
                  <p className="text-[#E4E7EC] font-medium">Operational in Phase 1:</p>
                  <p>Attach screenshots, diagrams, logs, markdown, or JSON directly in the Conversation Centre paperclip button for multimodal Gemini 4 analysis.</p>
                  <p className="text-[#E4E7EC] font-medium pt-2">Scheduled for Phase 4 (Desktop Intelligence):</p>
                  <p>Authorized active-window capture via Electron `desktopCapturer` and browser extension tab bridge.</p>
                </div>
              </div>
            )}

            {/* 11. PLUGINS */}
            {activeSection === 'plugins' && (
              <div className="space-y-4 text-xs">
                <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                  Sandboxed Plugin Architecture (Phase 6 Interface)
                </h3>
                <p className="text-[#94A3B8]">
                  Third-party plugins are treated as untrusted by default and isolated behind explicit capability manifests.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { name: 'VS Code Workspace Bridge', scope: 'workspace.open', status: 'Phase 6 Pending' },
                    { name: 'Firefox & Chrome URL Reader', scope: 'browser.readAuthorizedUrl', status: 'Phase 6 Pending' },
                    { name: 'Windows File Explorer Organizer', scope: 'fs.organizeApprovedFolder', status: 'Phase 4/6 Pending' },
                    { name: 'Spotify Media Controller', scope: 'media.playbackControl', status: 'Phase 6 Pending' },
                  ].map((pl) => (
                    <div key={pl.name} className="p-3.5 rounded-lg bg-[#060709] border border-[#262A33]">
                      <div className="font-medium text-[#E4E7EC]">{pl.name}</div>
                      <div className="font-mono text-[11px] text-[#64748B] mt-1">Scope: {pl.scope}</div>
                      <div className="text-[11px] text-[#38BDF8] mt-1">{pl.status}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 12. ACCOUNTS */}
            {activeSection === 'accounts' && (
              <div className="space-y-4 text-xs">
                <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                  Optional ONYX Account & Local-First Independence
                </h3>
                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-3">
                  {accountSession ? (
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-medium text-[#E4E7EC]">
                          {accountSession.displayName}
                        </div>
                        <div className="text-[#94A3B8]">{accountSession.email}</div>
                      </div>
                      <button
                        type="button"
                        onClick={onLogoutAccount}
                        className="px-3 py-1.5 rounded bg-[#171A20] border border-[#262A33] text-[#E2E8F0]"
                      >
                        Sign Out
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-[#94A3B8]">
                        Running in 100% Local-First Mode. No account is required for local conversations, voice, or offline models.
                      </p>
                      <button
                        type="button"
                        onClick={onOpenWebsiteAuth}
                        className="px-3.5 py-2 rounded bg-[#E4E7EC] text-[#060709] font-semibold whitespace-nowrap shrink-0"
                      >
                        Sign In / Create Account
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 13. BACKUPS & RECOVERY CENTRE */}
            {activeSection === 'backups' && (
              <div className="space-y-5 text-xs">
                <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                  Versioned Backups & Recovery Centre
                </h3>

                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] flex items-center gap-2">
                  <input
                    type="text"
                    value={backupLabel}
                    onChange={(e) => setBackupLabel(e.target.value)}
                    placeholder="Snapshot label (e.g. Pre-upgrade checkpoint)"
                    className="flex-1 px-3 py-2 rounded bg-[#0F1014] border border-[#262A33] text-[#E2E8F0]"
                  />
                  <button
                    type="button"
                    onClick={handleCreateSnapshot}
                    className="px-4 py-2 rounded bg-[#E4E7EC] text-[#060709] font-semibold whitespace-nowrap shrink-0"
                  >
                    Create Snapshot
                  </button>
                </div>

                <div className="space-y-2">
                  <h4 className="font-semibold text-[#E4E7EC]">Saved Snapshots</h4>
                  {backups.length === 0 ? (
                    <p className="text-[#64748B]">No snapshots created yet.</p>
                  ) : (
                    <div className="divide-y divide-[#262A33] border border-[#262A33] rounded-lg bg-[#060709]">
                      {backups.map((b) => (
                        <div key={b.id} className="p-3.5 flex items-center justify-between">
                          <div>
                            <div className="font-medium text-[#E4E7EC]">{b.label}</div>
                            <div className="text-[#64748B] tabular-nums">
                              {b.conversationsCount} conversations · {b.memoriesCount} memories · {b.sizeBytes} B
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRestoreSnapshot(b.id)}
                            className="px-3 py-1.5 rounded bg-[#171A20] border border-[#262A33] text-[#38BDF8]"
                          >
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="font-semibold text-[#E4E7EC]">Recently Deleted Conversations</h4>
                  {deletedConversations.length === 0 ? (
                    <p className="text-[#64748B]">No deleted conversations awaiting recovery.</p>
                  ) : (
                    <div className="divide-y divide-[#262A33] border border-[#262A33] rounded-lg bg-[#060709]">
                      {deletedConversations.map((dc) => (
                        <div key={dc.id} className="p-3.5 flex items-center justify-between">
                          <div>
                            <div className="font-medium text-[#E4E7EC]">{dc.title}</div>
                            <div className="text-[#64748B]">{dc.messages.length} messages</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRestoreDeletedConversation(dc.id)}
                            className="px-3 py-1.5 rounded bg-[#171A20] border border-[#262A33] text-emerald-400"
                          >
                            Recover
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 14. DESKTOP UPDATES */}
            {activeSection === 'updates' && (
              <div className="space-y-4 text-xs">
                <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                  Automatic Desktop Update Engine (electron-updater)
                </h3>
                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[#E4E7EC] font-medium">
                        Installed Desktop Build: v{ONYX_BRAND.versions.desktop}
                      </div>
                      <div className="text-[#94A3B8]">
                        User data, conversations, memories, and DPAPI credentials are strictly preserved across NSIS upgrades.
                      </div>
                    </div>
                    <select
                      value={releaseChannel}
                      onChange={(e) => setReleaseChannel(e.target.value as 'stable' | 'beta' | 'dev')}
                      className="px-3 py-1.5 rounded bg-[#0F1014] border border-[#262A33] text-[#E2E8F0]"
                    >
                      <option value="stable">Stable Channel</option>
                      <option value="beta">Beta Channel</option>
                      <option value="dev">Development Channel</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleCheckUpdates}
                    className="px-4 py-2 rounded bg-[#E4E7EC] text-[#060709] font-semibold"
                  >
                    Check for Approved Updates
                  </button>
                  {updateCheckResult && (
                    <div className="p-3 rounded bg-[#0F1014] border border-[#262A33] text-[#38BDF8]">
                      {updateCheckResult}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 15. REAL SYSTEM MONITOR */}
            {activeSection === 'monitor' && (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                      Live Host Hardware & Runtime Telemetry
                    </h3>
                    <p className="text-[#94A3B8]">
                      Actual operating system measurements queried from the host machine — zero invented values.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshTelemetry}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#171A20] border border-[#262A33] text-[#E4E7EC]"
                  >
                    <Cpu className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>Refresh Metrics</span>
                  </button>
                </div>

                {telemetry ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33]">
                      <div className="text-[#94A3B8]">CPU Load ({telemetry.cpuCores} cores)</div>
                      <div className="text-2xl font-mono font-semibold text-[#E4E7EC] tabular-nums mt-1">
                        {telemetry.cpuUsagePercent}%
                      </div>
                      <div className="text-[11px] text-[#64748B] truncate mt-1">{telemetry.cpuModel}</div>
                    </div>

                    <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33]">
                      <div className="text-[#94A3B8]">Memory Allocation</div>
                      <div className="text-2xl font-mono font-semibold text-[#E4E7EC] tabular-nums mt-1">
                        {telemetry.ramUsedGb} / {telemetry.ramTotalGb} GB
                      </div>
                      <div className="text-[11px] text-[#64748B] tabular-nums mt-1">
                        {telemetry.ramUsagePercent}% utilized
                      </div>
                    </div>

                    <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33]">
                      <div className="text-[#94A3B8]">Filesystem Storage</div>
                      <div className="text-2xl font-mono font-semibold text-[#E4E7EC] tabular-nums mt-1">
                        {telemetry.storageFreeGb !== null
                          ? `${telemetry.storageFreeGb} GB free`
                          : 'Restricted'}
                      </div>
                      <div className="text-[11px] text-[#64748B] tabular-nums mt-1">
                        {telemetry.storageTotalGb !== null
                          ? `of ${telemetry.storageTotalGb} GB volume`
                          : 'Host statfs unavailable'}
                      </div>
                    </div>

                    <div className="sm:col-span-3 p-4 rounded-lg bg-[#060709] border border-[#262A33] grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                      <div>
                        <span className="text-[#64748B] block">Platform</span>
                        <span className="text-[#E2E8F0]">{telemetry.platform} ({telemetry.arch})</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Active AI Model</span>
                        <span className="text-[#38BDF8]">{selectedModelId}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Host Uptime</span>
                        <span className="text-[#E2E8F0] tabular-nums">{Math.floor(telemetry.uptimeSeconds / 60)} min</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Desktop / Web Version</span>
                        <span className="text-[#E2E8F0] tabular-nums">
                          {telemetry.desktopVersion} / {telemetry.websiteVersion}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-[#94A3B8]">Querying host telemetry...</p>
                )}
              </div>
            )}

            {/* 16. DEVELOPER PUBLISHING CONTROL CENTRE */}
            {activeSection === 'developer' && (
              <div className="space-y-4 text-xs">
                <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                  Central GitHub Source-of-Truth & Release Pipeline
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                  <div className="p-3 rounded bg-[#060709] border border-[#262A33]">
                    <div className="text-[#64748B]">Website Version</div>
                    <div className="text-sm text-[#E4E7EC] mt-0.5">v{ONYX_BRAND.versions.website}</div>
                  </div>
                  <div className="p-3 rounded bg-[#060709] border border-[#262A33]">
                    <div className="text-[#64748B]">Desktop Version</div>
                    <div className="text-sm text-[#38BDF8] mt-0.5">v{ONYX_BRAND.versions.desktop}</div>
                  </div>
                  <div className="p-3 rounded bg-[#060709] border border-[#262A33]">
                    <div className="text-[#64748B]">Backend API</div>
                    <div className="text-sm text-[#E4E7EC] mt-0.5">v{ONYX_BRAND.versions.backend}</div>
                  </div>
                  <div className="p-3 rounded bg-[#060709] border border-[#262A33]">
                    <div className="text-[#64748B]">Remote Config</div>
                    <div className="text-sm text-[#E4E7EC] mt-0.5">{ONYX_BRAND.versions.cloudConfig}</div>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] space-y-2.5 text-[#94A3B8]">
                  <div className="text-[#E4E7EC] font-medium">
                    AI Studio → GitHub Actions Separation of Concerns
                  </div>
                  <p>
                    • <span className="font-mono text-[#E2E8F0]">.github/workflows/website-ci-cd.yml</span>: Runs automatically on `main` pushes — executes TypeScript lint, automated test suite (`npm test`), and independent website build (`npm run build:website`). Never publishes an unapproved desktop installer on ordinary code commits.
                  </p>
                  <p>
                    • <span className="font-mono text-[#E2E8F0]">.github/workflows/desktop-release.yml</span>: Triggered strictly on signed release tags (`v*`) or explicit creator approval (`workflow_dispatch`) — builds Windows NSIS `.exe` installer and `latest.yml` updater manifest via `electron-builder`.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Beginner-Friendly (?) Provider Setup Tutorial Modal (with Dedicated 9-Step OpenRouter Guide) */}
      {tutorialModalProvider && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-xl rounded-xl bg-[#0F1014] border border-[#262A33] p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-semibold text-[#E4E7EC]">
                {tutorialModalProvider === 'openrouter'
                  ? 'OpenRouter Step-by-Step Connection Guide'
                  : `${tutorialModalProvider.toUpperCase()} Provider Setup Guide`}
              </h3>
              <button
                type="button"
                onClick={() => setTutorialModalProvider(null)}
                className="p-1.5 rounded text-[#94A3B8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {tutorialModalProvider === 'openrouter' ? (
              <div className="space-y-4 text-xs">
                <div className="p-3 rounded bg-[#060709] border border-[#262A33] space-y-1.5">
                  <div className="font-semibold text-[#E4E7EC]">Official OpenRouter Resources</div>
                  {OPENROUTER_OFFICIAL_LINKS.map((lnk) => (
                    <div key={lnk.url} className="flex items-center justify-between">
                      <span className="text-[#94A3B8]">{lnk.label}:</span>
                      <a
                        href={lnk.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-[#38BDF8] hover:underline"
                      >
                        {lnk.url}
                      </a>
                    </div>
                  ))}
                </div>

                <ol className="space-y-2.5">
                  {OPENROUTER_GUIDE_STEPS.map((s) => (
                    <li key={s.step} className="p-2.5 rounded bg-[#060709] border border-[#262A33]">
                      <div className="font-semibold text-[#E4E7EC]">
                        {s.step}. {s.title}
                      </div>
                      <div className="text-[#94A3B8] mt-0.5">{s.detail}</div>
                    </li>
                  ))}
                </ol>

                <div className="p-3 rounded bg-amber-500/10 border border-amber-500/30 text-amber-200">
                  Important Notice: Free models on OpenRouter have usage restrictions, availability limits, and rate limits. ONYX never promises unlimited free API access and never silently switches to paid models.
                </div>
              </div>
            ) : tutorialModalProvider === 'gemini' ? (
              <div className="space-y-3 text-xs text-[#94A3B8]">
                <p className="text-[#E2E8F0]">
                  Google Gemini runs securely on the ONYX backend using the official `@google/genai` SDK.
                </p>
                <p>1. Obtain a key from Google AI Studio (https://aistudio.google.com/apikey).</p>
                <p>2. Configure `GEMINI_API_KEY` in the server `.env` or AI Studio **Settings &gt; Secrets** panel.</p>
                <p>3. Click **Test Connection** in Control Centre to run a live latency and authentication check.</p>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-[#94A3B8]">
                <p className="text-[#E2E8F0]">
                  Local Offline Mode ({tutorialModalProvider === 'ollama' ? 'Ollama' : 'LM Studio'})
                </p>
                <p>1. Install Ollama (https://ollama.com) or LM Studio (https://lmstudio.ai) on your Windows machine.</p>
                <p>2. Pull a model locally (for example `ollama run llama3.2`) and ensure the local server is running (`127.0.0.1:11434` or `127.0.0.1:1234`).</p>
                <p>3. Click **Test Connection** in ONYX to verify offline reachability — zero internet or account required.</p>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setTutorialModalProvider(null)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#E4E7EC] text-[#060709] text-xs font-semibold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Understood</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
