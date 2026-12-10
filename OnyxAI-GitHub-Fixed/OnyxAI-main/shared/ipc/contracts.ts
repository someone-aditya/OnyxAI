import type { PermissionPolicy, ProviderId, SystemTelemetry } from '../types/onyx.ts';

export const ONYX_IPC_CHANNELS = {
  SYSTEM_GET_TELEMETRY: 'onyx:system:get-telemetry',
  WINDOW_MINIMIZE: 'onyx:window:minimize',
  WINDOW_MAXIMIZE: 'onyx:window:maximize',
  WINDOW_CLOSE: 'onyx:window:close',
  WINDOW_TOGGLE_EVERYWHERE: 'onyx:window:toggle-everywhere',
  VAULT_HAS_SECRET: 'onyx:vault:has-secret',
  VAULT_SET_SECRET: 'onyx:vault:set-secret',
  VAULT_DELETE_SECRET: 'onyx:vault:delete-secret',
  AUTOMATION_REQUEST_ACTION: 'onyx:automation:request-action',
  UPDATER_CHECK: 'onyx:updater:check',
  UPDATER_INSTALL: 'onyx:updater:install',
} as const;

export interface AutomationRequestPayload {
  actionType:
    | 'open-url'
    | 'open-explorer'
    | 'check-storage'
    | 'create-project-folder'
    | 'launch-app';
  target: string;
  userConfirmed: boolean;
}

export interface AutomationActionResult {
  executed: boolean;
  requiresConfirmation: boolean;
  message: string;
  auditId: string;
}

export interface UpdaterStatusPayload {
  supportedInCurrentRuntime: boolean;
  currentVersion: string;
  channel: 'stable' | 'beta' | 'dev';
  updateAvailable: boolean;
  latestVersion: string | null;
  releaseNotes: string[];
  statusMessage: string;
  checkedAt: string;
}

export interface OnyxDesktopBridge {
  readonly isElectron: boolean;
  readonly platform: string;
  getTelemetry: () => Promise<SystemTelemetry>;
  minimizeWindow: () => Promise<void>;
  maximizeWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  toggleEverywhereOverlay: () => Promise<boolean>;
  hasProviderSecret: (provider: ProviderId) => Promise<boolean>;
  requestAutomation: (
    payload: AutomationRequestPayload,
    policy: PermissionPolicy,
  ) => Promise<AutomationActionResult>;
  checkForUpdates: (channel: 'stable' | 'beta' | 'dev') => Promise<UpdaterStatusPayload>;
}

declare global {
  interface Window {
    onyxDesktop?: OnyxDesktopBridge;
  }
}
