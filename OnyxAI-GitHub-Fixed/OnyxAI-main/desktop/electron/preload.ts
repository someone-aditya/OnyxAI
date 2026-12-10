import { contextBridge, ipcRenderer } from 'electron';
import {
  ONYX_IPC_CHANNELS,
  type AutomationRequestPayload,
  type OnyxDesktopBridge,
} from '../../shared/ipc/contracts.js';
import type { PermissionPolicy, ProviderId } from '../../shared/types/onyx.js';

const secureDesktopBridge: OnyxDesktopBridge = {
  isElectron: true,
  platform: process.platform,
  getTelemetry: () => ipcRenderer.invoke(ONYX_IPC_CHANNELS.SYSTEM_GET_TELEMETRY),
  minimizeWindow: () => ipcRenderer.invoke(ONYX_IPC_CHANNELS.WINDOW_MINIMIZE),
  maximizeWindow: () => ipcRenderer.invoke(ONYX_IPC_CHANNELS.WINDOW_MAXIMIZE),
  closeWindow: () => ipcRenderer.invoke(ONYX_IPC_CHANNELS.WINDOW_CLOSE),
  toggleEverywhereOverlay: () => ipcRenderer.invoke(ONYX_IPC_CHANNELS.WINDOW_TOGGLE_EVERYWHERE),
  hasProviderSecret: (provider: ProviderId) =>
    ipcRenderer.invoke(ONYX_IPC_CHANNELS.VAULT_HAS_SECRET, provider),
  requestAutomation: (payload: AutomationRequestPayload, policy: PermissionPolicy) =>
    ipcRenderer.invoke(ONYX_IPC_CHANNELS.AUTOMATION_REQUEST_ACTION, payload, policy),
  checkForUpdates: (channel: 'stable' | 'beta' | 'dev') =>
    ipcRenderer.invoke(ONYX_IPC_CHANNELS.UPDATER_CHECK, channel),
};

contextBridge.exposeInMainWorld('onyxDesktop', Object.freeze(secureDesktopBridge));
