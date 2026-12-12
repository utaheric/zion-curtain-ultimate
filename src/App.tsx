import { useState, useEffect } from 'react';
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
      onOpenCoachMode={() => setCoachOpen(true)}
      onOpenInstall={() => setInstallOpen(true)}
      hasCustomEdits={hasCustomGlossary || hasCustomPlays}
      isStandalone={isStandalone}
    >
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
