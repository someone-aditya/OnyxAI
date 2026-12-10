import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AuditLogEntry,
  BackupSnapshot,
  Conversation,
  MemoryEntry,
  UserAccountSession,
} from '../../shared/types/onyx.ts';

interface StoredAccountRecord {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  salt: string;
  cloudSyncEnabled: boolean;
  createdAt: string;
}

interface StoredBackupData {
  meta: BackupSnapshot;
  conversations: Conversation[];
  memories: MemoryEntry[];
}

interface SupportTicket {
  id: string;
  email: string;
  category: string;
  message: string;
  createdAt: string;
}

interface DatabaseSchema {
  conversations: Conversation[];
  deletedConversations: Conversation[];
  memories: MemoryEntry[];
  accounts: StoredAccountRecord[];
  sessions: Record<string, string>; // token -> accountId
  backups: StoredBackupData[];
  auditLogs: AuditLogEntry[];
  supportTickets: SupportTicket[];
}

const DATA_DIR = path.resolve(process.cwd(), '.onyx-data');
const DB_FILE = path.join(DATA_DIR, 'onyx-local-db.json');

function createInitialDb(): DatabaseSchema {
  const now = new Date().toISOString();
  return {
    conversations: [
      {
        id: 'conv_welcome_phase1',
        title: 'ONYX Foundation Briefing',
        createdAt: now,
        updatedAt: now,
        pinned: true,
        profileId: 'default',
        messages: [
          {
            id: 'msg_welcome_1',
            role: 'assistant',
            content:
              'Good evening. ONYX Phase 1 Foundation is initialized. Local storage, real-time system telemetry, 3D Digital Human Face topology, and server-side Gemini intelligence routing are active. How may I assist you?',
            timestamp: now,
            modelUsed: 'onyx-system',
          },
        ],
      },
    ],
    deletedConversations: [],
    memories: [
      {
        id: 'mem_arch_1',
        category: 'project',
        title: 'ONYX Ecosystem Architecture',
        content: 'Modular monorepo separating Official Website, Windows Electron Shell, Shared Contracts, and Local Node Service Layer.',
        approvedByUser: true,
        createdAt: now,
      },
    ],
    accounts: [],
    sessions: {},
    backups: [],
    auditLogs: [
      {
        id: 'aud_boot_1',
        timestamp: now,
        category: 'security',
        action: 'Local Storage Initialized',
        outcome: 'info',
        detail: 'Initialized atomic local JSON persistence store in .onyx-data without external cloud dependencies.',
      },
    ],
    supportTickets: [],
  };
}

class LocalOnyxDatabase {
  private data: DatabaseSchema;

  constructor() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = { ...createInitialDb(), ...(JSON.parse(raw) as Partial<DatabaseSchema>) };
      } catch {
        this.data = createInitialDb();
        this.persist();
      }
    } else {
      this.data = createInitialDb();
      this.persist();
    }
  }

  private persist(): void {
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  }

  addAuditLog(
    category: AuditLogEntry['category'],
    action: string,
    outcome: AuditLogEntry['outcome'],
    detail: string,
  ): AuditLogEntry {
    const entry: AuditLogEntry = {
      id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      timestamp: new Date().toISOString(),
      category,
      action,
      outcome,
      detail,
    };
    this.data.auditLogs.unshift(entry);
    this.data.auditLogs = this.data.auditLogs.slice(0, 150);
    this.persist();
    return entry;
  }

  getAuditLogs(): AuditLogEntry[] {
    return this.data.auditLogs;
  }

  getConversations(): Conversation[] {
    return this.data.conversations;
  }

  getDeletedConversations(): Conversation[] {
    return this.data.deletedConversations;
  }

  upsertConversation(conversation: Conversation): Conversation {
    const idx = this.data.conversations.findIndex((c) => c.id === conversation.id);
    const updated = { ...conversation, updatedAt: new Date().toISOString() };
    if (idx >= 0) {
      this.data.conversations[idx] = updated;
    } else {
      this.data.conversations.unshift(updated);
    }
    this.persist();
    return updated;
  }

  deleteConversation(id: string): boolean {
    const idx = this.data.conversations.findIndex((c) => c.id === id);
    if (idx < 0) return false;
    const [removed] = this.data.conversations.splice(idx, 1);
    this.data.deletedConversations.unshift(removed);
    this.data.deletedConversations = this.data.deletedConversations.slice(0, 30);
    this.addAuditLog('storage', 'Conversation Soft-Deleted', 'info', `Moved "${removed.title}" to Recovery Centre.`);
    this.persist();
    return true;
  }

  restoreDeletedConversation(id: string): Conversation | null {
    const idx = this.data.deletedConversations.findIndex((c) => c.id === id);
    if (idx < 0) return null;
    const [restored] = this.data.deletedConversations.splice(idx, 1);
    this.data.conversations.unshift(restored);
    this.addAuditLog('storage', 'Conversation Restored', 'allowed', `Recovered "${restored.title}" from Recovery Centre.`);
    this.persist();
    return restored;
  }

  getMemories(): MemoryEntry[] {
    return this.data.memories;
  }

  addMemory(entry: Omit<MemoryEntry, 'id' | 'createdAt'>): MemoryEntry {
    const created: MemoryEntry = {
      ...entry,
      id: `mem_${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    this.data.memories.unshift(created);
    this.addAuditLog('storage', 'Memory Stored', 'allowed', `User-approved memory saved: "${created.title}".`);
    this.persist();
    return created;
  }

  deleteMemory(id: string): boolean {
    const before = this.data.memories.length;
    this.data.memories = this.data.memories.filter((m) => m.id !== id);
    if (this.data.memories.length !== before) {
      this.addAuditLog('storage', 'Memory Removed', 'info', `Deleted memory item ${id}.`);
      this.persist();
      return true;
    }
    return false;
  }

  createBackupSnapshot(label: string): BackupSnapshot {
    const payloadStr = JSON.stringify({
      conversations: this.data.conversations,
      memories: this.data.memories,
    });
    const meta: BackupSnapshot = {
      id: `bkp_${crypto.randomUUID().slice(0, 8)}`,
      label: label.trim() || `Manual Snapshot ${new Date().toLocaleTimeString()}`,
      createdAt: new Date().toISOString(),
      conversationsCount: this.data.conversations.length,
      memoriesCount: this.data.memories.length,
      sizeBytes: Buffer.byteLength(payloadStr, 'utf-8'),
    };
    this.data.backups.unshift({
      meta,
      conversations: structuredClone(this.data.conversations),
      memories: structuredClone(this.data.memories),
    });
    this.data.backups = this.data.backups.slice(0, 20);
    this.addAuditLog('storage', 'Versioned Backup Created', 'allowed', `Snapshot "${meta.label}" (${meta.sizeBytes} bytes).`);
    this.persist();
    return meta;
  }

  listBackups(): BackupSnapshot[] {
    return this.data.backups.map((b) => b.meta);
  }

  restoreBackupSnapshot(backupId: string): BackupSnapshot | null {
    const found = this.data.backups.find((b) => b.meta.id === backupId);
    if (!found) return null;
    this.data.conversations = structuredClone(found.conversations);
    this.data.memories = structuredClone(found.memories);
    this.addAuditLog('storage', 'Snapshot Restored', 'allowed', `Restored state from "${found.meta.label}".`);
    this.persist();
    return found.meta;
  }

  registerAccount(email: string, displayName: string, password: string): { token: string; user: UserAccountSession } {
    const normalizedEmail = email.trim().toLowerCase();
    if (this.data.accounts.some((a) => a.email === normalizedEmail)) {
      throw new Error('An ONYX account with this email already exists.');
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
    const record: StoredAccountRecord = {
      id: `usr_${crypto.randomUUID().slice(0, 10)}`,
      email: normalizedEmail,
      displayName: displayName.trim() || normalizedEmail.split('@')[0],
      passwordHash,
      salt,
      cloudSyncEnabled: false,
      createdAt: new Date().toISOString(),
    };
    this.data.accounts.push(record);
    const token = crypto.randomBytes(32).toString('hex');
    this.data.sessions[token] = record.id;
    this.addAuditLog('auth', 'Account Registered', 'allowed', `Created optional ONYX account for ${record.email}.`);
    this.persist();
    return {
      token,
      user: {
        id: record.id,
        email: record.email,
        displayName: record.displayName,
        cloudSyncEnabled: record.cloudSyncEnabled,
        createdAt: record.createdAt,
      },
    };
  }

  loginAccount(email: string, password: string): { token: string; user: UserAccountSession } {
    const normalizedEmail = email.trim().toLowerCase();
    const record = this.data.accounts.find((a) => a.email === normalizedEmail);
    if (!record) {
      throw new Error('Invalid email or password.');
    }
    const candidateHash = crypto.scryptSync(password, record.salt, 64).toString('hex');
    const valid = crypto.timingSafeEqual(
      Buffer.from(candidateHash, 'hex'),
      Buffer.from(record.passwordHash, 'hex'),
    );
    if (!valid) {
      this.addAuditLog('auth', 'Failed Login Attempt', 'blocked', `Invalid credentials for ${normalizedEmail}.`);
      throw new Error('Invalid email or password.');
    }
    const token = crypto.randomBytes(32).toString('hex');
    this.data.sessions[token] = record.id;
    this.addAuditLog('auth', 'Account Signed In', 'allowed', `Authenticated session for ${record.email}.`);
    this.persist();
    return {
      token,
      user: {
        id: record.id,
        email: record.email,
        displayName: record.displayName,
        cloudSyncEnabled: record.cloudSyncEnabled,
        createdAt: record.createdAt,
      },
    };
  }

  getAccountByToken(token: string): UserAccountSession | null {
    const accountId = this.data.sessions[token];
    if (!accountId) return null;
    const record = this.data.accounts.find((a) => a.id === accountId);
    if (!record) return null;
    return {
      id: record.id,
      email: record.email,
      displayName: record.displayName,
      cloudSyncEnabled: record.cloudSyncEnabled,
      createdAt: record.createdAt,
    };
  }

  setCloudSyncPreference(token: string, enabled: boolean): UserAccountSession | null {
    const accountId = this.data.sessions[token];
    if (!accountId) return null;
    const record = this.data.accounts.find((a) => a.id === accountId);
    if (!record) return null;
    record.cloudSyncEnabled = enabled;
    this.addAuditLog(
      'auth',
      'Optional Cloud Sync Updated',
      'info',
      `Sync set to ${enabled ? 'ENABLED' : 'LOCAL-ONLY'} for ${record.email}.`,
    );
    this.persist();
    return {
      id: record.id,
      email: record.email,
      displayName: record.displayName,
      cloudSyncEnabled: record.cloudSyncEnabled,
      createdAt: record.createdAt,
    };
  }

  logoutToken(token: string): void {
    delete this.data.sessions[token];
    this.persist();
  }

  addSupportTicket(email: string, category: string, message: string): SupportTicket {
    const ticket: SupportTicket = {
      id: `SUP-${Date.now().toString(36).toUpperCase()}`,
      email: email.trim(),
      category: category.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
    };
    this.data.supportTickets.unshift(ticket);
    this.persist();
    return ticket;
  }
}

export const onyxDb = new LocalOnyxDatabase();
