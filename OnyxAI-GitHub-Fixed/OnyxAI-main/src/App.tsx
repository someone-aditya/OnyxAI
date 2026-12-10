import React, { useEffect, useState } from 'react';
import { DesktopApp } from '../desktop/renderer/DesktopApp.tsx';
import type { UserAccountSession, WebsiteRoute } from '../shared/types/onyx.ts';
import { WebsiteApp } from '../website/WebsiteApp.tsx';

export default function App() {
  const buildTarget = import.meta.env.VITE_BUILD_TARGET || 'unified';
  const urlSurface =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('surface')
      : null;

  const initialSurface: 'website' | 'desktop' | 'everywhere' =
    urlSurface === 'everywhere'
      ? 'everywhere'
      : Boolean(typeof window !== 'undefined' && window.onyxDesktop) ||
          buildTarget === 'desktop' ||
          urlSurface === 'desktop'
        ? 'desktop'
        : 'website';

  const [activeSurface, setActiveSurface] = useState<'website' | 'desktop' | 'everywhere'>(
    initialSurface,
  );
  const [websiteRoute, setWebsiteRoute] = useState<WebsiteRoute>('home');
  const [accountSession, setAccountSession] = useState<UserAccountSession | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('onyx_auth_token');
    if (!token) return;
    void fetch('/api/auth/session', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.user) setAccountSession(d.user);
      })
      .catch(() => undefined);
  }, []);

  const handleAuthenticated = (token: string, user: UserAccountSession) => {
    localStorage.setItem('onyx_auth_token', token);
    setAccountSession(user);
  };

  const handleLogout = async () => {
    const token = localStorage.getItem('onyx_auth_token');
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    }
    localStorage.removeItem('onyx_auth_token');
    setAccountSession(null);
  };

  if (activeSurface === 'everywhere') {
    return (
      <DesktopApp
        everywhereOnly
        accountSession={accountSession}
        onLogoutAccount={handleLogout}
      />
    );
  }

  if (activeSurface === 'desktop') {
    return (
      <DesktopApp
        onReturnToWebsite={
          buildTarget === 'desktop' ? undefined : () => setActiveSurface('website')
        }
        onOpenWebsiteAuth={() => {
          setWebsiteRoute('login');
          setActiveSurface('website');
        }}
        accountSession={accountSession}
        onLogoutAccount={handleLogout}
      />
    );
  }

  return (
    <WebsiteApp
      route={websiteRoute}
      onNavigate={(r) => {
        setWebsiteRoute(r);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onLaunchDesktopWorkspace={() => setActiveSurface('desktop')}
      accountSession={accountSession}
      onAuthenticated={handleAuthenticated}
      onUpdateSession={setAccountSession}
      onLogout={handleLogout}
    />
  );
}
