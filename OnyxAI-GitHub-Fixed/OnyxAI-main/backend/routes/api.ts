import express, { type Request, type Response } from 'express';
import { ONYX_BRAND } from '../../shared/constants/brand.ts';
import type { Conversation, ProviderId } from '../../shared/types/onyx.ts';
import {
  checkProviderStatuses,
  describeProviderError,
  getModelCatalogue,
  streamAssistantResponse,
} from '../services/aiService.ts';
import { getActualSystemTelemetry } from '../services/systemService.ts';
import { onyxDb } from '../storage/localDb.ts';

export const apiRouter = express.Router();

// System Telemetry & Health
apiRouter.get('/system/telemetry', (_req: Request, res: Response) => {
  res.json(getActualSystemTelemetry());
});

apiRouter.get('/system/versions', (_req: Request, res: Response) => {
  res.json({
    brand: ONYX_BRAND.name,
    tagline: ONYX_BRAND.tagline,
    creator: ONYX_BRAND.creator,
    versions: ONYX_BRAND.versions,
    remoteConfig: {
      announcement: 'ONYX Phase 1 Foundation active — Independent Website & Windows Electron Shell ready for GitHub CI/CD synchronization.',
      maintenanceMode: false,
      channels: ['stable', 'beta', 'dev'],
    },
  });
});

// Providers & Models
apiRouter.get('/providers/status', async (req: Request, res: Response) => {
  try {
    const provider = req.query.provider as ProviderId | undefined;
    const statuses = await checkProviderStatuses(provider);
    res.json({ providers: statuses });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to inspect provider statuses.',
    });
  }
});

apiRouter.get('/models', (_req: Request, res: Response) => {
  res.json({ models: getModelCatalogue() });
});

// Streaming AI Chat (SSE)
apiRouter.post('/ai/stream', async (req: Request, res: Response) => {
  const {
    modelId = 'gemini-4-hydrogen',
    provider = 'gemini',
    message,
    history = [],
    attachments = [],
    personality = 'Professional',
    responseLength = 'balanced',
    formality = 'formal',
  } = req.body ?? {};

  if (!message || typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ error: 'Message text is required.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const approvedMemories = onyxDb
    .getMemories()
    .filter((m) => m.approvedByUser)
    .map((m) => `${m.title}: ${m.content}`);

  try {
    onyxDb.addAuditLog(
      'ai',
      `Model Inference (${provider}:${modelId})`,
      'allowed',
      `Dispatched user request (${message.trim().slice(0, 64)}) strictly to ${provider}.`,
    );

    const fullText = await streamAssistantResponse(
      {
        modelId,
        provider,
        message: message.trim(),
        history,
        attachments,
        personality,
        responseLength,
        formality,
        approvedMemories,
      },
      (delta) => {
        res.write(`data: ${JSON.stringify({ type: 'delta', text: delta })}\n\n`);
      },
    );

    res.write(`data: ${JSON.stringify({ type: 'done', fullText })}\n\n`);
    res.end();
  } catch (err) {
    const info = describeProviderError(err);
    // Keep detailed provider diagnostics in the local audit log; the chat UI gets
    // a clear message plus a structured code and retry hint.
    onyxDb.addAuditLog('ai', `Inference Error (${provider})`, 'error', `${info.code}: ${info.detail}`);
    if (!res.destroyed) {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        error: info.userMessage,
        code: info.code,
        retryable: info.retryable,
        detail: info.detail,
      })}\n\n`);
      res.end();
    }
  }
});

// Conversations & Recovery
apiRouter.get('/conversations', (_req: Request, res: Response) => {
  res.json({
    conversations: onyxDb.getConversations(),
    deletedConversations: onyxDb.getDeletedConversations(),
  });
});

apiRouter.post('/conversations', (req: Request, res: Response) => {
  const conv = req.body as Conversation;
  if (!conv || !conv.id || !conv.title) {
    res.status(400).json({ error: 'Valid conversation id and title are required.' });
    return;
  }
  const saved = onyxDb.upsertConversation(conv);
  res.json({ conversation: saved });
});

apiRouter.delete('/conversations/:id', (req: Request, res: Response) => {
  const ok = onyxDb.deleteConversation(String(req.params.id));
  res.json({ deleted: ok });
});

apiRouter.post('/conversations/:id/restore', (req: Request, res: Response) => {
  const restored = onyxDb.restoreDeletedConversation(String(req.params.id));
  if (!restored) {
    res.status(404).json({ error: 'Conversation not found in Recovery Centre.' });
    return;
  }
  res.json({ conversation: restored });
});

// Long-term User-Controlled Memory
apiRouter.get('/memories', (_req: Request, res: Response) => {
  res.json({ memories: onyxDb.getMemories() });
});

apiRouter.post('/memories', (req: Request, res: Response) => {
  const { category = 'preference', title, content, approvedByUser = true } = req.body ?? {};
  if (!title || !content) {
    res.status(400).json({ error: 'Memory title and content are required.' });
    return;
  }
  const created = onyxDb.addMemory({
    category,
    title: String(title),
    content: String(content),
    approvedByUser: Boolean(approvedByUser),
  });
  res.json({ memory: created });
});

apiRouter.delete('/memories/:id', (req: Request, res: Response) => {
  const ok = onyxDb.deleteMemory(String(req.params.id));
  res.json({ deleted: ok });
});

// Backups & Snapshots
apiRouter.get('/backups', (_req: Request, res: Response) => {
  res.json({ backups: onyxDb.listBackups() });
});

apiRouter.post('/backups', (req: Request, res: Response) => {
  const { label = '' } = req.body ?? {};
  const snapshot = onyxDb.createBackupSnapshot(String(label));
  res.json({ backup: snapshot });
});

apiRouter.post('/backups/:id/restore', (req: Request, res: Response) => {
  const restored = onyxDb.restoreBackupSnapshot(String(req.params.id));
  if (!restored) {
    res.status(404).json({ error: 'Backup snapshot not found.' });
    return;
  }
  res.json({ restored, conversations: onyxDb.getConversations(), memories: onyxDb.getMemories() });
});

// Audit Logs
apiRouter.get('/audit-logs', (_req: Request, res: Response) => {
  res.json({ logs: onyxDb.getAuditLogs() });
});

// Optional ONYX Accounts
apiRouter.post('/auth/signup', (req: Request, res: Response) => {
  const { email, displayName, password } = req.body ?? {};
  if (!email || !String(email).includes('@') || !password || String(password).length < 8) {
    res.status(400).json({ error: 'Valid email and a password of at least 8 characters are required.' });
    return;
  }
  try {
    const result = onyxDb.registerAccount(String(email), String(displayName || ''), String(password));
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
  }
});

apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }
  try {
    const result = onyxDb.loginAccount(String(email), String(password));
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Authentication failed.' });
  }
});

apiRouter.get('/auth/session', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) {
    res.json({ user: null });
    return;
  }
  res.json({ user: onyxDb.getAccountByToken(token) });
});

apiRouter.post('/auth/sync-preference', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const user = onyxDb.setCloudSyncPreference(token, Boolean(req.body?.enabled));
  if (!user) {
    res.status(401).json({ error: 'Active account session required.' });
    return;
  }
  res.json({ user });
});

apiRouter.post('/auth/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (token) {
    onyxDb.logoutToken(token);
  }
  res.json({ ok: true });
});

// Support Tickets
apiRouter.post('/support/tickets', (req: Request, res: Response) => {
  const { email, category, message } = req.body ?? {};
  if (!email || !String(email).includes('@') || !message || String(message).trim().length < 10) {
    res.status(400).json({ error: 'Please provide a valid email and a detailed message (at least 10 characters).' });
    return;
  }
  const ticket = onyxDb.addSupportTicket(String(email), String(category || 'General'), String(message));
  res.json({ ticket });
});
