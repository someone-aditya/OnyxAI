export type FaceState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'happy'
  | 'serious'
  | 'error'
  | 'executing'
  | 'private';

export interface FaceCustomization {
  faceColor: string;
  eyeColor: string;
  particleDensity: 'low' | 'balanced' | 'high';
  animationIntensity: number; // 0.2 to 1.5
  wireframeOpacity: number; // 0.1 to 0.9
  faceScale: number; // 0.8 to 1.25
  visualEffects: boolean;
}

export type ProviderId = 'gemini' | 'openrouter' | 'custom' | 'ollama' | 'lmstudio';

export interface ProviderStatus {
  id: ProviderId;
  name: string;
  mode: 'online' | 'offline';
  configured: boolean;
  reachable: boolean;
  statusText: string;
  latencyMs: number | null;
  phaseStatus: 'operational' | 'phase-2-adapter';
  endpoint: string;
  lastChecked: string | null;
  errorDetail?: string;
}

export interface AIModelItem {
  id: string;
  name: string;
  provider: ProviderId;
  tier: 'free' | 'paid' | 'local';
  capabilities: Array<'text' | 'streaming' | 'vision' | 'audio' | 'tools' | 'reasoning'>;
  contextWindow: string;
  isDefault?: boolean;
  isFavorite?: boolean;
  available: boolean;
  notes: string;
}

export interface MessageAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl?: string;
  textPreview?: string;
}

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  modelUsed?: string;
  providerUsed?: ProviderId;
  attachments?: MessageAttachment[];
  taskSteps?: Array<{ title: string; status: 'pending' | 'running' | 'completed' | 'blocked' }>;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  pinned: boolean;
  profileId: string;
  messages: ConversationMessage[];
}

export interface VoiceSettings {
  enabled: boolean;
  continuousMode: boolean;
  pushToTalkKey: string;
  ttsEnabled: boolean;
  voiceGenderPreference: 'neutral' | 'female' | 'male';
  speed: number;
  pitch: number;
  language: 'en-US' | 'hi-IN' | 'hinglish';
  personality: 'Professional' | 'Friendly' | 'Creative' | 'Technical' | 'Minimal' | 'Humorous';
  responseLength: 'concise' | 'balanced' | 'detailed';
  formality: 'formal' | 'casual';
  whisperMode: boolean;
}

export interface PermissionPolicy {
  microphone: boolean;
  screenCapture: boolean;
  fileSystemRead: boolean;
  fileSystemWriteConfirmationRequired: boolean;
  appLaunchConfirmationRequired: boolean;
  clipboardAccess: boolean;
  backgroundTasks: boolean;
}

export interface SystemTelemetry {
  runtimeEnvironment: 'electron-windows' | 'electron-posix' | 'node-backend';
  platform: string;
  arch: string;
  hostname: string;
  cpuModel: string;
  cpuCores: number;
  cpuUsagePercent: number;
  ramTotalGb: number;
  ramUsedGb: number;
  ramUsagePercent: number;
  storageTotalGb: number | null;
  storageFreeGb: number | null;
  uptimeSeconds: number;
  networkOnline: boolean;
  desktopVersion: string;
  websiteVersion: string;
  backendVersion: string;
  cloudConfigVersion: string;
  timestamp: string;
}

export interface MemoryEntry {
  id: string;
  category: 'preference' | 'project' | 'context' | 'note';
  title: string;
  content: string;
  approvedByUser: boolean;
  createdAt: string;
}

export interface BackupSnapshot {
  id: string;
  label: string;
  createdAt: string;
  conversationsCount: number;
  memoriesCount: number;
  sizeBytes: number;
}

export interface UserAccountSession {
  id: string;
  email: string;
  displayName: string;
  cloudSyncEnabled: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  category: 'security' | 'ai' | 'automation' | 'storage' | 'release' | 'auth';
  action: string;
  outcome: 'allowed' | 'blocked' | 'error' | 'info';
  detail: string;
}

export type ControlCentreSection =
  | 'providers'
  | 'models'
  | 'voice'
  | 'face'
  | 'appearance'
  | 'memory'
  | 'privacy'
  | 'permissions'
  | 'computer-control'
  | 'integrations'
  | 'plugins'
  | 'accounts'
  | 'backups'
  | 'updates'
  | 'monitor'
  | 'developer';

export type WebsiteRoute =
  | 'home'
  | 'features'
  | 'live-preview'
  | 'download'
  | 'docs'
  | 'creator'
  | 'changelog'
  | 'support'
  | 'login'
  | 'signup';
