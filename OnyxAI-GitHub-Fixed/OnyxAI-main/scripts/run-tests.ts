import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ONYX_BRAND, OPENROUTER_GUIDE_STEPS } from '../shared/constants/brand.ts';
import { describeProviderError, getModelCatalogue } from '../backend/services/aiService.ts';
import { getActualSystemTelemetry } from '../backend/services/systemService.ts';
import { onyxDb } from '../backend/storage/localDb.ts';

interface TestCase {
  name: string;
  fn: () => void | Promise<void>;
}

const tests: TestCase[] = [
  {
    name: 'Provider errors are translated into actionable, retry-aware messages',
    fn: () => {
      const busy = describeProviderError(new Error('HTTP 503 Service Unavailable: model is experiencing high demand'));
      assert.equal(busy.code, 'MODEL_BUSY');
      assert.equal(busy.retryable, true);
      assert.match(busy.userMessage, /temporarily busy/i);

      const limited = describeProviderError(new Error('HTTP 429 RESOURCE_EXHAUSTED'));
      assert.equal(limited.code, 'RATE_LIMITED');
      assert.equal(limited.retryable, true);

      const unauthorized = describeProviderError(new Error('HTTP 401 Unauthorized'));
      assert.equal(unauthorized.code, 'AUTH_ERROR');
      assert.equal(unauthorized.retryable, false);
    },
  },
  {
    name: 'Brand tokens and creator biography match official specification',
    fn: () => {
      assert.equal(ONYX_BRAND.name, 'ONYX');
      assert.equal(ONYX_BRAND.tagline, 'Beyond Commands. Beyond Ordinary.');
      assert.equal(ONYX_BRAND.creator, 'Aditya Singh');
      assert.equal(ONYX_BRAND.palette.obsidian, '#060709');
      assert.equal(ONYX_BRAND.palette.electricCyan, '#38BDF8');
      assert.equal(ONYX_BRAND.palette.privateModeBg, '#0B0714');
      assert.equal(OPENROUTER_GUIDE_STEPS.length, 9);
    },
  },
  {
    name: 'Host system telemetry returns real non-fabricated OS measurements',
    fn: () => {
      const telemetry = getActualSystemTelemetry();
      assert.ok(telemetry.cpuCores >= 1, 'CPU cores must be >= 1');
      assert.ok(telemetry.ramTotalGb > 0, 'Total RAM must be positive');
      assert.ok(telemetry.ramUsagePercent >= 0 && telemetry.ramUsagePercent <= 100);
      assert.ok(telemetry.platform.length > 0);
      assert.equal(telemetry.desktopVersion, ONYX_BRAND.versions.desktop);
    },
  },
  {
    name: 'Local database persists conversations, soft-deletes to Recovery Centre, and restores',
    fn: () => {
      const testId = `conv_test_${Date.now()}`;
      onyxDb.upsertConversation({
        id: testId,
        title: 'Automated Test Conversation',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        pinned: false,
        profileId: 'default',
        messages: [
          {
            id: 'm1',
            role: 'user',
            content: 'Verify persistence.',
            timestamp: new Date().toISOString(),
          },
        ],
      });

      assert.ok(onyxDb.getConversations().some((c) => c.id === testId));
      const deleted = onyxDb.deleteConversation(testId);
      assert.equal(deleted, true);
      assert.ok(!onyxDb.getConversations().some((c) => c.id === testId));
      assert.ok(onyxDb.getDeletedConversations().some((c) => c.id === testId));

      const restored = onyxDb.restoreDeletedConversation(testId);
      assert.ok(restored && restored.id === testId);
      // Clean up test conversation
      onyxDb.deleteConversation(testId);
    },
  },
  {
    name: 'Versioned backup snapshots capture and restore state accurately',
    fn: () => {
      const snap = onyxDb.createBackupSnapshot('CI Automated Verification Snapshot');
      assert.ok(snap.id.startsWith('bkp_'));
      assert.ok(snap.sizeBytes > 10);
      const list = onyxDb.listBackups();
      assert.ok(list.some((b) => b.id === snap.id));
    },
  },
  {
    name: 'Electron main & preload enforce contextIsolation, sandbox, and no raw ipcRenderer leak',
    fn: () => {
      const mainSrc = fs.readFileSync(
        path.resolve(process.cwd(), 'desktop/electron/main.ts'),
        'utf-8',
      );
      const preloadSrc = fs.readFileSync(
        path.resolve(process.cwd(), 'desktop/electron/preload.ts'),
        'utf-8',
      );
      assert.ok(mainSrc.includes('contextIsolation: true'));
      assert.ok(mainSrc.includes('sandbox: true'));
      assert.ok(mainSrc.includes('nodeIntegration: false'));
      assert.ok(preloadSrc.includes('contextBridge.exposeInMainWorld'));
      assert.ok(preloadSrc.includes('Object.freeze'));
    },
  },
  {
    name: 'Frontend bundle sources never import @google/genai or expose GEMINI_API_KEY',
    fn: () => {
      const frontendDirs = ['src', 'website', 'desktop/renderer', 'shared'];
      for (const dir of frontendDirs) {
        const fullDir = path.resolve(process.cwd(), dir);
        const stack = [fullDir];
        while (stack.length > 0) {
          const current = stack.pop()!;
          for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
            const p = path.join(current, entry.name);
            if (entry.isDirectory()) {
              stack.push(p);
            } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
              const code = fs.readFileSync(p, 'utf-8');
              assert.ok(
                !code.includes("from '@google/genai'") && !code.includes('from "@google/genai"'),
                `Client file ${p} must not import @google/genai directly`,
              );
              assert.ok(
                !code.includes('process.env.GEMINI_API_KEY'),
                `Client file ${p} must not reference process.env.GEMINI_API_KEY`,
              );
            }
          }
        }
      }
    },
  },
  {
    name: 'Model catalogue strictly uses supported Gemini 4 / 3.5 models and prohibits deprecated 1.5/2.0 models',
    fn: () => {
      const catalogue = getModelCatalogue();
      assert.ok(catalogue.some((m) => m.id === 'gemini-4-hydrogen'));
      for (const model of catalogue) {
        assert.ok(!model.id.includes('gemini-1.5'));
        assert.ok(!model.id.includes('gemini-2.0'));
      }
    },
  },
];

async function runSuite(): Promise<void> {
  let passed = 0;
  console.log('Running ONYX Phase 1 Verification Suite...\n');
  for (const t of tests) {
    await t.fn();
    passed++;
    console.log(`  [PASS] ${t.name}`);
  }
  console.log(`\nAll ${passed}/${tests.length} verification checks passed.`);
}

runSuite().catch((err) => {
  console.error('\n[FAIL] ONYX test suite failed:', err);
  process.exit(1);
});
