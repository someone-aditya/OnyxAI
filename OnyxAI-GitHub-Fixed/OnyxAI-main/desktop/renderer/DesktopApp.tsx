import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Cpu,
  Globe,
  Layers,
  Minus,
  Settings,
  ShieldAlert,
  Square,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AIModelItem,
  ControlCentreSection,
  Conversation,
  ConversationMessage,
  FaceCustomization,
  FaceState,
  MessageAttachment,
  PermissionPolicy,
  ProviderId,
  ProviderStatus,
  SystemTelemetry,
  UserAccountSession,
  VoiceSettings,
} from '../../shared/types/onyx.ts';
import { OnyxBrandMark } from '../../shared/ui/OnyxBrandMark.tsx';
import { ControlCentreModal } from './components/ControlCentreModal.tsx';
import { ConversationCentre } from './components/ConversationCentre.tsx';
import { DigitalHumanFace } from './components/DigitalHumanFace.tsx';
import { FloatingEverywhereWidget } from './components/FloatingEverywhereWidget.tsx';

interface DesktopAppProps {
  onReturnToWebsite?: () => void;
  onOpenWebsiteAuth?: () => void;
  accountSession: UserAccountSession | null;
  onLogoutAccount: () => Promise<void>;
  everywhereOnly?: boolean;
}

interface BrowserSpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const DesktopApp: React.FC<DesktopAppProps> = ({
  onReturnToWebsite,
  onOpenWebsiteAuth,
  accountSession,
  onLogoutAccount,
  everywhereOnly = false,
}) => {
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: 'conv_boot',
      title: 'ONYX Intelligence Session',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      pinned: true,
      profileId: 'default',
      messages: [
        {
          id: 'msg_boot',
          role: 'assistant',
          content:
            'ONYX Desktop Shell initialized. Ready for conversation, multimodal file inspection, voice synthesis, and local system monitoring.',
          timestamp: new Date().toISOString(),
          modelUsed: 'onyx-foundation',
        },
      ],
    },
  ]);
  const [deletedConversations, setDeletedConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>('conv_boot');

  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [models, setModels] = useState<AIModelItem[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>('gemini-4-hydrogen');

  const [telemetry, setTelemetry] = useState<SystemTelemetry | null>(null);
  const [browserOnline, setBrowserOnline] = useState<boolean>(navigator.onLine);

  const [faceState, setFaceState] = useState<FaceState>('idle');
  const [speechAmplitude, setSpeechAmplitude] = useState<number>(0);
  const [privateMode, setPrivateMode] = useState<boolean>(false);

  const [faceCustomization, setFaceCustomization] = useState<FaceCustomization>({
    faceColor: '#E2E8F0',
    eyeColor: '#38BDF8',
    particleDensity: 'balanced',
    animationIntensity: 1.0,
    wireframeOpacity: 0.34,
    faceScale: 1.0,
    visualEffects: true,
  });

  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>({
    enabled: true,
    continuousMode: false,
    pushToTalkKey: 'Alt+V',
    ttsEnabled: true,
    voiceGenderPreference: 'neutral',
    speed: 1.0,
    pitch: 0.96,
    language: 'en-US',
    personality: 'Professional',
    responseLength: 'balanced',
    formality: 'formal',
    whisperMode: false,
  });

  const [permissions, setPermissions] = useState<PermissionPolicy>({
    microphone: true,
    screenCapture: true,
    fileSystemRead: true,
    fileSystemWriteConfirmationRequired: true,
    appLaunchConfirmationRequired: true,
    clipboardAccess: false,
    backgroundTasks: true,
  });

  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [ttsMuted, setTtsMuted] = useState<boolean>(false);

  const [controlOpen, setControlOpen] = useState<boolean>(false);
  const [controlSection, setControlSection] = useState<ControlCentreSection>('providers');
  const [showFloatingEverywhere, setShowFloatingEverywhere] = useState<boolean>(false);

  const streamAbortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognitionInstance | null>(null);
  const speechEnvelopeTimerRef = useRef<number | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition,
    );

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/conversations');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.conversations) && data.conversations.length > 0) {
        setConversations(data.conversations);
        setActiveConvId((prev) =>
          data.conversations.some((c: Conversation) => c.id === prev)
            ? prev
            : data.conversations[0].id,
        );
      }
      if (Array.isArray(data.deletedConversations)) {
        setDeletedConversations(data.deletedConversations);
      }
    } catch {
      // Offline fallback keeps local memory state intact
    }
  }, []);

  const refreshTelemetry = useCallback(async () => {
    try {
      if (window.onyxDesktop) {
        const nativeData = await window.onyxDesktop.getTelemetry();
        setTelemetry(nativeData);
        return;
      }
      const res = await fetch('/api/system/telemetry');
      if (res.ok) {
        setTelemetry(await res.json());
      }
    } catch {
      // Ignore transient telemetry fetch errors
    }
  }, []);

  const refreshProviders = useCallback(async (target?: ProviderId) => {
    try {
      const q = target ? `?provider=${target}` : '';
      const res = await fetch(`/api/providers/status${q}`);
      if (res.ok) {
        const data = await res.json();
        setProviders(data.providers ?? []);
      }
    } catch {
      // Keep current list on failure
    }
  }, []);

  useEffect(() => {
    void loadConversations();
    void refreshTelemetry();
    void refreshProviders();
    void fetch('/api/models')
      .then((r) => r.json())
      .then((d) => setModels(d.models ?? []))
      .catch(() => undefined);

    const telemetryInterval = window.setInterval(() => {
      void refreshTelemetry();
    }, 10000);

    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.clearInterval(telemetryInterval);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [loadConversations, refreshProviders, refreshTelemetry]);

  const stopSpokenOutput = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (speechEnvelopeTimerRef.current) {
      window.clearInterval(speechEnvelopeTimerRef.current);
      speechEnvelopeTimerRef.current = null;
    }
    setIsSpeaking(false);
    setSpeechAmplitude(0);
    setFaceState((prev) => (prev === 'speaking' ? (privateMode ? 'private' : 'idle') : prev));
  }, [privateMode]);

  const speakResponseText = useCallback(
    (rawText: string) => {
      if (!voiceSettings.ttsEnabled || ttsMuted) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

      stopSpokenOutput();
      const cleaned = rawText.replace(/[*#`_~]/g, '').slice(0, 750);
      if (!cleaned.trim()) return;

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = voiceSettings.language === 'hi-IN' ? 'hi-IN' : 'en-US';
      utterance.rate = voiceSettings.whisperMode ? Math.min(0.92, voiceSettings.speed) : voiceSettings.speed;
      utterance.pitch = voiceSettings.pitch;
      utterance.volume = voiceSettings.whisperMode ? 0.45 : 1.0;

      // Synchronize 3D jaw kinematics strictly to active spoken word boundaries & phoneme cadence
      let activeWordEnergy = 0.45;
      utterance.onstart = () => {
        setIsSpeaking(true);
        setFaceState('speaking');
        speechEnvelopeTimerRef.current = window.setInterval(() => {
          activeWordEnergy = Math.max(0.16, activeWordEnergy * 0.82);
          setSpeechAmplitude(activeWordEnergy);
        }, 55);
      };

      utterance.onboundary = (ev) => {
        const token = cleaned.slice(ev.charIndex, ev.charIndex + (ev.charLength || 5));
        const vowelCount = (token.match(/[aeiouAEIOU]/g) || []).length;
        activeWordEnergy = Math.min(1.0, 0.42 + vowelCount * 0.16);
        setSpeechAmplitude(activeWordEnergy);
      };

      utterance.onend = () => {
        stopSpokenOutput();
      };

      utterance.onerror = () => {
        stopSpokenOutput();
      };

      window.speechSynthesis.speak(utterance);
    },
    [stopSpokenOutput, ttsMuted, voiceSettings],
  );

  const handleToggleListening = useCallback(() => {
    if (!permissions.microphone) {
      setControlSection('permissions');
      setControlOpen(true);
      return;
    }
    if (!speechSupported) return;

    // Interrupt ONYX immediately if speaking when user taps mic
    if (isSpeaking) {
      stopSpokenOutput();
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      setFaceState(privateMode ? 'private' : 'idle');
      return;
    }

    const SpeechCtor =
      (window as unknown as { SpeechRecognition?: new () => BrowserSpeechRecognitionInstance })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => BrowserSpeechRecognitionInstance })
        .webkitSpeechRecognition;

    if (!SpeechCtor) return;

    const recognition = new SpeechCtor();
    recognition.continuous = voiceSettings.continuousMode;
    recognition.interimResults = true;
    recognition.lang = voiceSettings.language === 'hi-IN' ? 'hi-IN' : 'en-US';

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setLiveTranscript(transcript);
    };

    recognition.onerror = () => {
      setIsListening(false);
      setFaceState('error');
    };

    recognition.onend = () => {
      setIsListening(false);
      setFaceState((prev) => (prev === 'listening' ? (privateMode ? 'private' : 'idle') : prev));
    };

    recognitionRef.current = recognition;
    setLiveTranscript('');
    setIsListening(true);
    setFaceState('listening');
    recognition.start();
  }, [isListening, isSpeaking, permissions.microphone, privateMode, speechSupported, stopSpokenOutput, voiceSettings.continuousMode, voiceSettings.language]);

  const activeConversation =
    conversations.find((c) => c.id === activeConvId) || conversations[0];

  const activeModelObj = models.find((m) => m.id === selectedModelId) || {
    id: selectedModelId,
    name: selectedModelId,
    provider: 'gemini' as ProviderId,
  };

  const persistConversation = async (conv: Conversation) => {
    if (privateMode) return; // Private mode keeps turns ephemeral in RAM
    try {
      await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(conv),
      });
    } catch {
      // Offline resilient
    }
  };

  const handleSendMessage = async (text: string, attachments: MessageAttachment[]) => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    setLiveTranscript('');
    stopSpokenOutput();

    const now = new Date().toISOString();
    const userMessage: ConversationMessage = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      content: text,
      timestamp: now,
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    const assistantMsgId = `msg_${Date.now()}_a`;
    const placeholderAssistant: ConversationMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: now,
      modelUsed: activeModelObj.id,
      providerUsed: activeModelObj.provider,
    };

    const updatedTitle =
      activeConversation.messages.length <= 1
        ? text.slice(0, 42) + (text.length > 42 ? '...' : '')
        : activeConversation.title;

    const updatedConv: Conversation = {
      ...activeConversation,
      title: updatedTitle,
      updatedAt: now,
      messages: [...activeConversation.messages, userMessage, placeholderAssistant],
    };

    setConversations((prev) =>
      prev.map((c) => (c.id === updatedConv.id ? updatedConv : c)),
    );

    if (!browserOnline && activeModelObj.provider !== 'ollama' && activeModelObj.provider !== 'lmstudio') {
      const offlineWarning =
        'Network connection unavailable. Cloud AI inference was halted to preserve conversation integrity. Switch to a configured local Ollama or LM Studio model in Control Centre -> Model Manager for offline operation.';
      const failedConv: Conversation = {
        ...updatedConv,
        messages: updatedConv.messages.map((m) =>
          m.id === assistantMsgId ? { ...m, content: offlineWarning } : m,
        ),
      };
      setConversations((prev) => prev.map((c) => (c.id === failedConv.id ? failedConv : c)));
      setFaceState('error');
      return;
    }

    setIsStreaming(true);
    setFaceState('thinking');

    const controller = new AbortController();
    streamAbortRef.current = controller;

    try {
      const historyForApi = activeConversation.messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

      const response = await fetch('/api/ai/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: activeModelObj.id,
          provider: activeModelObj.provider,
          message: text,
          history: historyForApi,
          attachments,
          personality: voiceSettings.personality,
          responseLength: voiceSettings.responseLength,
          formality: voiceSettings.formality,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`HTTP ${response.status} returned from intelligence router.`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const ev of events) {
          const line = ev.trim();
          if (!line.startsWith('data: ')) continue;
          const payload = JSON.parse(line.slice(6)) as {
            type: 'delta' | 'done' | 'error';
            text?: string;
            fullText?: string;
            error?: string;
            code?: string;
            retryable?: boolean;
            detail?: string;
          };

          if (payload.type === 'delta' && payload.text) {
            accumulated += payload.text;
            setConversations((prev) =>
              prev.map((c) =>
                c.id === updatedConv.id
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsgId ? { ...m, content: accumulated } : m,
                      ),
                    }
                  : c,
              ),
            );
          } else if (payload.type === 'error') {
            const detail = payload.detail ? `\nError code: ${payload.code || 'PROVIDER_ERROR'}\nDetails: ${payload.detail}` : '';
            throw new Error(`${payload.error || 'The AI provider reported an error.'}${detail}`);
          }
        }
      }

      const finalConv: Conversation = {
        ...updatedConv,
        updatedAt: new Date().toISOString(),
        messages: updatedConv.messages.map((m) =>
          m.id === assistantMsgId ? { ...m, content: accumulated } : m,
        ),
      };
      setConversations((prev) => prev.map((c) => (c.id === finalConv.id ? finalConv : c)));
      await persistConversation(finalConv);

      setIsStreaming(false);
      setFaceState(privateMode ? 'private' : 'idle');
      speakResponseText(accumulated);
    } catch (err) {
      setIsStreaming(false);
      if ((err as Error)?.name === 'AbortError') {
        setFaceState(privateMode ? 'private' : 'idle');
        return;
      }
      const errText = err instanceof Error ? err.message : 'Inference request failed.';
      setFaceState('error');
      setConversations((prev) =>
        prev.map((c) =>
          c.id === updatedConv.id
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: `⚠️ ${errText}` } : m,
                ),
              }
            : c,
        ),
      );
    }
  };

  const handleStopStreaming = () => {
    streamAbortRef.current?.abort();
    setIsStreaming(false);
    setFaceState(privateMode ? 'private' : 'idle');
  };

  const handleNewConversation = async () => {
    const now = new Date().toISOString();
    const created: Conversation = {
      id: `conv_${Date.now()}`,
      title: 'New ONYX Session',
      createdAt: now,
      updatedAt: now,
      pinned: false,
      profileId: 'default',
      messages: [
        {
          id: `msg_${Date.now()}`,
          role: 'assistant',
          content: 'New session ready. Specify your objective or attach an artifact for review.',
          timestamp: now,
          modelUsed: activeModelObj.id,
        },
      ],
    };
    setConversations((prev) => [created, ...prev]);
    setActiveConvId(created.id);
    await persistConversation(created);
  };

  const handleDeleteConversation = async (id: string) => {
    const target = conversations.find((c) => c.id === id);
    if (!target || conversations.length <= 1) return;
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    setDeletedConversations((prev) => [target, ...prev]);
    if (activeConvId === id) {
      setActiveConvId(remaining[0].id);
    }
    await fetch(`/api/conversations/${id}`, { method: 'DELETE' }).catch(() => undefined);
  };

  const handleRestoreConversation = async (id: string) => {
    const res = await fetch(`/api/conversations/${id}/restore`, { method: 'POST' });
    if (res.ok) {
      await loadConversations();
    }
  };

  const handleTogglePin = async (id: string) => {
    const target = conversations.find((c) => c.id === id);
    if (!target) return;
    const updated = { ...target, pinned: !target.pinned };
    setConversations((prev) => prev.map((c) => (c.id === id ? updated : c)));
    await persistConversation(updated);
  };

  if (everywhereOnly) {
    return (
      <div className="w-screen h-screen bg-[#060709]">
        <FloatingEverywhereWidget
          faceState={faceState}
          speechAmplitude={speechAmplitude}
          customization={faceCustomization}
          isListening={isListening}
          onToggleListening={handleToggleListening}
          onQuickCommand={(cmd) => void handleSendMessage(cmd, [])}
          onClose={() => void window.onyxDesktop?.toggleEverywhereOverlay()}
        />
      </div>
    );
  }

  return (
    <div
      className={`h-screen w-screen flex flex-col overflow-hidden ${
        privateMode ? 'bg-[#0B0714]' : 'bg-[#060709]'
      } text-[#E2E8F0]`}
    >
      {/* Top Desktop Application Shell Bar */}
      <header className="h-13 px-4 border-b border-[#262A33] bg-[#060709] flex items-center justify-between gap-4 shrink-0">
        {/* Left: Brand + Return to Website (when in Web Preview) */}
        <div className="flex items-center gap-4 min-w-0">
          <OnyxBrandMark size={24} />

          <div className="hidden md:flex items-center gap-2 text-xs text-[#94A3B8]">
            <span>·</span>
            <span className="inline-flex items-center gap-1.5">
              {browserOnline ? (
                <Wifi className="w-3.5 h-3.5 text-[#38BDF8]" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>{browserOnline ? 'Online Mode' : 'Offline Local Mode'}</span>
            </span>
            {privateMode && (
              <>
                <span>·</span>
                <span className="text-[#A78BFA] font-medium">Private Enclave</span>
              </>
            )}
          </div>
        </div>

        {/* Center: Active Model Selector & Real Host Telemetry */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setControlSection('models');
              setControlOpen(true);
            }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#0F1014] border border-[#262A33] hover:border-[#38BDF8]/60 text-xs text-[#E4E7EC] transition-colors whitespace-nowrap shrink-0"
          >
            <Cpu className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span className="font-mono">{activeModelObj.name}</span>
          </button>

          {telemetry && (
            <button
              type="button"
              onClick={() => {
                setControlSection('monitor');
                setControlOpen(true);
              }}
              title="Open Live Host System Monitor"
              className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#0F1014] border border-[#262A33] hover:border-[#38BDF8]/50 text-xs text-[#94A3B8] font-mono tabular-nums whitespace-nowrap shrink-0"
            >
              <Activity className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>CPU {telemetry.cpuUsagePercent}%</span>
              <span>·</span>
              <span>RAM {telemetry.ramUsagePercent}%</span>
            </button>
          )}
        </div>

        {/* Right: Quick Controls, Profile, Control Centre, Window Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {isStreaming && (
            <button
              type="button"
              onClick={handleStopStreaming}
              title="Global Emergency Stop"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-red-500/20 border border-red-500/50 text-xs text-red-300 hover:bg-red-500/30 whitespace-nowrap shrink-0"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Emergency Stop</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowFloatingEverywhere((p) => !p)}
            title="Toggle ONYX Everywhere Floating Assistant"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs transition-colors whitespace-nowrap shrink-0 ${
              showFloatingEverywhere
                ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                : 'bg-[#0F1014] border-[#262A33] text-[#94A3B8] hover:text-[#E4E7EC]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Everywhere</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setControlSection('accounts');
              setControlOpen(true);
            }}
            title="Profile & Optional Account"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#0F1014] border border-[#262A33] text-xs text-[#E2E8F0] hover:border-[#38BDF8]/50 whitespace-nowrap shrink-0"
          >
            <User className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span className="hidden xl:inline">
              {accountSession ? accountSession.displayName : 'Local Profile'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setControlSection('providers');
              setControlOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#171A20] border border-[#262A33] text-xs font-medium text-[#E4E7EC] hover:border-[#38BDF8]/60 whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Control Centre</span>
          </button>

          {onReturnToWebsite && !window.onyxDesktop && (
            <button
              type="button"
              onClick={onReturnToWebsite}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0F1014] border border-[#262A33] text-xs text-[#94A3B8] hover:text-[#E4E7EC] whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Official Website</span>
            </button>
          )}

          {window.onyxDesktop && (
            <div className="flex items-center gap-1 pl-2 border-l border-[#262A33]">
              <button
                type="button"
                onClick={() => void window.onyxDesktop?.minimizeWindow()}
                aria-label="Minimize window"
                className="p-1.5 rounded hover:bg-[#171A20] text-[#94A3B8]"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void window.onyxDesktop?.maximizeWindow()}
                aria-label="Maximize window"
                className="p-1.5 rounded hover:bg-[#171A20] text-[#94A3B8]"
              >
                <Square className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => void window.onyxDesktop?.closeWindow()}
                aria-label="Close window"
                className="p-1.5 rounded hover:bg-red-500/20 text-[#94A3B8] hover:text-red-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Cinematic Split Interface: Left Conversation Centre | Right 3D Digital Human Face */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        <section className="lg:col-span-7 min-h-0 flex flex-col order-2 lg:order-1">
          <ConversationCentre
            conversations={conversations}
            activeConversation={activeConversation}
            onSelectConversation={setActiveConvId}
            onNewConversation={() => void handleNewConversation()}
            onDeleteConversation={(id) => void handleDeleteConversation(id)}
            onTogglePinConversation={(id) => void handleTogglePin(id)}
            onSendMessage={(txt, att) => void handleSendMessage(txt, att)}
            onRetryMessage={(txt, att) => void handleSendMessage(txt, att)}
            isStreaming={isStreaming}
            onStopStreaming={handleStopStreaming}
            isListening={isListening}
            liveTranscript={liveTranscript}
            speechSupported={speechSupported}
            onToggleListening={handleToggleListening}
            isSpeaking={isSpeaking}
            ttsMuted={ttsMuted}
            onToggleTtsMute={() => {
              if (!ttsMuted) stopSpokenOutput();
              setTtsMuted((p) => !p);
            }}
            onStopSpeaking={stopSpokenOutput}
          />
        </section>

        <section className="lg:col-span-5 h-64 lg:h-full min-h-0 relative order-1 lg:order-2 border-b lg:border-b-0 border-[#262A33]">
          <DigitalHumanFace
            state={privateMode && faceState === 'idle' ? 'private' : faceState}
            speechAmplitude={speechAmplitude}
            customization={faceCustomization}
            onUpdateCustomization={setFaceCustomization}
          />
        </section>
      </main>

      {/* ONYX Everywhere Floating Assistant Preview */}
      {showFloatingEverywhere && (
        <FloatingEverywhereWidget
          faceState={privateMode && faceState === 'idle' ? 'private' : faceState}
          speechAmplitude={speechAmplitude}
          customization={faceCustomization}
          isListening={isListening}
          onToggleListening={handleToggleListening}
          onQuickCommand={(cmd) => void handleSendMessage(cmd, [])}
          onClose={() => setShowFloatingEverywhere(false)}
        />
      )}

      {/* 16-Section ONYX Control Centre Modal */}
      <ControlCentreModal
        isOpen={controlOpen}
        initialSection={controlSection}
        onClose={() => setControlOpen(false)}
        providers={providers}
        onRefreshProviders={refreshProviders}
        models={models}
        selectedModelId={selectedModelId}
        onSelectModel={setSelectedModelId}
        onAddCustomModel={(m) => setModels((prev) => [...prev, m])}
        voiceSettings={voiceSettings}
        onUpdateVoiceSettings={setVoiceSettings}
        onTestVoice={() =>
          speakResponseText(
            'ONYX voice synthesis calibrated. Beyond Commands. Beyond Ordinary.',
          )
        }
        faceCustomization={faceCustomization}
        onUpdateFaceCustomization={setFaceCustomization}
        faceState={faceState}
        onPreviewFaceState={setFaceState}
        privateMode={privateMode}
        onTogglePrivateMode={() => {
          setPrivateMode((prev) => {
            const next = !prev;
            setFaceState(next ? 'private' : 'idle');
            return next;
          });
        }}
        permissions={permissions}
        onUpdatePermissions={setPermissions}
        telemetry={telemetry}
        onRefreshTelemetry={refreshTelemetry}
        deletedConversations={deletedConversations}
        onRestoreDeletedConversation={handleRestoreConversation}
        onReloadConversations={loadConversations}
        accountSession={accountSession}
        onOpenWebsiteAuth={() => {
          setControlOpen(false);
          onOpenWebsiteAuth?.();
        }}
        onLogoutAccount={onLogoutAccount}
      />
    </div>
  );
};
