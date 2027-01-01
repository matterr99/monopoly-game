import React, {useEffect, useRef, useState} from 'react';
import {Bot, Globe, Play, Plus, Trash2, Upload, User} from 'lucide-react';
import {DEFAULT_PLAYER_SETUP, PLAYER_COLORS, TOKEN_OPTIONS} from '../game/boardData';
import {getLocalizedTokenLabel, getUIStrings, type Language} from '../game/i18n';
import {loadSessionMeta, saveSessionMeta} from '../game/timeline';
import type {GameSettings, GameTimeline, PlayerSetupConfig} from '../game/types';
import {PWAInstallButton} from './PWAInstallButton';
import {TokenIcon} from './TokenIcon';

interface SetupScreenProps {
  savedTimeline: GameTimeline | null;
  lang: Language;
  onToggleLang: () => void;
  onResumeSaved: () => void;
  onStartNewGame: (players: PlayerSetupConfig[], settings: GameSettings) => void;
  onImportSave: (jsonText: string) => boolean;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  savedTimeline,
  lang,
  onToggleLang,
  onResumeSaved,
  onStartNewGame,
  onImportSave,
}) => {
  const t = getUIStrings(lang);
  const [initialDraft] = useState(() => loadSessionMeta()?.setupDraft);
  const [players, setPlayers] = useState<PlayerSetupConfig[]>(
    initialDraft?.players && initialDraft.players.length >= 2
      ? initialDraft.players
      : DEFAULT_PLAYER_SETUP
  );
  const [startingCash, setStartingCash] = useState<number>(
    initialDraft?.settings?.startingCash ?? 1500
  );
  const [freeParkingJackpot, setFreeParkingJackpot] = useState<boolean>(
    initialDraft?.settings?.freeParkingJackpot ?? false
  );
  const [doubleGoSalary, setDoubleGoSalary] = useState<boolean>(
    initialDraft?.settings?.doubleGoSalary ?? false
  );
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Persist setup roster draft automatically to localStorage
  useEffect(() => {
    saveSessionMeta({
      setupDraft: {
        players,
        settings: {startingCash, freeParkingJackpot, doubleGoSalary},
      },
    });
  }, [players, startingCash, freeParkingJackpot, doubleGoSalary]);

  const addPlayer = () => {
    if (players.length >= 6) return;
    const usedTokens = new Set(players.map((p) => p.token));
    const nextToken =
      TOKEN_OPTIONS.find((tok) => !usedTokens.has(tok.id))?.id ?? TOKEN_OPTIONS[0].id;
    const usedColors = new Set(players.map((p) => p.color));
    const nextColor =
      PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
      PLAYER_COLORS[players.length % PLAYER_COLORS.length];

    setPlayers([
      ...players,
      {
        id: `p${Date.now()}_${players.length + 1}`,
        name: lang === 'es' ? `Jugador ${players.length + 1}` : `Player ${players.length + 1}`,
        isBot: false,
        token: nextToken,
        color: nextColor,
      },
    ]);
  };

  const removePlayer = (id: string) => {
    if (players.length <= 2) return;
    setPlayers(players.filter((p) => p.id !== id));
  };

  const updatePlayer = (id: string, patch: Partial<PlayerSetupConfig>) => {
    setPlayers(players.map((p) => (p.id === id ? {...p, ...patch} : p)));
  };

  const cycleToken = (player: PlayerSetupConfig) => {
    const idx = TOKEN_OPTIONS.findIndex((tok) => tok.id === player.token);
    const next = TOKEN_OPTIONS[(idx + 1) % TOKEN_OPTIONS.length];
    updatePlayer(player.id, {token: next.id});
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!text) {
        setImportError(t.emptyFileError);
        return;
      }
      const ok = onImportSave(text);
      setImportError(ok ? null : t.toastInvalidSave);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const savedCurrent = savedTimeline
    ? savedTimeline.entries[savedTimeline.cursor]?.state
    : null;

  return (
    <div className="min-h-[100dvh] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="w-full border-b border-white/15 bg-[#0D2B21]/90 px-4 sm:px-6 py-2.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4 sm:gap-8">
          <span className="font-display text-xl font-bold tracking-tight text-[#FAFBF7] whitespace-nowrap shrink-0">
            {t.brand}
          </span>
          <div className="hidden md:flex items-center gap-6 text-xs text-[#FAFBF7]/75">
            <span className="whitespace-nowrap">{t.offlineReady}</span>
            <span className="whitespace-nowrap">{t.undoForwardHistory}</span>
            <span className="whitespace-nowrap">{t.localOrCpu}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              aria-label={t.switchLanguageAria}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-md border border-[#C9963B]/70 bg-[#11382B] text-xs font-semibold text-[#FAFBF7] hover:bg-[#194c3b] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#C9963B]" />
              <span>{t.switchLanguageLabel}</span>
            </button>
            <PWAInstallButton variant="header" lang={lang} />
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Masthead & Resume */}
          <div className="lg:col-span-5 space-y-5 text-[#FAFBF7]">
            <div>
              <div className="inline-block px-4 py-1 bg-[#B91C1C] border-2 border-[#FAFBF7]/80 shadow-sm -rotate-2 mb-4">
                <span className="font-display text-lg font-bold tracking-[0.16em] text-[#FAFBF7]">
                  MONOPOLY
                </span>
              </div>
              <h1
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-[#FAFBF7]"
                style={{textWrap: 'balance'}}
              >
                {t.classicTabletopEdition}
              </h1>
              <p className="mt-3 text-sm text-[#FAFBF7]/80 leading-relaxed">{t.setupSubtitle}</p>
            </div>

            {savedCurrent && savedTimeline && (
              <div className="rounded-lg bg-[#FAFBF7] text-[#13261E] p-4 border border-[#C9963B] shadow-lg">
                <div className="text-xs font-semibold text-[#9A6E1C]">{t.savedLocalMatch}</div>
                <div className="mt-1 text-sm font-semibold">
                  {t.turnLabel} {savedCurrent.turnNumber} · {savedCurrent.players.length}{' '}
                  {t.players} · {t.stepOf(savedTimeline.cursor + 1, savedTimeline.entries.length)}
                </div>
                <button
                  type="button"
                  onClick={onResumeSaved}
                  className="mt-3 w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#11382B] text-[#FAFBF7] text-sm font-semibold hover:bg-[#194c3b] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  {t.resumeSavedMatch}
                </button>
              </div>
            )}

            <div className="pt-2 border-t border-white/15 space-y-2 text-xs text-[#FAFBF7]/75">
              <div>{t.offlineGithubNote}</div>
              <div className="flex items-center gap-3 pt-1">
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImport}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 min-h-[44px] text-xs font-medium text-[#FAFBF7] underline underline-offset-4 hover:text-[#C9963B] cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  {t.importSaveJson}
                </button>
              </div>
              {importError && <div className="text-amber-300">{importError}</div>}
            </div>
          </div>

          {/* Right Configuration Panel */}
          <div className="lg:col-span-7 rounded-lg bg-[#FAFBF7] text-[#13261E] border border-[#13261E]/25 shadow-2xl overflow-hidden">
            <div className="px-5 sm:px-6 py-3.5 bg-[#E8F0E3] border-b border-[#13261E]/12 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">{t.matchSetup}</h2>
              <button
                type="button"
                disabled={players.length >= 6}
                onClick={addPlayer}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-md bg-[#11382B] text-[#FAFBF7] text-xs font-semibold hover:bg-[#194c3b] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {t.addPlayer}
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Players list */}
              <div className="space-y-2.5">
                {players.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 p-2.5 rounded-md border border-[#13261E]/14 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => cycleToken(p)}
                      title={`${t.clickToChangeToken} (${getLocalizedTokenLabel(p.token, lang)})`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md hover:bg-[#E8F0E3] active:scale-95 transition-transform cursor-pointer"
                    >
                      <TokenIcon token={p.token} color={p.color} size="md" />
                    </button>

                    <input
                      type="text"
                      value={p.name}
                      maxLength={22}
                      onChange={(e) => updatePlayer(p.id, {name: e.target.value})}
                      aria-label={`${idx + 1}`}
                      className="flex-1 min-w-[120px] min-h-[44px] rounded border border-[#13261E]/20 px-3 py-2 text-sm font-medium bg-[#FAFBF7] focus:outline-2 focus:outline-[#11382B]"
                    />

                    <div className="flex items-center rounded-md bg-[#E8F0E3] p-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updatePlayer(p.id, {isBot: false})}
                        className={`inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                          !p.isBot
                            ? 'bg-white text-[#13261E] shadow-xs'
                            : 'text-[#13261E]/65 hover:text-[#13261E]'
                        }`}
                      >
                        <User className="w-3.5 h-3.5" />
                        {t.human}
                      </button>
                      <button
                        type="button"
                        onClick={() => updatePlayer(p.id, {isBot: true})}
                        className={`inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                          p.isBot
                            ? 'bg-white text-[#13261E] shadow-xs'
                            : 'text-[#13261E]/65 hover:text-[#13261E]'
                        }`}
                      >
                        <Bot className="w-3.5 h-3.5" />
                        {t.cpu}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={players.length <= 2}
                      onClick={() => removePlayer(p.id)}
                      aria-label={p.name}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded text-[#13261E]/50 hover:text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Rules options */}
              <div className="pt-4 border-t border-[#13261E]/12 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium">{t.startingCash}</span>
                  <div className="flex items-center gap-1 p-1 rounded-md bg-[#E8F0E3]">
                    {[1000, 1500, 2000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setStartingCash(amt)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded text-xs font-num font-semibold transition-colors cursor-pointer ${
                          startingCash === amt
                            ? 'bg-white text-[#13261E] shadow-xs'
                            : 'text-[#13261E]/70 hover:text-[#13261E]'
                        }`}
                      >
                        ${amt.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between gap-3 min-h-[44px] text-sm cursor-pointer">
                  <span>
                    {t.freeParkingJackpot}
                    <span className="block text-xs text-[#13261E]/60">
                      {t.freeParkingJackpotDesc}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={freeParkingJackpot}
                    onChange={(e) => setFreeParkingJackpot(e.target.checked)}
                    className="w-5 h-5 accent-[#11382B] shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 min-h-[44px] text-sm cursor-pointer">
                  <span>
                    {t.exactGoBonus}
                    <span className="block text-xs text-[#13261E]/60">{t.exactGoBonusDesc}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={doubleGoSalary}
                    onChange={(e) => setDoubleGoSalary(e.target.checked)}
                    className="w-5 h-5 accent-[#11382B] shrink-0"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartNewGame(players, {
                    startingCash,
                    freeParkingJackpot,
                    doubleGoSalary,
                  })
                }
                className="w-full min-h-[50px] py-3 rounded-md bg-[#B91C1C] text-white font-semibold text-base hover:bg-[#991B1B] active:scale-[0.99] transition-all shadow-sm cursor-pointer"
              >
                {t.startGame}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
