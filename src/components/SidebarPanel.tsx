import React, {useRef, useState} from 'react';
import {ArrowLeftRight, Building2, Download, History, Home, RotateCcw, Upload} from 'lucide-react';
import {COLOR_GROUP_META} from '../game/boardData';
import {
  canBuildOnSpace,
  canMortgageSpace,
  canSellBuildingOnSpace,
  canUnmortgageSpace,
  getCurrentPlayer,
  getPlayerById,
  getPlayerNetWorth,
  getPlayerOwnedSpaceIds,
  getUnmortgageCost,
  ownsFullColorGroup,
} from '../game/engine';
import {
  getLocalizedSpace,
  getUIStrings,
  localizeDynamicText,
  type Language,
} from '../game/i18n';
import type {GameState, GameTimeline} from '../game/types';
import {PWAInstallButton} from './PWAInstallButton';
import {TokenIcon} from './TokenIcon';

interface SidebarPanelProps {
  timeline: GameTimeline;
  state: GameState;
  lang: Language;
  isAnimating: boolean;
  onSelectSpace: (spaceId: number) => void;
  onBuild: (spaceId: number) => void;
  onSellBuilding: (playerId: string, spaceId: number) => void;
  onMortgage: (playerId: string, spaceId: number) => void;
  onUnmortgage: (spaceId: number) => void;
  onOpenTrade: () => void;
  onJumpToHistory: (index: number) => void;
  onExportSave: () => void;
  onImportSave: (jsonText: string) => boolean;
  onReturnToSetup: () => void;
}

type TabId = 'portfolio' | 'history' | 'offline';

export const SidebarPanel: React.FC<SidebarPanelProps> = ({
  timeline,
  state,
  lang,
  isAnimating,
  onSelectSpace,
  onBuild,
  onSellBuilding,
  onMortgage,
  onUnmortgage,
  onOpenTrade,
  onJumpToHistory,
  onExportSave,
  onImportSave,
  onReturnToSetup,
}) => {
  const t = getUIStrings(lang);
  const [activeTab, setActiveTab] = useState<TabId>('portfolio');
  const [inspectedPlayerId, setInspectedPlayerId] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<{ok: boolean; text: string} | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setInspectedPlayerId(null);
  }, [state.currentPlayerIndex]);

  const currentPlayer = getCurrentPlayer(state);
  const activeActorId =
    state.phase === 'DEBT_RESOLUTION' && state.debt ? state.debt.debtorId : currentPlayer.id;
  const viewedPlayerId =
    inspectedPlayerId && getPlayerById(state, inspectedPlayerId)
      ? inspectedPlayerId
      : activeActorId;
  const viewedPlayer = getPlayerById(state, viewedPlayerId) ?? currentPlayer;
  const isControllable =
    !isAnimating &&
    viewedPlayer.id === activeActorId &&
    !viewedPlayer.isBot &&
    (state.phase === 'PRE_ROLL' ||
      state.phase === 'POST_ROLL' ||
      state.phase === 'DEBT_RESOLUTION');

  const canProposeTrade =
    !isAnimating &&
    !currentPlayer.isBot &&
    (state.phase === 'PRE_ROLL' || state.phase === 'POST_ROLL') &&
    state.players.filter((p) => !p.bankrupt).length >= 2;

  const ownedSpaces = getPlayerOwnedSpaceIds(state, viewedPlayer.id);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!text) {
        setImportStatus({ok: false, text: t.emptyFileError});
        return;
      }
      const ok = onImportSave(text);
      setImportStatus({
        ok,
        text: ok ? t.importSaveImported : t.toastInvalidSave,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <aside className="w-full max-w-[760px] lg:max-w-none lg:w-[355px] xl:w-[410px] shrink-0 grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-col gap-3 lg:max-h-[calc(100dvh-96px)]">
      {/* Players Standings Card */}
      <section className="rounded-lg bg-[#FAFBF7] border border-[#13261E]/25 shadow-lg overflow-hidden">
        <div className="px-4 py-2.5 bg-[#E8F0E3] border-b border-[#13261E]/12 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-[#13261E]">{t.players}</h2>
          <span className="text-xs text-[#13261E]/70 font-num">
            {t.activeCount(
              state.players.filter((p) => !p.bankrupt).length,
              state.turnNumber
            )}
          </span>
        </div>

        <div className="divide-y divide-[#13261E]/10">
          {state.players.map((player, idx) => {
            const isCurrent = idx === state.currentPlayerIndex && state.phase !== 'GAME_OVER';
            const propCount = getPlayerOwnedSpaceIds(state, player.id).length;
            const netWorth = getPlayerNetWorth(state, player.id);

            return (
              <button
                key={player.id}
                type="button"
                onClick={() => {
                  setInspectedPlayerId(player.id);
                  setActiveTab('portfolio');
                }}
                className={`w-full min-h-[54px] px-4 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#FFFDF4]'
                    : player.bankrupt
                      ? 'bg-[#13261E]/5 opacity-55'
                      : 'hover:bg-[#F3F7F0] active:bg-[#E8F0E3]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <TokenIcon token={player.token} color={player.color} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-[#13261E] truncate">
                      <span className="truncate">{player.name}</span>
                    </div>
                    <div className="text-[11px] text-[#13261E]/65 flex items-center gap-1.5 truncate">
                      <span>
                        {player.bankrupt
                          ? t.bankrupt
                          : isCurrent
                            ? t.currentTurn
                            : player.isBot
                              ? t.cpu
                              : t.human}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-num">{t.deedsCount(propCount)}</span>
                      {player.inJail && !player.bankrupt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#B91C1C] font-semibold">{t.inJail}</span>
                        </>
                      )}
                      {player.getOutOfJailCards.length > 0 && !player.bankrupt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t.jailFreeShort(player.getOutOfJailCards.length)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-sm font-num font-bold text-[#13261E]">
                    ${player.cash.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-num text-[#13261E]/60">
                    {t.netShort} ${netWorth.toLocaleString()}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Workspace Card */}
      <section className="flex-1 min-h-[340px] max-h-[520px] lg:max-h-none flex flex-col rounded-lg bg-[#FAFBF7] border border-[#13261E]/25 shadow-lg overflow-hidden">
        {/* Segmented Control Tabs (44px touch height) */}
        <div className="p-1.5 bg-[#E8F0E3] border-b border-[#13261E]/12 grid grid-cols-3 gap-1 shrink-0">
          {(
            [
              {id: 'portfolio', label: t.tabPortfolio},
              {id: 'history', label: t.tabHistory(timeline.cursor + 1, timeline.entries.length)},
              {id: 'offline', label: t.tabOffline},
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-2 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#FAFBF7] text-[#13261E] shadow-xs'
                  : 'text-[#13261E]/70 hover:text-[#13261E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Portfolio */}
        {activeTab === 'portfolio' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-4 py-2 border-b border-[#13261E]/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <TokenIcon token={viewedPlayer.token} color={viewedPlayer.color} size="xs" />
                <span className="text-xs font-semibold text-[#13261E] truncate">
                  {t.playerDeeds(viewedPlayer.name)}
                </span>
                {viewedPlayer.id !== activeActorId && (
                  <button
                    type="button"
                    onClick={() => setInspectedPlayerId(null)}
                    className="min-h-[36px] px-1.5 text-[11px] underline text-[#11382B] cursor-pointer whitespace-nowrap"
                  >
                    {t.backToActive}
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={!canProposeTrade}
                onClick={onOpenTrade}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-md bg-[#11382B] text-[#FAFBF7] text-xs font-semibold hover:bg-[#194c3b] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {t.trade}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto touch-scroll p-3 space-y-2.5">
              {ownedSpaces.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#13261E]/60">
                  {t.noPropertiesYet(viewedPlayer.name)}
                </div>
              ) : (
                ownedSpaces.map((spaceId) => {
                  const space = getLocalizedSpace(spaceId, lang);
                  const prop = state.properties[spaceId];
                  const groupMeta = space.group ? COLOR_GROUP_META[space.group] : null;
                  const fullSet = Boolean(
                    space.group &&
                      space.kind === 'property' &&
                      ownsFullColorGroup(state, viewedPlayer.id, space.group)
                  );
                  const buildOk =
                    isControllable && canBuildOnSpace(state, viewedPlayer.id, spaceId).ok;
                  const sellOk =
                    isControllable && canSellBuildingOnSpace(state, viewedPlayer.id, spaceId).ok;
                  const mortOk =
                    isControllable && canMortgageSpace(state, viewedPlayer.id, spaceId).ok;
                  const unmortOk =
                    isControllable && canUnmortgageSpace(state, viewedPlayer.id, spaceId).ok;

                  return (
                    <div
                      key={spaceId}
                      className="rounded-md border border-[#13261E]/14 bg-white p-3 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectSpace(spaceId)}
                          className="flex items-center gap-2 min-w-0 min-h-[36px] text-left hover:underline cursor-pointer"
                        >
                          <span
                            className="w-3 h-3 rounded-[2px] shrink-0"
                            style={{backgroundColor: groupMeta?.hex ?? '#334155'}}
                          />
                          <span className="text-xs font-semibold text-[#13261E] truncate">
                            {space.name}
                          </span>
                        </button>
                        <div className="text-[11px] font-num text-[#13261E]/70 shrink-0">
                          {prop.mortgaged
                            ? t.mortgaged
                            : prop.houses === 5
                              ? t.hotel
                              : prop.houses > 0
                                ? `${prop.houses}${lang === 'es' ? 'C' : 'H'}`
                                : fullSet
                                  ? t.fullSet
                                  : `$${space.price}`}
                        </div>
                      </div>

                      {isControllable && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {space.kind === 'property' && (
                            <>
                              <button
                                type="button"
                                disabled={!buildOk}
                                onClick={() => onBuild(spaceId)}
                                className="inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded bg-[#11382B] text-[#FAFBF7] text-xs font-medium hover:bg-[#194c3b] active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                              >
                                {prop.houses === 4 ? (
                                  <Building2 className="w-3.5 h-3.5" />
                                ) : (
                                  <Home className="w-3.5 h-3.5" />
                                )}
                                {prop.houses === 4 ? t.hotel : t.plusHouse} (${space.houseCost})
                              </button>
                              <button
                                type="button"
                                disabled={!sellOk}
                                onClick={() => onSellBuilding(viewedPlayer.id, spaceId)}
                                className="min-h-[40px] px-2.5 py-1.5 rounded border border-[#13261E]/20 text-xs font-medium hover:bg-[#E8F0E3] active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                              >
                                {t.sellShort}
                              </button>
                            </>
                          )}
                          {prop.mortgaged ? (
                            <button
                              type="button"
                              disabled={!unmortOk}
                              onClick={() => onUnmortgage(spaceId)}
                              className="min-h-[40px] px-2.5 py-1.5 rounded bg-[#C9963B] text-[#13261E] text-xs font-semibold hover:bg-[#d8a74e] active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {t.unmortgage} (${getUnmortgageCost(spaceId)})
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!mortOk}
                              onClick={() => onMortgage(viewedPlayer.id, spaceId)}
                              className="min-h-[40px] px-2.5 py-1.5 rounded border border-[#B91C1C]/35 text-[#B91C1C] text-xs font-medium hover:bg-[#FEF2F2] active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {t.mortgage} (+${space.mortgageValue})
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Interactive History Timeline */}
        {activeTab === 'history' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-4 py-2.5 border-b border-[#13261E]/10 flex items-center justify-between text-xs text-[#13261E]/70 shrink-0">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#13261E]">
                <History className="w-3.5 h-3.5" />
                {t.tapStepToJump}
              </span>
              <span className="font-num">
                {t.stepOf(timeline.cursor + 1, timeline.entries.length)}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto touch-scroll divide-y divide-[#13261E]/8">
              {[...timeline.entries].reverse().map((entry, revIdx) => {
                const realIdx = timeline.entries.length - 1 - revIdx;
                const isCurrent = realIdx === timeline.cursor;
                const isFuture = realIdx > timeline.cursor;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onJumpToHistory(realIdx)}
                    className={`w-full min-h-[46px] px-4 py-2.5 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#E8F0E3] font-semibold text-[#13261E]'
                        : isFuture
                          ? 'bg-[#FAFBF7] text-[#13261E]/45 hover:bg-[#F3F7F0]'
                          : 'bg-white text-[#13261E]/85 hover:bg-[#F3F7F0]'
                    }`}
                  >
                    <span className="leading-snug">
                      <span className="font-num text-[#13261E]/55 mr-1.5">#{realIdx + 1}</span>
                      {localizeDynamicText(entry.label, lang)}
                    </span>
                    <span className="font-num text-[10px] shrink-0 text-[#13261E]/55">
                      {isCurrent
                        ? t.currentStep
                        : isFuture
                          ? t.forwardStep
                          : `T${entry.turnNumber}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Offline & Save */}
        {activeTab === 'offline' && (
          <div className="flex-1 overflow-y-auto touch-scroll p-4 space-y-4 text-xs text-[#13261E]/80">
            <div>
              <h3 className="font-display text-sm font-bold text-[#13261E] mb-1">
                {t.localOfflineStorage}
              </h3>
              <p className="leading-relaxed">{t.offlineStorageDesc(timeline.entries.length)}</p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onExportSave}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#11382B] text-[#FAFBF7] text-xs font-semibold hover:bg-[#194c3b] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {t.exportSaveJson}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-[#13261E]/25 bg-white text-[#13261E] text-xs font-semibold hover:bg-[#E8F0E3] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {t.importSaveJson}
              </button>

              {importStatus && (
                <p
                  className={`text-xs font-medium text-center ${
                    importStatus.ok ? 'text-[#1E7A46]' : 'text-[#B91C1C]'
                  }`}
                >
                  {importStatus.text}
                </p>
              )}

              <PWAInstallButton variant="panel" lang={lang} />
            </div>

            <div className="pt-3 border-t border-[#13261E]/12">
              <button
                type="button"
                onClick={onReturnToSetup}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-[#B91C1C]/35 text-[#B91C1C] bg-white text-xs font-semibold hover:bg-[#FEF2F2] active:scale-[0.98] transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {t.newGameSetup}
              </button>
            </div>
          </div>
        )}
      </section>
    </aside>
  );
};
