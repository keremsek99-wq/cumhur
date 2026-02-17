// ─────────────────────────────────────────
// Cumhur v4 — App Root
// MainMenu → Onboarding → Tab-based Game Shell
// ─────────────────────────────────────────

import React, { useState, useRef, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { useGameStore } from './store/gameStore';
import { COLORS } from './components/theme';
import TabBar, { TabId } from './components/TabBar';
import MainMenuScreen from './screens/MainMenuScreen';
import OnboardingScreen from './screens/MenuScreen';
import DashboardScreen from './screens/DashboardScreen';
import EconomyScreen from './screens/EconomyScreen';
import MilitaryScreen from './screens/MilitaryScreen';
import DiplomacyScreen from './screens/DiplomacyScreen';
import MafiaScreen from './screens/MafiaScreen';
import PublicScreen from './screens/PublicScreen';
import LettersScreen from './screens/LettersScreen';
import EventsScreen from './screens/EventsScreen';
import ProfileScreen from './screens/ProfileScreen';
import SettingsScreen from './screens/SettingsScreen';
import GameOverScreen from './screens/GameOverScreen';
import ElectionScreen from './screens/ElectionScreen';
import CrisisScreen from './screens/CrisisScreen';
import ResultOverlay from './components/ResultOverlay';
import TutorialOverlay from './components/TutorialOverlay';
import TensionOverlay from './components/TensionOverlay';
import { Difficulty } from './engine/types';
import { loadGame, hasSaveGame } from './services/saveManager';
import { generateHeadlines } from './engine/headlineGenerator';
import StoreScreen from './screens/StoreScreen';
import { initIAP } from './services/iapService';
import { usePremiumStore } from './store/premiumStore';

export default function App() {
  const {
    phase,
    gameState,
    currentEvent,
    turnResult,
    startNewGame,
    continueTurn,
    loadSavedGame,
  } = useGameStore();

  // showOnboarding controls whether we show main menu or onboarding
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const lastEventRef = useRef<string | null>(null);
  const [hasSave, setHasSave] = useState(false);

  // Initialize IAP + premium state on mount
  useEffect(() => {
    initIAP().catch(() => { });
    usePremiumStore.getState().hydrate();
  }, []);

  // Check for saved games on mount
  useEffect(() => {
    hasSaveGame().then(setHasSave);
  }, [phase]); // Re-check when phase changes (e.g. after reset)

  const handleOnboardingComplete = (config: {
    difficulty: Difficulty;
    playerName: string;
    partyId: string;
    advisorIds: string[];
  }) => {
    setShowOnboarding(false);
    startNewGame(config.difficulty, config.playerName, config.partyId, config.advisorIds);
  };

  const handleContinue = async () => {
    const saved = await loadGame();
    if (saved) {
      loadSavedGame(saved);
    }
  };

  // ── Main Menu ──────────────────
  if (phase === 'menu') {
    // Show onboarding if user clicked "New Game"
    if (showOnboarding) {
      return (
        <>
          <StatusBar style="light" />
          <OnboardingScreen onComplete={handleOnboardingComplete} />
        </>
      );
    }

    // Show the premium main menu
    return (
      <>
        <StatusBar style="light" />
        <MainMenuScreen
          onNewGame={() => setShowOnboarding(true)}
          onContinue={hasSave ? handleContinue : undefined}
          hasSavedGame={hasSave}
        />
      </>
    );
  }

  // ── Game Over ───────────────
  if (phase === 'gameOver') {
    return (
      <>
        <StatusBar style="light" />
        <GameOverScreen />
      </>
    );
  }

  // ── Election ────────────────
  if (phase === 'election') {
    return (
      <>
        <StatusBar style="light" />
        <ElectionScreen />
      </>
    );
  }

  // ── Crisis ──────────────────
  if (phase === 'crisis') {
    return (
      <>
        <StatusBar style="light" />
        <CrisisScreen />
      </>
    );
  }

  // ── Event geldiğinde otomatik Olaylar tab'ına geç (sadece 1 kere) ─
  if (phase === 'event' && currentEvent && lastEventRef.current !== currentEvent.id) {
    lastEventRef.current = currentEvent.id;
    // Schedule tab change after render
    setTimeout(() => setActiveTab('events'), 0);
  }

  const state = gameState;
  const unreadLetters = state?.letters.unreadCount ?? 0;
  const hasEvent = phase === 'event' && !!currentEvent;
  const warningCount = state ? (
    (state.military.coupRisk > 50 ? 1 : 0) +
    (state.public.revoltRisk > 50 ? 1 : 0) +
    (state.economy.inflation > 100 ? 1 : 0)
  ) : 0;

  // ── Tab Router ──────────────
  const renderScreen = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardScreen />;
      case 'economy': return <EconomyScreen />;
      case 'military': return <MilitaryScreen />;
      case 'diplomacy': return <DiplomacyScreen />;
      case 'mafia': return <MafiaScreen />;
      case 'public': return <PublicScreen />;
      case 'letters': return <LettersScreen />;
      case 'events': return <EventsScreen />;
      case 'profile': return <ProfileScreen />;
      case 'store': return <StoreScreen />;
      case 'settings': return <SettingsScreen />;
      default: return <DashboardScreen />;
    }
  };

  // ── Result deltas ───────────
  const resultDeltas = turnResult && state ? [
    { label: 'Ekonomi', metric: 'economy', before: turnResult.previousState?.economy?.score ?? state.economy.score, after: state.economy.score },
    { label: 'Destek', metric: 'publicSupport', before: turnResult.previousState?.political?.publicSupport ?? state.political.publicSupport, after: state.political.publicSupport },
    { label: 'İstikrar', metric: 'stability', before: turnResult.previousState?.political?.stability ?? state.political.stability, after: state.political.stability },
    { label: 'Yolsuzluk', metric: 'corruption', before: turnResult.previousState?.political?.corruption ?? state.political.corruption, after: state.political.corruption, inverted: true },
    { label: 'Ordu', metric: 'militaryLoyalty', before: turnResult.previousState?.political?.militaryLoyalty ?? state.political.militaryLoyalty, after: state.political.militaryLoyalty },
    { label: 'Dış İlişkiler', metric: 'foreignRelations', before: turnResult.previousState?.political?.foreignRelations ?? state.political.foreignRelations, after: state.political.foreignRelations },
  ] : [];

  // Generate news headlines for ticker
  const headlines = turnResult && turnResult.previousState && state
    ? generateHeadlines(state, turnResult.previousState, turnResult)
    : [];

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.screenArea}>
        {renderScreen()}
      </View>

      <TabBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        unreadLetters={unreadLetters}
        hasEvent={hasEvent}
        warnings={warningCount}
      />

      {/* Result overlay */}
      {phase === 'result' && turnResult && (
        <ResultOverlay
          deltas={resultDeltas}
          warnings={turnResult.warnings || []}
          onContinue={continueTurn}
          headlines={headlines}
        />
      )}

      {/* Atmospheric tension */}
      <TensionOverlay />

      {/* Tutorial overlay */}
      <TutorialOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg.primary,
  },
  screenArea: {
    flex: 1,
  },
});
