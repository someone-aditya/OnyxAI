import {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  safeStorage,
  shell,
} from 'electron';
import { autoUpdater } from 'electron-updater';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ONYX_BRAND } from '../../shared/constants/brand.js';
import {
  ONYX_IPC_CHANNELS,
  type AutomationActionResult,
  type AutomationRequestPayload,
  type UpdaterStatusPayload,
} from '../../shared/ipc/contracts.js';
import type { PermissionPolicy, ProviderId, SystemTelemetry } from '../../shared/types/onyx.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let mainWindow: BrowserWindow | null = null;
let everywhereWindow: BrowserWindow | null = null;

function getVaultFilePath(): string {
  return path.join(app.getPath('userData'), 'onyx-credential-vault.json');
}

function readEncryptedVault(): Record<string, string> {
  const vaultPath = getVaultFilePath();
  if (!fs.existsSync(vaultPath)) {
    return {};
  }
  try {
    return JSON.parse(fs.readFileSync(vaultPath, 'utf-8')) as Record<string, string>;
  } catch {
    return {};
  }
}

function writeEncryptedVault(vault: Record<string, string>): void {
  const vaultPath = getVaultFilePath();
  fs.mkdirSync(path.dirname(vaultPath), { recursive: true });
  fs.writeFileSync(vaultPath, JSON.stringify(vault, null, 2), { mode: 0o600 });
}

function collectNativeTelemetry(): SystemTelemetry {
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;

  let idleTotal = 0;
  let tickTotal = 0;
  for (const cpu of cpus) {
    for (const value of Object.values(cpu.times)) {
      tickTotal += value;
    }
    idleTotal += cpu.times.idle;
  }
  const cpuUsagePercent = tickTotal > 0 ? Math.round(((tickTotal - idleTotal) / tickTotal) * 100) : 0;

  let storageTotalGb: number | null = null;
  let storageFreeGb: number | null = null;
  try {
    const stats = fs.statfsSync(app.getPath('userData'));
    storageTotalGb = Number(((stats.blocks * stats.bsize) / 1024 ** 3).toFixed(1));
    storageFreeGb = Number(((stats.bavail * stats.bsize) / 1024 ** 3).toFixed(1));
  } catch {
    storageTotalGb = null;
    storageFreeGb = null;
  }

  return {
    runtimeEnvironment: process.platform === 'win32' ? 'electron-windows' : 'electron-posix',
    platform: `${os.type()} ${os.release()}`,
    arch: os.arch(),
    hostname: os.hostname(),
    cpuModel: cpus[0]?.model ?? 'System Processor',
    cpuCores: cpus.length,
    cpuUsagePercent,
    ramTotalGb: Number((totalMem / 1024 ** 3).toFixed(1)),
    ramUsedGb: Number((usedMem / 1024 ** 3).toFixed(1)),
    ramUsagePercent: Math.round((usedMem / totalMem) * 100),
    storageTotalGb,
    storageFreeGb,
    uptimeSeconds: Math.floor(os.uptime()),
    networkOnline: Object.values(os.networkInterfaces())
      .flat()
      .some((iface) => Boolean(iface && !iface.internal)),
    desktopVersion: app.getVersion() || ONYX_BRAND.versions.desktop,
    websiteVersion: ONYX_BRAND.versions.website,
    backendVersion: ONYX_BRAND.versions.backend,
    cloudConfigVersion: ONYX_BRAND.versions.cloudConfig,
    timestamp: new Date().toISOString(),
  };
}

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 720,
    backgroundColor: ONYX_BRAND.palette.obsidian,
    title: 'ONYX',
    frame: false,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  // Security: deny unexpected popup windows and open external https URLs via OS browser only
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devServerUrl = process.env.ONYX_DEV_SERVER_URL || 'http://localhost:3000/?surface=desktop';
  if (!app.isPackaged) {
    void mainWindow.loadURL(devServerUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'), {
      query: { surface: 'desktop' },
    });
  }
}

function toggleEverywhereWindow(): boolean {
  if (everywhereWindow && !everywhereWindow.isDestroyed()) {
    if (everywhereWindow.isVisible()) {
      everywhereWindow.hide();
      return false;
    }
    everywhereWindow.show();
    return true;
  }

  everywhereWindow = new BrowserWindow({
    width: 380,
    height: 460,
    alwaysOnTop: true,
    frame: false,
    transparent: false,
    resizable: false,
    skipTaskbar: true,
    backgroundColor: ONYX_BRAND.palette.obsidian,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  const devServerUrl = process.env.ONYX_DEV_SERVER_URL || 'http://localhost:3000/?surface=everywhere';
  if (!app.isPackaged) {
    void everywhereWindow.loadURL(devServerUrl);
  } else {
    void everywhereWindow.loadFile(path.join(__dirname, '../../dist/index.html'), {
      query: { surface: 'everywhere' },
    });
  }
  return true;
}

function registerSecureIpcHandlers(): void {
  ipcMain.handle(ONYX_IPC_CHANNELS.SYSTEM_GET_TELEMETRY, () => collectNativeTelemetry());

  ipcMain.handle(ONYX_IPC_CHANNELS.WINDOW_MINIMIZE, () => {
    mainWindow?.minimize();
  });

  ipcMain.handle(ONYX_IPC_CHANNELS.WINDOW_MAXIMIZE, () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  ipcMain.handle(ONYX_IPC_CHANNELS.WINDOW_CLOSE, () => {
    mainWindow?.close();
  });

  ipcMain.handle(ONYX_IPC_CHANNELS.WINDOW_TOGGLE_EVERYWHERE, () => toggleEverywhereWindow());

  ipcMain.handle(ONYX_IPC_CHANNELS.VAULT_HAS_SECRET, (_event, provider: ProviderId) => {
    const vault = readEncryptedVault();
    return Boolean(vault[provider]);
  });

  ipcMain.handle(
    ONYX_IPC_CHANNELS.VAULT_SET_SECRET,
    (_event, provider: ProviderId, rawSecret: string) => {
      if (!safeStorage.isEncryptionAvailable()) {
        throw new Error('OS credential encryption (DPAPI/Keychain) is unavailable on this host.');
      }
      const encrypted = safeStorage.encryptString(rawSecret.trim()).toString('base64');
      const vault = readEncryptedVault();
      vault[provider] = encrypted;
      writeEncryptedVault(vault);
      return true;
    },
  );

  ipcMain.handle(ONYX_IPC_CHANNELS.VAULT_DELETE_SECRET, (_event, provider: ProviderId) => {
    const vault = readEncryptedVault();
    delete vault[provider];
    writeEncryptedVault(vault);
    return true;
  });

  ipcMain.handle(
    ONYX_IPC_CHANNELS.AUTOMATION_REQUEST_ACTION,
    async (
      _event,
      payload: AutomationRequestPayload,
      policy: PermissionPolicy,
    ): Promise<AutomationActionResult> => {
      const auditId = `aud_${Date.now()}`;
      if (policy.appLaunchConfirmationRequired && !payload.userConfirmed) {
        return {
          executed: false,
          requiresConfirmation: true,
          message: 'Explicit user confirmation is required before executing native OS automation.',
          auditId,
        };
      }

      if (payload.actionType === 'open-url') {
        if (!payload.target.startsWith('https://')) {
          return {
            executed: false,
            requiresConfirmation: false,
            message: 'Blocked non-HTTPS URL for security.',
            auditId,
          };
        }
        await shell.openExternal(payload.target);
        return {
          executed: true,
          requiresConfirmation: false,
          message: `Opened ${payload.target} in default system browser.`,
          auditId,
        };
      }

      if (payload.actionType === 'open-explorer') {
        const safeDir = app.getPath('documents');
        await shell.openPath(safeDir);
        return {
          executed: true,
          requiresConfirmation: false,
          message: `Opened File Explorer at ${safeDir}.`,
          auditId,
        };
      }

      if (payload.actionType === 'create-project-folder') {
        const sanitized = payload.target.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48) || 'onyx-project';
        const targetDir = path.join(app.getPath('documents'), 'ONYX-Workspace', sanitized);
        fs.mkdirSync(targetDir, { recursive: true });
        return {
          executed: true,
          requiresConfirmation: false,
          message: `Created project folder at ${targetDir}.`,
          auditId,
        };
      }

      return {
        executed: false,
        requiresConfirmation: false,
        message: `Action "${payload.actionType}" is registered for Phase 4 native Windows automation expansion.`,
        auditId,
      };
    },
  );

  ipcMain.handle(
    ONYX_IPC_CHANNELS.UPDATER_CHECK,
    async (_event, channel: 'stable' | 'beta' | 'dev'): Promise<UpdaterStatusPayload> => {
      autoUpdater.autoDownload = false;
      autoUpdater.allowPrerelease = channel !== 'stable';
      autoUpdater.allowDowngrade = false;

      if (!app.isPackaged) {
        return {
          supportedInCurrentRuntime: false,
          currentVersion: ONYX_BRAND.versions.desktop,
          channel,
          updateAvailable: false,
          latestVersion: null,
          releaseNotes: [],
          statusMessage:
            'Running unpacked development build. Automatic NSIS updates execute only in signed packaged releases.',
          checkedAt: new Date().toISOString(),
        };
      }

      try {
        const checkResult = await autoUpdater.checkForUpdates();
        const latestVersion = checkResult?.updateInfo?.version ?? null;
        const updateAvailable = Boolean(
          latestVersion && latestVersion !== app.getVersion(),
        );
        return {
          supportedInCurrentRuntime: true,
          currentVersion: app.getVersion(),
          channel,
          updateAvailable,
          latestVersion,
          releaseNotes: updateAvailable ? [`Release ${latestVersion} verified via GitHub Releases.`] : [],
          statusMessage: updateAvailable
            ? 'An ONYX update is available!'
            : 'ONYX Desktop is up to date on this channel.',
          checkedAt: new Date().toISOString(),
        };
      } catch (err) {
        return {
          supportedInCurrentRuntime: true,
          currentVersion: app.getVersion(),
          channel,
          updateAvailable: false,
          latestVersion: null,
          releaseNotes: [],
          statusMessage: err instanceof Error ? err.message : 'Update check failed.',
          checkedAt: new Date().toISOString(),
        };
      }
    },
  );

  ipcMain.handle(ONYX_IPC_CHANNELS.UPDATER_INSTALL, () => {
    if (app.isPackaged) {
      autoUpdater.quitAndInstall(false, true);
    }
  });
}

app.whenReady().then(() => {
  registerSecureIpcHandlers();
  createMainWindow();

  // Global shortcut for ONYX Everywhere floating assistant
  globalShortcut.register('Alt+Space', () => {
    toggleEverywhereWindow();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
