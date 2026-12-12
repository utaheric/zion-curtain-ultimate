import { lazy, Suspense, useState, useEffect } from 'react';
import rawConfig from './data/config.json';
import type { AppConfig } from './types';
import { useAppData } from './hooks/useAppData';
import { useHashRoute } from './hooks/useHashRoute';
import { useTheme } from './hooks/useTheme';
import { Layout } from './components/Layout';
import { GlossaryView } from './components/GlossaryView';
import { PlaysView } from './components/PlaysView';
import { FlashcardsView } from './components/FlashcardsView';
import { InstallModal } from './components/InstallModal';

const CoachModeDrawer = lazy(() =>
  import('./components/CoachModeDrawer').then((m) => ({
    default: m.CoachModeDrawer,
  })),
);

interface ZcuWindow extends Window {
  __zcuHasUnsavedCoachDraft?: boolean;
  __zcuPendingSwReload?: boolean;
}

const config = rawConfig as AppConfig;

function checkIsStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export default function App() {
  const {
    terms,
    plays,
    hasCustomGlossary,
    hasCustomPlays,
    storageError,
    clearStorageError,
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
  const [coachLoaded, setCoachLoaded] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [swUpdateReady, setSwUpdateReady] = useState(() =>
    Boolean((window as ZcuWindow).__zcuPendingSwReload),
  );

  const [isStandalone, setIsStandalone] = useState<boolean>(checkIsStandalone);

  useEffect(() => {
    const mql = window.matchMedia('(display-mode: standalone)');
    const onChange = () => setIsStandalone(checkIsStandalone());
    onChange();
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, []);

  useEffect(() => {
    const onUpdatePending = () => setSwUpdateReady(true);
    window.addEventListener('zcu-sw-update-pending', onUpdatePending);
    return () => window.removeEventListener('zcu-sw-update-pending', onUpdatePending);
  }, []);

  useEffect(() => {
    const win = window as ZcuWindow;
    if (swUpdateReady && !coachOpen && win.__zcuPendingSwReload && !win.__zcuHasUnsavedCoachDraft) {
      win.__zcuPendingSwReload = false;
      window.location.reload();
    }
  }, [swUpdateReady, coachOpen]);

  // Apply branding accent CSS custom properties from config.json
  useEffect(() => {
    document.documentElement.style.setProperty('--accent', config.accentColor);
    document.documentElement.style.setProperty('--accent-hover', config.accentHover);
    document.title = `${config.title} — ${config.subtitle}`;
  }, []);

  return (
    <Layout
      config={config}
      activeTab={tab}
      onSelectTab={navigateToTab}
      isDark={isDark}
      onToggleTheme={toggleTheme}
      onOpenCoachMode={() => {
        setCoachLoaded(true);
        setCoachOpen(true);
      }}
      onOpenInstall={() => setInstallOpen(true)}
      hasCustomEdits={hasCustomGlossary || hasCustomPlays}
      isStandalone={isStandalone}
    >
      {swUpdateReady && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 rounded-xl border border-orange-300 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span className="font-semibold text-slate-800 dark:text-orange-100">
            App update ready — reload when you finish your draft.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold cursor-pointer"
            >
              Reload
            </button>
            <button
              type="button"
              onClick={() => setSwUpdateReady(false)}
              className="px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-orange-100 dark:hover:bg-orange-900/40 font-semibold cursor-pointer"
            >
              Later
            </button>
          </div>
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
          onClosePlay={() => navigateToTab('plays')}
          onSelectTerm={navigateToTerm}
        />
      )}

      {tab === 'flashcards' && (
        <FlashcardsView terms={terms} onSelectTerm={navigateToTerm} />
      )}

      {coachLoaded && (
        <Suspense fallback={null}>
          <CoachModeDrawer
            isOpen={coachOpen}
            onClose={() => setCoachOpen(false)}
            terms={terms}
            plays={plays}
            hasCustomGlossary={hasCustomGlossary}
            hasCustomPlays={hasCustomPlays}
            storageError={storageError}
            clearStorageError={clearStorageError}
            onSaveTerm={saveTerm}
            onDeleteTerm={deleteTerm}
            onSavePlay={savePlay}
            onDeletePlay={deletePlay}
            onResetGlossary={resetGlossary}
            onResetPlays={resetPlays}
            onExportGlossary={exportGlossaryJson}
            onExportPlays={exportPlaysJson}
          />
        </Suspense>
      )}

      <InstallModal
        isOpen={installOpen}
        onClose={() => setInstallOpen(false)}
        appName={config.shortName}
      />
    </Layout>
  );
}
