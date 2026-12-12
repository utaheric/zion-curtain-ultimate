import type { ReactNode } from 'react';
import {
  BookOpen,
  ClipboardList,
  Layers,
  Sun,
  Moon,
  SlidersHorizontal,
  Download,
} from 'lucide-react';
import type { AppConfig } from '../types';
import type { AppTab } from '../hooks/useHashRoute';

interface LayoutProps {
  config: AppConfig;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenCoachMode: () => void;
  onOpenInstall: () => void;
  hasCustomEdits: boolean;
  isStandalone: boolean;
  children: ReactNode;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof BookOpen }[] = [
  { id: 'plays', label: 'Set Plays', icon: ClipboardList },
  { id: 'glossary', label: 'Glossary', icon: BookOpen },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
];

export function Layout({
  config,
  activeTab,
  onSelectTab,
  isDark,
  onToggleTheme,
  onOpenCoachMode,
  onOpenInstall,
  hasCustomEdits,
  isStandalone,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Athletic Header */}
      <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)] border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onSelectTab('plays')}
            className="flex items-center gap-2.5 text-left min-w-0 group rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 cursor-pointer"
          >
            <img
              src="./icons/icon.svg"
              alt={config.shortName}
              className="w-9 h-9 rounded-xl shrink-0 shadow-sm ring-1 ring-black/10 dark:ring-white/10"
            />
            <div className="min-w-0">
              <div className="font-extrabold tracking-tight text-base sm:text-lg leading-tight truncate text-slate-900 dark:text-white group-hover:text-[var(--accent)] transition-colors">
                {config.title}
              </div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {config.subtitle}
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Utility Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            {!isStandalone && (
              <button
                type="button"
                onClick={onOpenInstall}
                title="Install App on Phone"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Install</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 pt-4 pb-6">
        {children}
      </main>

      {/* Subtle Team Footer with Coach Mode */}
      <footer className="max-w-5xl w-full mx-auto px-3 sm:px-6 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-8 border-t border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold truncate">{config.shortName}</span>
        <button
          type="button"
          onClick={onOpenCoachMode}
          title="Coach Mode: Add, Edit & Export JSON"
          className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[var(--accent)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Coach Mode</span>
          {hasCustomEdits && (
            <span
              aria-label="Unsaved local edits"
              className="w-2 h-2 rounded-full bg-[var(--accent)]"
            />
          )}
        </button>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3 h-16">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)] cursor-pointer ${
                  active
                    ? 'text-[var(--accent)]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <div
                  className={`px-4 py-1 rounded-full transition-colors ${
                    active ? 'bg-orange-500/15 dark:bg-orange-500/20' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
