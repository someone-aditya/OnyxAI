import React, { useState } from 'react';
import { Archive, CheckCircle2, Lock, LogOut, Shield } from 'lucide-react';
import type { UserAccountSession, WebsiteRoute } from '../../shared/types/onyx.ts';

interface AuthPagesProps {
  mode: 'login' | 'signup';
  accountSession: UserAccountSession | null;
  onAuthenticated: (token: string, user: UserAccountSession) => void;
  onUpdateSession: (user: UserAccountSession) => void;
  onLogout: () => Promise<void>;
  onNavigate: (route: WebsiteRoute) => void;
  onLaunchWorkspace: () => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  mode,
  accountSession,
  onAuthenticated,
  onUpdateSession,
  onLogout,
  onNavigate,
  onLaunchWorkspace,
}) => {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, displayName, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Authentication failed.');
      } else {
        onAuthenticated(data.token, data.user);
      }
    } catch {
      setErrorMsg('Unable to reach authentication service.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSync = async (enabled: boolean) => {
    const token = localStorage.getItem('onyx_auth_token') || '';
    const res = await fetch('/api/auth/sync-preference', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ enabled }),
    });
    if (res.ok) {
      const data = await res.json();
      onUpdateSession(data.user);
    }
  };

  const handleCreateVerifiedBackup = async () => {
    const res = await fetch('/api/backups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: `Account Backup (${accountSession?.email})`,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSnapshotNotice(
        `Snapshot "${data.backup.label}" saved (${data.backup.conversationsCount} conversations, ${data.backup.sizeBytes} bytes).`,
      );
    }
  };

  if (accountSession) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 space-y-6">
        <div className="p-8 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-6">
          <div className="flex items-center justify-between border-b border-[#262A33] pb-5">
            <div>
              <div className="text-xs font-mono text-[#38BDF8]">Authenticated Optional ONYX Account</div>
              <h1 className="text-2xl font-display font-bold text-[#E4E7EC] mt-1">
                {accountSession.displayName}
              </h1>
              <div className="text-xs text-[#94A3B8]">{accountSession.email}</div>
            </div>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171A20] border border-[#262A33] text-xs text-[#E2E8F0] hover:border-red-400/50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

          <div className="p-4 rounded-lg bg-[#060709] border border-[#262A33] flex items-center justify-between gap-4 text-xs">
            <div>
              <div className="font-semibold text-[#E4E7EC]">Optional Synchronization Preference</div>
              <div className="text-[#94A3B8] mt-0.5">
                Signing in never silently uploads local files. Explicitly toggle synchronization or create manual versioned backups below.
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleToggleSync(!accountSession.cloudSyncEnabled)}
              className={`px-3.5 py-2 rounded font-semibold whitespace-nowrap shrink-0 ${
                accountSession.cloudSyncEnabled
                  ? 'bg-[#38BDF8] text-[#060709]'
                  : 'bg-[#171A20] border border-[#262A33] text-[#E2E8F0]'
              }`}
            >
              {accountSession.cloudSyncEnabled ? 'Sync Enabled' : 'Local-Only Mode'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleCreateVerifiedBackup()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#171A20] border border-[#262A33] text-xs font-medium text-[#E4E7EC] hover:border-[#38BDF8]"
            >
              <Archive className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Create Versioned Backup Now</span>
            </button>
            <button
              type="button"
              onClick={onLaunchWorkspace}
              className="px-5 py-2.5 rounded-lg bg-[#E4E7EC] text-[#060709] text-xs font-semibold hover:bg-white"
            >
              Return to ONYX Workspace
            </button>
          </div>

          {snapshotNotice && (
            <div className="p-3 rounded bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{snapshotNotice}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <div className="p-8 rounded-xl bg-[#0F1014] border border-[#262A33] space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#38BDF8]">
            <Lock className="w-3.5 h-3.5" />
            <span>Optional Account System</span>
          </div>
          <h1 className="text-2xl font-display font-bold text-[#E4E7EC]">
            {mode === 'login' ? 'Sign In to ONYX' : 'Create Optional ONYX Account'}
          </h1>
          <p className="text-xs text-[#94A3B8]">
            ONYX works locally without an account. Create one only if you want profile management and versioned backup preferences.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {mode === 'signup' && (
            <div>
              <label className="block text-[#94A3B8] mb-1">Display Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Aditya"
                className="w-full px-3.5 py-2.5 rounded-md bg-[#060709] border border-[#262A33] text-[#E2E8F0] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>
          )}

          <div>
            <label className="block text-[#94A3B8] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full px-3.5 py-2.5 rounded-md bg-[#060709] border border-[#262A33] text-[#E2E8F0] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[#94A3B8]">Password (min 8 characters)</label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() =>
                    setRecoveryNotice(
                      'Local-First Recovery: In Phase 1 local storage mode, password resets are performed locally via `.onyx-data` admin reset without sending external emails.',
                    )
                  }
                  className="text-[#38BDF8] hover:underline"
                >
                  Password Recovery
                </button>
              )}
            </div>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-md bg-[#060709] border border-[#262A33] text-[#E2E8F0] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded bg-red-500/10 border border-red-500/30 text-red-300">
              {errorMsg}
            </div>
          )}

          {recoveryNotice && (
            <div className="p-3 rounded bg-[#060709] border border-[#262A33] text-[#94A3B8]">
              {recoveryNotice}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#E4E7EC] text-[#060709] font-semibold hover:bg-white transition-colors"
          >
            {submitting
              ? 'Authenticating...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#262A33] flex items-center justify-between text-xs text-[#94A3B8]">
          <span>
            {mode === 'login' ? 'Need an optional account?' : 'Already registered?'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate(mode === 'login' ? 'signup' : 'login')}
            className="text-[#38BDF8] hover:underline font-medium"
          >
            {mode === 'login' ? 'Sign Up' : 'Sign In'}
          </button>
        </div>

        <div className="p-3 rounded bg-[#060709] border border-[#262A33] flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
            <Shield className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Prefer zero accounts?</span>
          </span>
          <button
            type="button"
            onClick={onLaunchWorkspace}
            className="text-[#E4E7EC] hover:underline font-medium"
          >
            Use Locally Now
          </button>
        </div>
      </div>
    </div>
  );
};
