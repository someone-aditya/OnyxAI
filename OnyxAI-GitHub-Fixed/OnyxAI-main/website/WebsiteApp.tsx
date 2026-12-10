import React from 'react';
import { ONYX_BRAND } from '../shared/constants/brand.ts';
import type { UserAccountSession, WebsiteRoute } from '../shared/types/onyx.ts';
import { AuthPages } from './pages/AuthPages.tsx';
import { DocsAndSupportPages } from './pages/DocsAndSupportPages.tsx';
import { MarketingPages } from './pages/MarketingPages.tsx';

interface WebsiteAppProps {
  route: WebsiteRoute;
  onNavigate: (route: WebsiteRoute) => void;
  onLaunchDesktopWorkspace: () => void;
  accountSession: UserAccountSession | null;
  onAuthenticated: (token: string, user: UserAccountSession) => void;
  onUpdateSession: (user: UserAccountSession) => void;
  onLogout: () => Promise<void>;
}

export const WebsiteApp: React.FC<WebsiteAppProps> = ({
  route,
  onNavigate,
  onLaunchDesktopWorkspace,
  accountSession,
  onAuthenticated,
  onUpdateSession,
  onLogout,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#060709] text-[#E2E8F0]">
      {/* Strict 3-Zone Top Navigation Bar Contract */}
      <header className="sticky top-0 z-30 h-16 px-6 border-b border-[#262A33] bg-[#060709]/95 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean wordmark element */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display font-bold text-lg tracking-[0.18em] text-[#E4E7EC] hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          {ONYX_BRAND.name}
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#94A3B8]">
          {(
            [
              ['features', 'Features'],
              ['live-preview', 'Live Preview'],
              ['download', 'Download'],
              ['docs', 'Documentation'],
              ['creator', 'Creator'],
            ] as Array<[WebsiteRoute, string]>
          ).map(([target, label]) => (
            <button
              key={target}
              type="button"
              onClick={() => onNavigate(target)}
              className={`hover:text-[#E4E7EC] transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                route === target
                  ? 'text-[#E4E7EC] border-b border-[#38BDF8]'
                  : ''
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onLaunchDesktopWorkspace}
            className="px-4 py-2 rounded-lg bg-[#E4E7EC] text-[#060709] text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            Launch Workspace
          </button>
        </div>
      </header>

      {/* Mobile Compact Navigation Strip */}
      <div className="md:hidden px-4 py-2 border-b border-[#262A33] bg-[#0F1014] flex items-center gap-4 overflow-x-auto text-xs text-[#94A3B8]">
        {(
          [
            ['home', 'Home'],
            ['features', 'Features'],
            ['live-preview', 'Preview'],
            ['download', 'Download'],
            ['docs', 'Docs'],
            ['creator', 'Creator'],
            ['changelog', 'Changelog'],
            ['support', 'Support'],
            ['login', accountSession ? 'Account' : 'Login'],
          ] as Array<[WebsiteRoute, string]>
        ).map(([target, label]) => (
          <button
            key={target}
            type="button"
            onClick={() => onNavigate(target)}
            className={`whitespace-nowrap shrink-0 ${
              route === target ? 'text-[#38BDF8] font-medium' : ''
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {(route === 'home' ||
          route === 'features' ||
          route === 'live-preview' ||
          route === 'download' ||
          route === 'creator') && (
          <MarketingPages
            route={route}
            onNavigate={onNavigate}
            onLaunchDesktopWorkspace={onLaunchDesktopWorkspace}
          />
        )}

        {(route === 'docs' || route === 'changelog' || route === 'support') && (
          <DocsAndSupportPages route={route} />
        )}

        {(route === 'login' || route === 'signup') && (
          <AuthPages
            mode={route}
            accountSession={accountSession}
            onAuthenticated={onAuthenticated}
            onUpdateSession={onUpdateSession}
            onLogout={onLogout}
            onNavigate={onNavigate}
            onLaunchWorkspace={onLaunchDesktopWorkspace}
          />
        )}
      </main>

      {/* Quiet Complete Footer Offering Direct Navigation Across All 10 Pages */}
      <footer className="border-t border-[#262A33] bg-[#060709] py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-1.5">
            <div className="font-display font-bold tracking-[0.18em] text-[#E4E7EC] text-sm">
              {ONYX_BRAND.name}
            </div>
            <p className="text-xs text-[#94A3B8]">
              {ONYX_BRAND.tagline} Created by {ONYX_BRAND.creator}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#94A3B8]">
            {(
              [
                ['home', 'Home'],
                ['features', 'Features'],
                ['live-preview', 'Live Preview'],
                ['download', 'Download'],
                ['docs', 'Documentation'],
                ['creator', 'About Creator'],
                ['changelog', 'Changelog'],
                ['support', 'Support'],
                ['login', accountSession ? 'Account Profile' : 'Login'],
                ['signup', 'Sign Up'],
              ] as Array<[WebsiteRoute, string]>
            ).map(([target, label]) => (
              <button
                key={target}
                type="button"
                onClick={() => onNavigate(target)}
                className="hover:text-[#E4E7EC] transition-colors whitespace-nowrap"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
