import React from 'react';
import { Download } from 'lucide-react';
import type { BoogleView } from '../types';
import { BoogleLogo } from './BoogleLogo';

interface TopBarProps {
  activeView: BoogleView;
  hasActiveResult: boolean;
  searchesCount: number;
  favouritesCount: number;
  isInstalled: boolean;
  onNavigate: (view: BoogleView) => void;
  onOpenInstall: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  hasActiveResult,
  searchesCount,
  favouritesCount,
  isInstalled,
  onNavigate,
  onOpenInstall,
}) => {
  const navItems: Array<{ id: BoogleView; label: string; disabled?: boolean }> = [
    { id: 'home', label: 'Search' },
    { id: 'results', label: 'Answer', disabled: !hasActiveResult },
    { id: 'searches', label: `Searches (${searchesCount})` },
    { id: 'favourites', label: `Favourites (${favouritesCount})` },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 rounded-md"
          aria-label="Boogle It Home"
        >
          <BoogleLogo size="header" />
        </button>

        {/* Zone 2: Clean Single-Line Text Navigation Links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors tabular-nums focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
                  item.disabled
                    ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                    : isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-blue-600 dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenInstall}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>{isInstalled ? 'Offline Export' : 'Download Boogle'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
