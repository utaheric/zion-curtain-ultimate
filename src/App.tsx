import { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import rawConfig from './data/config.json';
import type { AppConfig } from './types';
import { useAppData } from './hooks/useAppData';
import { useHashRoute } from './hooks/useHashRoute';
import { useTheme } from './hooks/useTheme';
import { Layout } from './components/Layout';
import { GlossaryView } from './components/GlossaryView';
import { PlaysView } from './components/PlaysView';
import { FlashcardsView } from './components/FlashcardsView';
import { CoachModeDrawer } from './components/CoachModeDrawer';
import { InstallModal } from './components/InstallModal';

const config = rawConfig as AppConfig;
const INSTALL_BANNER_DISMISSED_KEY = 'zcu_install_banner_dismissed_v1';

export default function App() {
  const {
    terms,
    plays,
    hasCustomGlossary,
    hasCustomPlays,
    saveTerm,
    deleteTerm,
    savePlay,
    deletePlay,
    resetGlossary,
    resetPlays,
    exportGlossaryJson,
    exportPlaysJson,
  } = useAppData();

  const {
    tab,
    termId,
    playId,
    navigateToTab,
    navigateToTerm,
    navigateToPlay,
  } = useHashRoute();

  const { isDark, toggleTheme } = useTheme();
  const [coachOpen, setCoachOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);

  const [isStandalone] = useState<boolean>(() => {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
    );
  });

  const [showInstallBanner, setShowInstallBanner] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(INSTALL_BANNER_DISMISSED_KEY);
    } catch {
      return true;
    }
  });

  // Apply branding accent CSS custom properties from config.json
  useEffect(() => {
    document.documentElement.style.setProperty('--accent', config.accentColor);
    document.documentElement.style.setProperty('--accent-hover', config.accentHover);
    document.title = `${config.title} — ${config.subtitle}`;
  }, []);

  const dismissBanner = () => {
    setShowInstallBanner(false);
    try {
      localStorage.setItem(INSTALL_BANNER_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <Layout
      config={config}
      activeTab={tab}
      onSelectTab={navigateToTab}
      isDark={isDark}
      onToggleTheme={toggleTheme}
      onOpenCoachMode={() => setCoachOpen(true)}
      onOpenInstall={() => setInstallOpen(true)}
      hasCustomEdits={hasCustomGlossary || hasCustomPlays}
      isStandalone={isStandalone}
    >
      {/* Subtle, dismissible install prompt */}
      {!isStandalone && showInstallBanner && (
        <div className="mb-4 rounded-2xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/90 dark:bg-orange-950/30 px-3.5 py-2.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setInstallOpen(true)}
            className="flex items-center gap-2 text-left text-xs text-slate-800 dark:text-orange-100 hover:underline cursor-pointer min-w-0"
          >
            <Download className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="truncate">
              <strong>Add to Home Screen</strong> to use {config.shortName} offline at tournaments.
            </span>
          </button>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Dismiss install banner"
            className="p-1 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {tab === 'glossary' && (
        <GlossaryView
          terms={terms}
          activeTermId={termId}
          onSelectTerm={navigateToTerm}
        />
      )}

      {tab === 'plays' && (
        <PlaysView
          plays={plays}
          terms={terms}
          activePlayId={playId}
          onSelectPlay={navigateToPlay}
          onSelectTerm={navigateToTerm}
        />
      )}

      {tab === 'flashcards' && (
        <FlashcardsView terms={terms} onSelectTerm={navigateToTerm} />
      )}

      <CoachModeDrawer
        isOpen={coachOpen}
        onClose={() => setCoachOpen(false)}
        terms={terms}
        plays={plays}
        hasCustomGlossary={hasCustomGlossary}
        hasCustomPlays={hasCustomPlays}
        onSaveTerm={saveTerm}
        onDeleteTerm={deleteTerm}
        onSavePlay={savePlay}
        onDeletePlay={deletePlay}
        onResetGlossary={resetGlossary}
        onResetPlays={resetPlays}
        onExportGlossary={exportGlossaryJson}
        onExportPlays={exportPlaysJson}
      />

      <InstallModal
        isOpen={installOpen}
        onClose={() => setInstallOpen(false)}
        appName={config.shortName}
      />
    </Layout>
  );
}
