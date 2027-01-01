import {useCallback, useEffect, useRef, useState} from 'react';
import {BookOpen, Globe, Redo2, RotateCcw, Undo2, Volume2, VolumeX} from 'lucide-react';
import {MonopolyBoard} from './components/MonopolyBoard';
import {OfflineBanner, PWAInstallButton} from './components/PWAInstallButton';
import {RulesModal} from './components/RulesModal';
import {SetupScreen} from './components/SetupScreen';
import {SidebarPanel} from './components/SidebarPanel';
import {TitleDeedModal} from './components/TitleDeedModal';
import {TradeModal} from './components/TradeModal';
import {getMovementPath} from './game/boardData';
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
  loadSessionMeta,
  loadTimelineFromStorage,
  parseImportedTimeline,
  pushTimelineState,
  saveSessionMeta,
  saveTimelineToStorage,
  undoTimeline,
} from './game/timeline';
import type {
  EngineResult,
  GameSettings,
  GameState,
  GameTimeline,
  PlayerSetupConfig,
  TradeOffer,
} from './game/types';

function extractPositions(state: GameState | null): Record<string, number> {
  if (!state) return {};
  const map: Record<string, number> = {};
  for (const p of state.players) {
    map[p.id] = p.position;
  }
  return map;
}

export default function App() {
  const [bootData] = useState(() => {
    const savedTimeline = loadTimelineFromStorage();
    const savedMeta = loadSessionMeta();
    const shouldAutoResume = Boolean(savedTimeline && savedMeta?.view === 'PLAYING');
    return {
      savedTimeline,
      initialView: (shouldAutoResume ? 'PLAYING' : 'SETUP') as 'SETUP' | 'PLAYING',
      initialSound: savedMeta?.soundEnabled ?? true,
      restoredOnBoot: shouldAutoResume,
    };
  });

  const [timeline, setTimeline] = useState<GameTimeline | null>(bootData.savedTimeline);
  const [lang, setLang] = useState<Language>(() => loadSavedLanguage());
  const [view, setView] = useState<'SETUP' | 'PLAYING'>(bootData.initialView);
  const [botPaused, setBotPaused] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(bootData.initialSound);
  const [rollKey, setRollKey] = useState<number>(0);
  const [isDiceRolling, setIsDiceRolling] = useState<boolean>(false);
  const [visualPositions, setVisualPositions] = useState<Record<string, number>>(() =>
    extractPositions(bootData.savedTimeline ? getCurrentState(bootData.savedTimeline) : null)
  );
  const [movingPlayerId, setMovingPlayerId] = useState<string | null>(null);
  const [hopTick, setHopTick] = useState<number>(0);
  const [trailSpaceIds, setTrailSpaceIds] = useState<number[]>([]);

  const [selectedSpaceId, setSelectedSpaceId] = useState<number | null>(null);
  const [showTradeModal, setShowTradeModal] = useState<boolean>(false);
  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const animTimersRef = useRef<number[]>([]);
  const timelineRef = useRef<GameTimeline | null>(timeline);
  const viewRef = useRef<'SETUP' | 'PLAYING'>(view);
  const soundRef = useRef<boolean>(soundEnabled);

  timelineRef.current = timeline;
  viewRef.current = view;
  soundRef.current = soundEnabled;

  const t = getUIStrings(lang);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  // Notify player gently when a previous match was auto-restored after refresh/reopen
  useEffect(() => {
    if (bootData.restoredOnBoot) {
      showToast(t.toastRestored);
    }
    // Run only once on boot
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancelAnimations = useCallback((snapToState?: GameState | null) => {
    for (const id of animTimersRef.current) {
      window.clearTimeout(id);
    }
    animTimersRef.current = [];
    setIsDiceRolling(false);
    setMovingPlayerId(null);
    setTrailSpaceIds([]);
    if (snapToState) {
      setVisualPositions(extractPositions(snapToState));
    }
  }, []);

  useEffect(() => {
    return () => {
      for (const id of animTimersRef.current) {
        window.clearTimeout(id);
      }
      animTimersRef.current = [];
    };
  }, []);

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

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist timeline & session metadata automatically whenever they change
  useEffect(() => {
    if (timeline) {
      saveTimelineToStorage(timeline);
    }
  }, [timeline]);

  useEffect(() => {
    saveSessionMeta({view, soundEnabled});
  }, [view, soundEnabled]);

  // Guarantee flush to localStorage on refresh, tab close, or iPad app-switch
  useEffect(() => {
    const flushNow = () => {
      if (timelineRef.current) {
        saveTimelineToStorage(timelineRef.current);
      }
      saveSessionMeta({view: viewRef.current, soundEnabled: soundRef.current});
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushNow();
      }
    };
    window.addEventListener('beforeunload', flushNow);
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushNow);
      window.removeEventListener('pagehide', flushNow);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const currentState = timeline ? getCurrentState(timeline) : null;
  const botTurnNow = currentState ? isBotActionPending(currentState) : false;
  const isAnimating = isDiceRolling || movingPlayerId !== null;

  const commitResult = useCallback(
    (result: EngineResult, fromHuman = true, triggerDiceRollAnim = false) => {
      const prevTl = timelineRef.current;
      if (!prevTl) return;
      const prevState = getCurrentState(prevTl);
      if (result.state === prevState) return;

      // Save immediately to state & localStorage so refreshing mid-animation never loses the turn
      const nextTl = pushTimelineState(prevTl, result.state, result.label);
      setTimeline(nextTl);
      saveTimelineToStorage(nextTl);
      if (fromHuman) {
        setBotPaused(false);
      }

      // Detect if a dice roll occurred via explicit engine flag
      const didRollDice = Boolean(triggerDiceRollAnim || result.rolledDice);

      let movedPlayer: {id: string; from: number; to: number; sentToJail: boolean} | null = null;
      for (const nextP of result.state.players) {
        const prevP = prevState.players.find((p) => p.id === nextP.id);
        if (prevP && prevP.position !== nextP.position) {
          movedPlayer = {
            id: nextP.id,
            from: prevP.position,
            to: nextP.position,
            sentToJail: !prevP.inJail && nextP.inJail && nextP.position === 10,
          };
          break;
        }
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      cancelAnimations();

      if (prefersReduced || (!didRollDice && !movedPlayer)) {
        setVisualPositions(extractPositions(result.state));
        if (didRollDice) setRollKey((k) => k + 1);
        playGameSound(result.sound, soundRef.current);
        return;
      }

      // Keep pieces at previous positions while dice tumble!
      setVisualPositions(extractPositions(prevState));

      const diceDelay = didRollDice ? 420 : 0;
      if (didRollDice) {
        setRollKey((k) => k + 1);
        setIsDiceRolling(true);
        playGameSound('dice', soundRef.current);
      }

      const startMoveTimer = window.setTimeout(() => {
        setIsDiceRolling(false);

        if (!movedPlayer) {
          setVisualPositions(extractPositions(result.state));
          if (result.sound && result.sound !== 'dice') {
            playGameSound(result.sound, soundRef.current);
          }
          return;
        }

        const path = getMovementPath(movedPlayer.from, movedPlayer.to, movedPlayer.sentToJail);
        if (path.length === 0) {
          setVisualPositions(extractPositions(result.state));
          if (result.sound && result.sound !== 'dice') {
            playGameSound(result.sound, soundRef.current);
          }
          return;
        }

        const stepMs =
          path.length <= 12 ? 145 : Math.max(55, Math.floor(1050 / path.length));

        setMovingPlayerId(movedPlayer.id);
        setTrailSpaceIds([movedPlayer.from]);

        path.forEach((spaceId, stepIdx) => {
          const hopTimer = window.setTimeout(() => {
            setVisualPositions((prev) => ({...prev, [movedPlayer!.id]: spaceId}));
            setHopTick((tick) => tick + 1);
            setTrailSpaceIds((prev) => [...prev.slice(-3), spaceId]);
            playGameSound('step', soundRef.current);
          }, (stepIdx + 1) * stepMs);
          animTimersRef.current.push(hopTimer);
        });

        const finishTimer = window.setTimeout(() => {
          setMovingPlayerId(null);
          setTrailSpaceIds([]);
          setVisualPositions(extractPositions(result.state));
          if (result.sound && result.sound !== 'dice') {
            playGameSound(result.sound, soundRef.current);
          }
        }, (path.length + 1) * stepMs + 60);
        animTimersRef.current.push(finishTimer);
      }, diceDelay);

      animTimersRef.current.push(startMoveTimer);
    },
    [cancelAnimations]
  );

  // Undo & Forward handlers (immediately cancel animations & snap pieces cleanly)
  const handleUndo = useCallback(() => {
    const prev = timelineRef.current;
    if (!prev || !canUndo(prev)) return;
    const next = undoTimeline(prev);
    const nextState = getCurrentState(next);
    cancelAnimations(nextState);
    setTimeline(next);
    if (isBotActionPending(nextState)) {
      setBotPaused(true);
    }
    setShowTradeModal(false);
    playGameSound('undo', soundRef.current);
  }, [cancelAnimations]);

  const handleForward = useCallback(() => {
    const prev = timelineRef.current;
    if (!prev || !canForward(prev)) return;
    const next = forwardTimeline(prev);
    const nextState = getCurrentState(next);
    cancelAnimations(nextState);
    setTimeline(next);
    if (isBotActionPending(nextState)) {
      setBotPaused(true);
    }
    setShowTradeModal(false);
    playGameSound('undo', soundRef.current);
  }, [cancelAnimations]);

  const handleJumpToHistory = useCallback(
    (index: number) => {
      const prev = timelineRef.current;
      if (!prev) return;
      const next = jumpToTimelineIndex(prev, index);
      const nextState = getCurrentState(next);
      cancelAnimations(nextState);
      setTimeline(next);
      if (isBotActionPending(nextState)) {
        setBotPaused(true);
      }
      setShowTradeModal(false);
      playGameSound('undo', soundRef.current);
    },
    [cancelAnimations]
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

  // CPU Bot auto-play timer (waits until dice & piece animations finish cleanly)
  useEffect(() => {
    if (view !== 'PLAYING' || !currentState || botPaused || !botTurnNow || isAnimating) {
      return;
    }
    const delay =
      currentState.phase === 'AUCTION' || currentState.phase === 'DEBT_RESOLUTION' ? 420 : 560;
    const timer = window.setTimeout(() => {
      const res = executeNextBotStep(currentState);
      if (res) {
        commitResult(res, false);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [view, currentState, botPaused, botTurnNow, isAnimating, commitResult]);

  // Match setup / save handlers
  const handleStartNewGame = (players: PlayerSetupConfig[], settings: GameSettings) => {
    const initial = createInitialGameState(players, settings);
    const nextTimeline = createTimeline(initial, 'Game started');
    cancelAnimations(initial);
    setTimeline(nextTimeline);
    saveTimelineToStorage(nextTimeline);
    setBotPaused(false);
    setSelectedSpaceId(null);
    setShowTradeModal(false);
    setView('PLAYING');
    setRollKey((k) => k + 1);
  };

  const handleResumeSaved = () => {
    if (!timeline) return;
    const state = getCurrentState(timeline);
    cancelAnimations(state);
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

  const handleImportSave = (jsonText: string): boolean => {
    const parsed = parseImportedTimeline(jsonText);
    if (!parsed) {
      showToast(t.toastInvalidSave);
      return false;
    }
    const importedState = getCurrentState(parsed);
    cancelAnimations(importedState);
    setTimeline(parsed);
    saveTimelineToStorage(parsed);
    setBotPaused(isBotActionPending(importedState));
    setSelectedSpaceId(null);
    setShowTradeModal(false);
    setView('PLAYING');
    showToast(t.toastLoaded);
    return true;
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
            onClick={() => {
              cancelAnimations(currentState);
              setView('SETUP');
            }}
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
                aria-label={t.undo}
                onClick={handleUndo}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-2.5 sm:px-3 py-1.5 rounded text-xs font-semibold text-[#FAFBF7] hover:bg-white/12 active:scale-[0.97] disabled:opacity-35 disabled:cursor-not-allowed transition-all whitespace-nowrap cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
                <span className="hidden sm:inline">{t.undo}</span>
              </button>

              <span className="px-1.5 sm:px-2 text-[11px] font-num text-[#FAFBF7]/75 whitespace-nowrap select-none">
                {timeline.cursor + 1} / {timeline.entries.length}
              </span>

              <button
                type="button"
                disabled={!forwardAvailable}
                title={`${forwardLabel} (Ctrl/Cmd+Y)`}
                aria-label={t.forward}
                onClick={handleForward}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-2.5 sm:px-3 py-1.5 rounded text-xs font-semibold text-[#FAFBF7] hover:bg-white/12 active:scale-[0.97] disabled:opacity-35 disabled:cursor-not-allowed transition-all whitespace-nowrap cursor-pointer"
              >
                <span className="hidden sm:inline">{t.forward}</span>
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
                onClick={() => {
                  cancelAnimations(currentState);
                  setView('SETUP');
                }}
                className="min-h-[44px] px-2 hover:text-[#FAFBF7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.newGame}
              </button>
            </nav>
          </div>

          {/* Zone 3: Español/English Toggle, Compact Rules/New Game on small tablets, Sound, Install */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.switchLanguageAria}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-2.5 sm:px-3 py-2 rounded-md border border-[#C9963B]/70 bg-[#11382B] text-xs font-semibold text-[#FAFBF7] hover:bg-[#194c3b] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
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
              onClick={() => {
                cancelAnimations(currentState);
                setView('SETUP');
              }}
              aria-label={t.newGame}
              title={t.newGame}
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[#FAFBF7]/85 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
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
            isDiceRolling={isDiceRolling}
            visualPositions={visualPositions}
            movingPlayerId={movingPlayerId}
            hopTick={hopTick}
            trailSpaceIds={trailSpaceIds}
            lang={lang}
            isBotTurn={botTurnNow}
            botPaused={botPaused}
            canStepForward={forwardAvailable}
            onSelectSpace={(id) => setSelectedSpaceId(id)}
            onRollDice={() => commitResult(rollDiceAction(currentState), true, true)}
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
            onPlayAgain={() => {
              cancelAnimations(currentState);
              setView('SETUP');
            }}
          />
        </div>

        <SidebarPanel
          timeline={timeline}
          state={currentState}
          lang={lang}
          isAnimating={isAnimating}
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
          onReturnToSetup={() => {
            cancelAnimations(currentState);
            setView('SETUP');
          }}
        />
      </main>

      {/* Modals */}
      <TitleDeedModal
        state={currentState}
        spaceId={selectedSpaceId}
        lang={lang}
        isAnimating={isAnimating}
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
