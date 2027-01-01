import {useCallback, useEffect, useState} from 'react';
import {BookOpen, Globe, Redo2, Undo2, Volume2, VolumeX} from 'lucide-react';
import {MonopolyBoard} from './components/MonopolyBoard';
import {OfflineBanner, PWAInstallButton} from './components/PWAInstallButton';
import {RulesModal} from './components/RulesModal';
import {SetupScreen} from './components/SetupScreen';
import {SidebarPanel} from './components/SidebarPanel';
import {TitleDeedModal} from './components/TitleDeedModal';
import {TradeModal} from './components/TradeModal';
import {evaluateBotTrade, executeNextBotStep, isBotActionPending} from './game/botAI';
import {
  applyActiveCardAction,
  buildOnSpaceAction,
  buyPendingPropertyAction,
  createInitialGameState,
  declareBankruptcyAction,
  endTurnAction,
  mortgageSpaceAction,
  passAuctionBidAction,
  payJailFineAction,
  placeAuctionBidAction,
  proposeTradeAction,
  respondToTradeAction,
  rollDiceAction,
  sellBuildingOnSpaceAction,
  settleDebtAction,
  startAuctionAction,
  unmortgageSpaceAction,
  useJailCardAction,
} from './game/engine';
import {
  getUIStrings,
  loadSavedLanguage,
  localizeDynamicText,
  saveLanguage,
  type Language,
} from './game/i18n';
import {playGameSound} from './game/sound';
import {
  canForward,
  canUndo,
  createTimeline,
  forwardTimeline,
  getCurrentState,
  jumpToTimelineIndex,
  loadTimelineFromStorage,
  parseImportedTimeline,
  pushTimelineState,
  saveTimelineToStorage,
  undoTimeline,
} from './game/timeline';
import type {
  EngineResult,
  GameSettings,
  GameTimeline,
  PlayerSetupConfig,
  TradeOffer,
} from './game/types';

export default function App() {
  const [savedOnBoot] = useState<GameTimeline | null>(() => loadTimelineFromStorage());
  const [timeline, setTimeline] = useState<GameTimeline | null>(savedOnBoot);
  const [lang, setLang] = useState<Language>(() => loadSavedLanguage());
  const [view, setView] = useState<'SETUP' | 'PLAYING'>('SETUP');
  const [botPaused, setBotPaused] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [rollKey, setRollKey] = useState<number>(0);
  const [selectedSpaceId, setSelectedSpaceId] = useState<number | null>(null);
  const [showTradeModal, setShowTradeModal] = useState<boolean>(false);
  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const t = getUIStrings(lang);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Language = prev === 'en' ? 'es' : 'en';
      saveLanguage(next);
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist timeline automatically whenever it updates
  useEffect(() => {
    if (timeline) {
      saveTimelineToStorage(timeline);
    }
  }, [timeline]);

  const currentState = timeline ? getCurrentState(timeline) : null;
  const botTurnNow = currentState ? isBotActionPending(currentState) : false;

  const commitResult = useCallback(
    (result: EngineResult, fromHuman = true) => {
      setTimeline((prev) => {
        if (!prev) return prev;
        const prevState = getCurrentState(prev);
        if (result.state === prevState) return prev;
        return pushTimelineState(prev, result.state, result.label);
      });
      if (fromHuman) {
        setBotPaused(false);
      }
      if (result.sound === 'dice') {
        setRollKey((k) => k + 1);
      }
      playGameSound(result.sound, soundEnabled);
    },
    [soundEnabled]
  );

  // Undo & Forward handlers
  const handleUndo = useCallback(() => {
    setTimeline((prev) => {
      if (!prev || !canUndo(prev)) return prev;
      const next = undoTimeline(prev);
      const nextState = getCurrentState(next);
      if (isBotActionPending(nextState)) {
        setBotPaused(true);
      }
      return next;
    });
    setShowTradeModal(false);
    playGameSound('undo', soundEnabled);
  }, [soundEnabled]);

  const handleForward = useCallback(() => {
    setTimeline((prev) => {
      if (!prev || !canForward(prev)) return prev;
      const next = forwardTimeline(prev);
      const nextState = getCurrentState(next);
      if (isBotActionPending(nextState)) {
        setBotPaused(true);
      }
      return next;
    });
    setShowTradeModal(false);
    playGameSound('undo', soundEnabled);
  }, [soundEnabled]);

  const handleJumpToHistory = useCallback(
    (index: number) => {
      setTimeline((prev) => {
        if (!prev) return prev;
        const next = jumpToTimelineIndex(prev, index);
        const nextState = getCurrentState(next);
        if (isBotActionPending(nextState)) {
          setBotPaused(true);
        }
        return next;
      });
      setShowTradeModal(false);
      playGameSound('undo', soundEnabled);
    },
    [soundEnabled]
  );

  // Keyboard shortcuts for Undo (Ctrl/Cmd+Z) and Forward (Ctrl/Cmd+Y or Ctrl/Cmd+Shift+Z)
  useEffect(() => {
    if (view !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleForward();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, handleUndo, handleForward]);

  // CPU Bot auto-play timer (pauses automatically when user steps through history onto a bot turn)
  useEffect(() => {
    if (view !== 'PLAYING' || !currentState || botPaused || !botTurnNow) {
      return;
    }
    const delay =
      currentState.phase === 'AUCTION' || currentState.phase === 'DEBT_RESOLUTION' ? 420 : 580;
    const timer = window.setTimeout(() => {
      const res = executeNextBotStep(currentState);
      if (res) {
        commitResult(res, false);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [view, currentState, botPaused, botTurnNow, commitResult]);

  // Match setup / save handlers
  const handleStartNewGame = (players: PlayerSetupConfig[], settings: GameSettings) => {
    const initial = createInitialGameState(players, settings);
    const nextTimeline = createTimeline(initial, 'Game started');
    setTimeline(nextTimeline);
    setBotPaused(false);
    setSelectedSpaceId(null);
    setShowTradeModal(false);
    setView('PLAYING');
    setRollKey((k) => k + 1);
  };

  const handleResumeSaved = () => {
    if (!timeline) return;
    const state = getCurrentState(timeline);
    setBotPaused(isBotActionPending(state));
    setView('PLAYING');
  };

  const handleExportSave = () => {
    if (!timeline || !currentState) return;
    const blob = new Blob([JSON.stringify(timeline, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monopoly-turn-${currentState.turnNumber}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(t.toastExported);
  };

  const handleImportSave = (jsonText: string) => {
    const parsed = parseImportedTimeline(jsonText);
    if (!parsed) {
      showToast(t.toastInvalidSave);
      return;
    }
    setTimeline(parsed);
    const importedState = getCurrentState(parsed);
    setBotPaused(isBotActionPending(importedState));
    setSelectedSpaceId(null);
    setShowTradeModal(false);
    setView('PLAYING');
    showToast(t.toastLoaded);
  };

  const handleSubmitTrade = (offer: TradeOffer) => {
    if (!currentState) return;
    const partner = currentState.players.find((p) => p.id === offer.toPlayerId);
    const botDecision = partner?.isBot ? evaluateBotTrade(currentState, offer) : undefined;
    const res = proposeTradeAction(currentState, offer, botDecision);
    commitResult(res);
  };

  if (view === 'SETUP' || !timeline || !currentState) {
    return (
      <>
        <SetupScreen
          savedTimeline={timeline}
          lang={lang}
          onToggleLang={toggleLang}
          onResumeSaved={handleResumeSaved}
          onStartNewGame={handleStartNewGame}
          onImportSave={handleImportSave}
        />
        <OfflineBanner lang={lang} />
      </>
    );
  }

  const undoAvailable = canUndo(timeline);
  const forwardAvailable = canForward(timeline);
  const undoLabel = undoAvailable
    ? `${t.undo}: ${localizeDynamicText(timeline.entries[timeline.cursor].label, lang)}`
    : t.nothingToUndo;
  const forwardLabel = forwardAvailable
    ? `${t.forward}: ${localizeDynamicText(timeline.entries[timeline.cursor + 1].label, lang)}`
    : t.noForwardStep;

  return (
    <div className="min-h-[100dvh] flex flex-col">
      {/* Touch-Friendly 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#0D2B21]/95 border-b border-white/15 px-3 sm:px-6 py-2 backdrop-blur-xs">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setView('SETUP')}
            className="min-h-[44px] flex items-center font-display text-lg font-bold tracking-tight text-[#FAFBF7] hover:text-[#C9963B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.brand}
          </button>

          {/* Zone 2: Undo / Forward Controls + Rules / New Game */}
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto">
            <div className="flex items-center gap-0.5 bg-white/8 rounded-md p-0.5 border border-white/15 shrink-0">
              <button
                type="button"
                disabled={!undoAvailable}
                title={`${undoLabel} (Ctrl/Cmd+Z)`}
                onClick={handleUndo}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-1.5 rounded text-xs font-semibold text-[#FAFBF7] hover:bg-white/12 active:scale-[0.97] disabled:opacity-35 disabled:cursor-not-allowed transition-all whitespace-nowrap cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
                <span className="hidden xs:inline sm:inline">{t.undo}</span>
              </button>

              <span className="px-2 text-[11px] font-num text-[#FAFBF7]/75 whitespace-nowrap select-none">
                {timeline.cursor + 1} / {timeline.entries.length}
              </span>

              <button
                type="button"
                disabled={!forwardAvailable}
                title={`${forwardLabel} (Ctrl/Cmd+Y)`}
                onClick={handleForward}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-1.5 rounded text-xs font-semibold text-[#FAFBF7] hover:bg-white/12 active:scale-[0.97] disabled:opacity-35 disabled:cursor-not-allowed transition-all whitespace-nowrap cursor-pointer"
              >
                <span className="hidden xs:inline sm:inline">{t.forward}</span>
                <Redo2 className="w-4 h-4" />
              </button>
            </div>

            <nav className="hidden md:flex items-center gap-4 text-xs font-medium text-[#FAFBF7]/85">
              <button
                type="button"
                onClick={() => setShowRulesModal(true)}
                className="min-h-[44px] px-2 hover:text-[#FAFBF7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.rules}
              </button>
              <button
                type="button"
                onClick={() => setView('SETUP')}
                className="min-h-[44px] px-2 hover:text-[#FAFBF7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.newGame}
              </button>
            </nav>
          </div>

          {/* Zone 3: Español/English Toggle, Rules (touch compact), Sound, Install */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.switchLanguageAria}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-md border border-[#C9963B]/70 bg-[#11382B] text-xs font-semibold text-[#FAFBF7] hover:bg-[#194c3b] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#C9963B]" />
              <span>{t.switchLanguageLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              aria-label={t.rules}
              title={t.rules}
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[#FAFBF7]/85 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? t.soundOn : t.soundOff}
              title={soundEnabled ? t.soundOn : t.soundOff}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[#FAFBF7]/85 hover:bg-white/10 transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <div className="hidden sm:block">
              <PWAInstallButton variant="header" lang={lang} />
            </div>
          </div>
        </div>
      </header>

      {/* Main Tabletop Workspace (iPad Portrait + Landscape + Desktop) */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-2.5 sm:px-5 py-3 sm:py-4 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-4 sm:gap-5">
        <div className="flex-1 w-full flex items-center justify-center">
          <MonopolyBoard
            state={currentState}
            rollKey={rollKey}
            lang={lang}
            isBotTurn={botTurnNow}
            botPaused={botPaused}
            canStepForward={forwardAvailable}
            onSelectSpace={(id) => setSelectedSpaceId(id)}
            onRollDice={() => {
              setRollKey((k) => k + 1);
              commitResult(rollDiceAction(currentState));
            }}
            onPayJailFine={() => commitResult(payJailFineAction(currentState))}
            onUseJailCard={() => commitResult(useJailCardAction(currentState))}
            onBuyProperty={() => commitResult(buyPendingPropertyAction(currentState))}
            onStartAuction={() => commitResult(startAuctionAction(currentState))}
            onBidAuction={(amt) => commitResult(placeAuctionBidAction(currentState, amt))}
            onPassAuction={() => commitResult(passAuctionBidAction(currentState))}
            onApplyCard={() => commitResult(applyActiveCardAction(currentState))}
            onSettleDebt={() => commitResult(settleDebtAction(currentState))}
            onDeclareBankruptcy={() => commitResult(declareBankruptcyAction(currentState))}
            onRespondTrade={(accept) => commitResult(respondToTradeAction(currentState, accept))}
            onEndTurn={() => commitResult(endTurnAction(currentState))}
            onOpenTrade={() => setShowTradeModal(true)}
            onResumeBot={() => setBotPaused(false)}
            onStepForward={handleForward}
            onPlayAgain={() => setView('SETUP')}
          />
        </div>

        <SidebarPanel
          timeline={timeline}
          state={currentState}
          lang={lang}
          onSelectSpace={(id) => setSelectedSpaceId(id)}
          onBuild={(spaceId) => commitResult(buildOnSpaceAction(currentState, spaceId))}
          onSellBuilding={(playerId, spaceId) =>
            commitResult(sellBuildingOnSpaceAction(currentState, playerId, spaceId))
          }
          onMortgage={(playerId, spaceId) =>
            commitResult(mortgageSpaceAction(currentState, playerId, spaceId))
          }
          onUnmortgage={(spaceId) => commitResult(unmortgageSpaceAction(currentState, spaceId))}
          onOpenTrade={() => setShowTradeModal(true)}
          onJumpToHistory={handleJumpToHistory}
          onExportSave={handleExportSave}
          onImportSave={handleImportSave}
          onReturnToSetup={() => setView('SETUP')}
        />
      </main>

      {/* Modals */}
      <TitleDeedModal
        state={currentState}
        spaceId={selectedSpaceId}
        lang={lang}
        onClose={() => setSelectedSpaceId(null)}
        onBuild={(spaceId) => commitResult(buildOnSpaceAction(currentState, spaceId))}
        onSellBuilding={(playerId, spaceId) =>
          commitResult(sellBuildingOnSpaceAction(currentState, playerId, spaceId))
        }
        onMortgage={(playerId, spaceId) =>
          commitResult(mortgageSpaceAction(currentState, playerId, spaceId))
        }
        onUnmortgage={(spaceId) => commitResult(unmortgageSpaceAction(currentState, spaceId))}
      />

      {showTradeModal && (
        <TradeModal
          state={currentState}
          isOpen={showTradeModal}
          lang={lang}
          onClose={() => setShowTradeModal(false)}
          onSubmitTrade={handleSubmitTrade}
        />
      )}

      <RulesModal isOpen={showRulesModal} lang={lang} onClose={() => setShowRulesModal(false)} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded-md bg-[#13261E] border border-[#C9963B]/60 px-4 py-2.5 text-xs font-medium text-[#FAFBF7] shadow-lg"
        >
          {toast}
        </div>
      )}

      <OfflineBanner lang={lang} />
    </div>
  );
}
