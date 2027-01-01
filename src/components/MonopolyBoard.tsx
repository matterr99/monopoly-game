import React from 'react';
import {
  ArrowRight,
  Gavel,
  HandCoins,
  HelpCircle,
  Landmark,
  Lightbulb,
  Pause,
  Play,
  RotateCw,
  ShieldAlert,
  Train,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  BOARD_SPACES,
  COLOR_GROUP_META,
  getSpaceCenterPercent,
  getSpaceGridCoords,
} from '../game/boardData';
import {
  getCurrentPlayer,
  getPlayerById,
  getPlayerLiquidationValue,
  getPlayerNetWorth,
} from '../game/engine';
import {
  getLocalizedCard,
  getLocalizedSpace,
  getUIStrings,
  localizeDynamicText,
  type Language,
} from '../game/i18n';
import type {GameState, PlayerState, SpaceDef} from '../game/types';
import {DicePair} from './DicePair';
import {TokenIcon} from './TokenIcon';

interface MonopolyBoardProps {
  state: GameState;
  rollKey: number;
  isDiceRolling: boolean;
  visualPositions: Record<string, number>;
  movingPlayerId: string | null;
  hopTick: number;
  trailSpaceIds: number[];
  lang: Language;
  isBotTurn: boolean;
  botPaused: boolean;
  canStepForward: boolean;
  onSelectSpace: (spaceId: number) => void;
  onRollDice: () => void;
  onPayJailFine: () => void;
  onUseJailCard: () => void;
  onBuyProperty: () => void;
  onStartAuction: () => void;
  onBidAuction: (amount: number) => void;
  onPassAuction: () => void;
  onApplyCard: () => void;
  onSettleDebt: () => void;
  onDeclareBankruptcy: () => void;
  onRespondTrade: (accept: boolean) => void;
  onEndTurn: () => void;
  onOpenTrade: () => void;
  onResumeBot: () => void;
  onStepForward: () => void;
  onPlayAgain: () => void;
}

const CLUSTER_OFFSETS: Array<[number, number]> = [
  [-1.4, -1.2],
  [1.4, -1.2],
  [-1.4, 1.3],
  [1.4, 1.3],
  [0, -1.9],
  [0, 1.9],
];

function renderBuildings(houses: number, vertical: boolean) {
  if (houses <= 0) return null;
  if (houses === 5) {
    return (
      <span
        title="Hotel"
        className="inline-block w-3 h-2.5 rounded-[2px] bg-[#B91C1C] border border-white/80 shadow-xs"
      />
    );
  }
  return (
    <div className={`flex ${vertical ? 'flex-col' : 'flex-row'} items-center justify-center gap-[2px]`}>
      {Array.from({length: houses}).map((_, idx) => (
        <span
          key={idx}
          className="inline-block w-2 h-2 rounded-[1.5px] bg-[#15803D] border border-white/85 shadow-xs"
        />
      ))}
    </div>
  );
}

function renderTileIcon(space: SpaceDef) {
  switch (space.kind) {
    case 'railroad':
      return <Train className="w-3.5 h-3.5 text-[#13261E]/80 shrink-0" />;
    case 'utility':
      return space.id === 12 ? (
        <Lightbulb className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
      ) : (
        <Zap className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
      );
    case 'chance':
      return <HelpCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />;
    case 'community_chest':
      return <Landmark className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />;
    case 'tax':
      return <HandCoins className="w-3.5 h-3.5 text-[#13261E]/75 shrink-0" />;
    default:
      return null;
  }
}

export const MonopolyBoard: React.FC<MonopolyBoardProps> = ({
  state,
  rollKey,
  isDiceRolling,
  visualPositions,
  movingPlayerId,
  hopTick,
  trailSpaceIds,
  lang,
  isBotTurn,
  botPaused,
  canStepForward,
  onSelectSpace,
  onRollDice,
  onPayJailFine,
  onUseJailCard,
  onBuyProperty,
  onStartAuction,
  onBidAuction,
  onPassAuction,
  onApplyCard,
  onSettleDebt,
  onDeclareBankruptcy,
  onRespondTrade,
  onEndTurn,
  onOpenTrade,
  onResumeBot,
  onStepForward,
  onPlayAgain,
}) => {
  const t = getUIStrings(lang);
  const currentPlayer = getCurrentPlayer(state);
  const activePlayers = state.players.filter((p) => !p.bankrupt);
  const localizedBanner = localizeDynamicText(state.lastBanner, lang);
  const currentVisualPos = visualPositions[currentPlayer.id] ?? currentPlayer.position;
  const currentSpace = getLocalizedSpace(currentVisualPos, lang);
  const isAnimating = isDiceRolling || movingPlayerId !== null;
  const trailSet = new Set(trailSpaceIds);

  // Group active players by visual slot so pieces on the same space never stack blindly
  const slotGroups = new Map<string, PlayerState[]>();
  for (const p of activePlayers) {
    const vPos = visualPositions[p.id] ?? p.position;
    const isJailedVisual = vPos === 10 && p.inJail && movingPlayerId !== p.id;
    const key = `${vPos}_${isJailedVisual ? 'jail' : 'norm'}`;
    const list = slotGroups.get(key) ?? [];
    list.push(p);
    slotGroups.set(key, list);
  }

  const renderSpace = (rawSpace: SpaceDef) => {
    const space = getLocalizedSpace(rawSpace.id, lang);
    const coords = getSpaceGridCoords(space.id);
    const prop = state.properties[space.id];
    const owner = prop?.ownerId ? getPlayerById(state, prop.ownerId) : null;
    const groupMeta = space.group ? COLOR_GROUP_META[space.group] : null;
    const isCurrentPos = !currentPlayer.bankrupt && currentVisualPos === space.id;
    const isPendingBuy = !isAnimating && state.pendingPurchaseSpaceId === space.id;
    const isAuctionTarget = !isAnimating && state.auction?.spaceId === space.id;
    const isTrail = trailSet.has(space.id);

    // Corner spaces
    if (coords.side === 'corner') {
      return (
        <button
          key={space.id}
          type="button"
          onClick={() => onSelectSpace(space.id)}
          style={{gridRow: coords.row, gridColumn: coords.col}}
          className={`relative flex flex-col items-center justify-between p-1.5 border border-[#13261E]/35 text-center transition-colors hover:bg-[#F1F6EE] active:bg-[#E4EFE0] focus-visible:outline-2 focus-visible:outline-[#C9963B] cursor-pointer select-none overflow-hidden ${
            isTrail ? 'bg-[#FBF0D1]' : 'bg-[#FAFBF7]'
          } ${isCurrentPos ? 'ring-2 ring-inset ring-[#C9963B] z-10' : ''}`}
        >
          {space.id === 0 && (
            <>
              <span className="text-[8px] sm:text-[9px] font-semibold text-[#13261E]/70 leading-tight">
                {t.collectGo200}
              </span>
              <span className="font-display text-sm sm:text-lg font-bold text-[#B91C1C] tracking-tight leading-none">
                {t.goLabel}
              </span>
              <ArrowRight className="w-4 h-4 text-[#B91C1C] rotate-180" />
            </>
          )}

          {space.id === 10 && (
            <div className="w-full h-full flex flex-col justify-between">
              <div className="flex justify-end">
                <div className="w-[68%] aspect-square bg-[#E07A1F]/20 border border-[#13261E]/40 rounded-[2px] flex flex-col items-center justify-center p-0.5">
                  <span className="text-[7px] sm:text-[8px] font-bold text-[#13261E] leading-none">
                    {t.inJailShort}
                  </span>
                </div>
              </div>
              <span className="text-[7px] sm:text-[8px] font-semibold text-[#13261E]/75 leading-none text-left">
                {t.justVisiting}
              </span>
            </div>
          )}

          {space.id === 20 && (
            <>
              <span className="text-[8px] sm:text-[9px] font-bold text-[#13261E] leading-tight">
                {t.freeParkingShort}
              </span>
              <span className="font-display text-base sm:text-lg font-bold text-[#1E7A46] leading-none">
                P
              </span>
              <span className="text-[8px] font-num font-semibold text-[#13261E]/75">
                {state.settings.freeParkingJackpot ? `$${state.freeParkingPot}` : t.restLabel}
              </span>
            </>
          )}

          {space.id === 30 && (
            <>
              <span className="text-[8px] sm:text-[9px] font-bold text-[#13261E] leading-tight">
                {t.goToLabel}
              </span>
              <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5 text-[#B91C1C]" />
              <span className="text-[8px] sm:text-[9px] font-bold text-[#B91C1C] leading-none">
                {t.jailCaps}
              </span>
            </>
          )}
        </button>
      );
    }

    // Standard side tiles
    const isVerticalBand = coords.side === 'left' || coords.side === 'right';
    const showBand = space.kind === 'property' && groupMeta;

    const bandEl = showBand ? (
      <div
        className={`flex items-center justify-center shrink-0 ${
          isVerticalBand ? 'w-[24%] h-full' : 'h-[24%] w-full'
        }`}
        style={{
          backgroundColor: groupMeta.hex,
          borderColor: 'rgba(19,38,30,0.28)',
          borderBottomWidth: coords.side === 'bottom' ? 1 : 0,
          borderTopWidth: coords.side === 'top' ? 1 : 0,
          borderLeftWidth: coords.side === 'left' ? 1 : 0,
          borderRightWidth: coords.side === 'right' ? 1 : 0,
        }}
      >
        {prop && renderBuildings(prop.houses, isVerticalBand)}
      </div>
    ) : null;

    const bodyEl = (
      <div className="flex-1 min-w-0 min-h-0 flex flex-col items-center justify-between p-0.5 sm:p-1 text-center relative">
        <span className="text-[7.5px] sm:text-[9px] font-semibold text-[#13261E] leading-[1.1] line-clamp-2 w-full">
          {space.shortName}
        </span>

        {!showBand && renderTileIcon(space)}

        {space.price ? (
          <span className="text-[7.5px] sm:text-[9px] font-num font-semibold text-[#13261E]/80 leading-none">
            ${space.price}
          </span>
        ) : space.taxAmount ? (
          <span className="text-[7.5px] sm:text-[9px] font-num font-semibold text-[#B91C1C] leading-none">
            -${space.taxAmount}
          </span>
        ) : (
          <span className="h-1" />
        )}

        {/* Mortgaged overlay */}
        {prop?.mortgaged && (
          <div className="absolute inset-0 bg-[#13261E]/18 flex items-center justify-center pointer-events-none">
            <span className="text-[7px] font-bold bg-[#FAFBF7]/90 text-[#B91C1C] px-1 rounded-[2px] border border-[#B91C1C]/40">
              {t.mortShort}
            </span>
          </div>
        )}
      </div>
    );

    const flexDirection =
      coords.side === 'bottom'
        ? 'flex-col'
        : coords.side === 'top'
          ? 'flex-col-reverse'
          : coords.side === 'left'
            ? 'flex-row-reverse'
            : 'flex-row';

    return (
      <button
        key={space.id}
        type="button"
        onClick={() => onSelectSpace(space.id)}
        style={{gridRow: coords.row, gridColumn: coords.col}}
        className={`relative flex ${flexDirection} border border-[#13261E]/30 transition-colors hover:bg-[#F0F5EC] active:bg-[#E4EFE0] focus-visible:outline-2 focus-visible:outline-[#C9963B] cursor-pointer select-none overflow-hidden ${
          isTrail
            ? 'bg-[#FBF0D1]'
            : isCurrentPos || isPendingBuy || isAuctionTarget
              ? 'bg-[#FFFDF5]'
              : 'bg-[#FAFBF7]'
        } ${
          isCurrentPos || isPendingBuy || isAuctionTarget
            ? 'ring-2 ring-inset ring-[#C9963B] z-10'
            : ''
        }`}
      >
        {bandEl}
        {bodyEl}

        {/* Owner indicator bar on outer edge */}
        {owner && (
          <span
            aria-label={owner.name}
            className={`absolute pointer-events-none ${
              coords.side === 'bottom'
                ? 'bottom-0 inset-x-0 h-[3px]'
                : coords.side === 'top'
                  ? 'top-0 inset-x-0 h-[3px]'
                  : coords.side === 'left'
                    ? 'left-0 inset-y-0 w-[3px]'
                    : 'right-0 inset-y-0 w-[3px]'
            }`}
            style={{backgroundColor: owner.color}}
          />
        )}
      </button>
    );
  };

  // Render floating GPU-animated pieces layer
  const renderAnimatedPiecesOverlay = () => {
    return (
      <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
        {activePlayers.map((player) => {
          const vPos = visualPositions[player.id] ?? player.position;
          const isMoving = movingPlayerId === player.id;
          const isCurrent = player.id === currentPlayer.id && state.phase !== 'GAME_OVER';
          const isJailedVisual = vPos === 10 && player.inJail && !isMoving;
          const center = getSpaceCenterPercent(vPos, isJailedVisual);

          const key = `${vPos}_${isJailedVisual ? 'jail' : 'norm'}`;
          const peers = slotGroups.get(key) ?? [player];
          const peerIdx = peers.findIndex((p) => p.id === player.id);

          let offsetX = 0;
          let offsetY = 0;
          if (peers.length > 1 && !isMoving) {
            const pair = CLUSTER_OFFSETS[peerIdx % CLUSTER_OFFSETS.length];
            offsetX = pair[0];
            offsetY = pair[1];
          }

          const finalX = center.x + offsetX;
          const finalY = center.y + offsetY;
          const coords = getSpaceGridCoords(vPos);
          const labelVerticalClass = coords.row === 1 ? 'top-full mt-1' : 'bottom-full mb-1';
          const labelHorizontalClass =
            coords.col === 1
              ? 'left-0'
              : coords.col === 11
                ? 'right-0'
                : 'left-1/2 -translate-x-1/2';

          return (
            <div
              key={player.id}
              className="absolute inset-0 pointer-events-none transition-transform duration-150 ease-out will-change-transform"
              style={{
                transform: `translate3d(${finalX}%, ${finalY}%, 0)`,
                zIndex: isMoving ? 50 : isCurrent ? 40 : 20,
              }}
            >
              <div className="-translate-x-1/2 -translate-y-1/2 relative inline-flex items-center justify-center">
                {/* Floating name tag while moving so players easily track the hopping piece */}
                {isMoving && (
                  <span
                    className={`absolute ${labelVerticalClass} ${labelHorizontalClass} px-1.5 py-0.5 rounded bg-[#13261E]/92 text-[#FAFBF7] text-[9px] font-semibold whitespace-nowrap shadow-md border border-[#C9963B]/70`}
                  >
                    {player.name}
                  </span>
                )}

                <div
                  key={isMoving ? `hop-${hopTick}` : 'idle'}
                  className={`relative inline-flex items-center justify-center ${
                    isMoving ? 'animate-piece-hop' : ''
                  }`}
                >
                  {/* Active / moving piece brass halo ring */}
                  {(isMoving || isCurrent) && (
                    <span
                      aria-hidden="true"
                      className={`absolute -inset-1 rounded-full border-2 ${
                        isMoving
                          ? 'border-[#C9963B] animate-piece-halo'
                          : 'border-[#C9963B]/70'
                      }`}
                    />
                  )}
                  <TokenIcon
                    token={player.token}
                    color={player.color}
                    size={isMoving || isCurrent ? 'md' : 'sm'}
                    title={player.name}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Render center action stage controls
  const renderCenterActionArea = () => {
    // While dice are tumbling or a player piece is hopping across the board, keep focus on movement!
    if (isAnimating) {
      const mover = movingPlayerId ? getPlayerById(state, movingPlayerId) : currentPlayer;
      const stepSpace = mover
        ? getLocalizedSpace(visualPositions[mover.id] ?? mover.position, lang)
        : currentSpace;

      return (
        <div className="w-full max-w-md bg-[#FAFBF7]/95 border border-[#C9963B] rounded-lg p-3.5 sm:p-4 shadow-sm text-center">
          <div className="flex items-center justify-center gap-2 text-sm font-semibold text-[#13261E]">
            {mover && <TokenIcon token={mover.token} color={mover.color} size="sm" />}
            <span>
              {isDiceRolling
                ? t.playerRollingDice(mover?.name ?? '')
                : t.playerMovingThrough(mover?.name ?? '', stepSpace.name)}
            </span>
          </div>
        </div>
      );
    }

    if (state.phase === 'GAME_OVER') {
      const winner = state.winnerId ? getPlayerById(state, state.winnerId) : null;
      return (
        <div className="w-full max-w-md bg-[#FAFBF7] border border-[#13261E]/20 rounded-lg p-4 sm:p-5 shadow-md text-center">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#C9963B]/20 text-[#9A6E1C] mb-2">
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#13261E]">
            {winner ? `${winner.name} ${t.winsExcl}` : t.matchComplete}
          </h2>
          {winner && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-[#13261E]/80 font-num">
              <TokenIcon token={winner.token} color={winner.color} size="sm" />
              <span>
                {t.cashLabel} ${winner.cash.toLocaleString()}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.netWorthLabel} ${getPlayerNetWorth(state, winner.id).toLocaleString()}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.turnLabel} {state.turnNumber}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={onPlayAgain}
            className="mt-4 min-h-[48px] px-6 py-2.5 rounded-md bg-[#11382B] text-[#FAFBF7] text-sm font-semibold hover:bg-[#194c3b] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            {t.playAgain}
          </button>
        </div>
      );
    }

    // CPU auto-play paused (History Mode)
    if (isBotTurn && botPaused) {
      const activeActor =
        state.phase === 'AUCTION' && state.auction
          ? getPlayerById(
              state,
              state.auction.activeBidderIds[state.auction.currentBidderIndex]
            )
          : state.phase === 'DEBT_RESOLUTION' && state.debt
            ? getPlayerById(state, state.debt.debtorId)
            : currentPlayer;

      return (
        <div className="w-full max-w-md bg-[#FAFBF7] border border-[#C9963B] rounded-lg p-3.5 sm:p-4 shadow-md text-center">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#9A6E1C] mb-1">
            <Pause className="w-3.5 h-3.5" />
            <span>{t.cpuPausedTitle}</span>
          </div>
          <p className="text-xs sm:text-sm text-[#13261E] mb-3">
            {t.cpuPausedDesc(activeActor?.name ?? 'CPU')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onResumeBot}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md bg-[#11382B] text-[#FAFBF7] text-xs font-semibold hover:bg-[#194c3b] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              {t.resumeCpu}
            </button>
            {canStepForward && (
              <button
                type="button"
                onClick={onStepForward}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md border border-[#13261E]/25 bg-white text-[#13261E] text-xs font-semibold hover:bg-[#E8F0E3] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                {t.stepForward}
              </button>
            )}
          </div>
        </div>
      );
    }

    // Active CPU turn
    if (isBotTurn) {
      const botActor =
        state.phase === 'AUCTION' && state.auction
          ? getPlayerById(
              state,
              state.auction.activeBidderIds[state.auction.currentBidderIndex]
            )
          : state.phase === 'DEBT_RESOLUTION' && state.debt
            ? getPlayerById(state, state.debt.debtorId)
            : currentPlayer;

      return (
        <div className="w-full max-w-md bg-[#FAFBF7]/95 border border-[#13261E]/18 rounded-lg p-3.5 sm:p-4 shadow-sm text-center">
          <div className="flex items-center justify-center gap-2 mb-1.5">
            {botActor && <TokenIcon token={botActor.token} color={botActor.color} size="sm" />}
            <span className="text-sm font-semibold text-[#13261E]">
              {t.takingTurn(botActor?.name ?? 'CPU')}
            </span>
          </div>
          <p className="text-xs text-[#13261E]/75">{localizedBanner}</p>
        </div>
      );
    }

    // Human phases
    if (state.phase === 'CARD_REVEAL' && state.activeCard) {
      const card = getLocalizedCard(state.activeCard, lang);
      const isChance = card.deck === 'chance';
      return (
        <div
          className={`w-full max-w-md rounded-lg p-3.5 sm:p-4 shadow-md border-2 text-center ${
            isChance
              ? 'bg-[#FFF7E6] border-[#C9963B]'
              : 'bg-[#EFF6FF] border-[#1C4E9C]'
          }`}
        >
          <div className="text-xs font-bold tracking-wide text-[#13261E]/75 mb-1">
            {isChance ? t.chanceCard : t.communityChest}
          </div>
          <h3 className="font-display text-base font-bold text-[#13261E]">{card.title}</h3>
          <p className="mt-1.5 text-xs sm:text-sm text-[#13261E]/85 leading-snug">{card.text}</p>
          <button
            type="button"
            onClick={onApplyCard}
            className="mt-3.5 min-h-[46px] px-6 py-2 rounded-md bg-[#11382B] text-[#FAFBF7] text-sm font-semibold hover:bg-[#194c3b] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            {t.applyCard}
          </button>
        </div>
      );
    }

    if (state.phase === 'BUY_DECISION' && state.pendingPurchaseSpaceId !== null) {
      const space = getLocalizedSpace(state.pendingPurchaseSpaceId, lang);
      const price = space.price ?? 0;
      const groupMeta = space.group ? COLOR_GROUP_META[space.group] : null;
      const canAfford = currentPlayer.cash >= price;

      return (
        <div className="w-full max-w-md bg-[#FAFBF7] border border-[#13261E]/25 rounded-lg overflow-hidden shadow-md">
          {groupMeta && (
            <div
              className="px-4 py-2 text-xs font-semibold flex items-center justify-between"
              style={{backgroundColor: groupMeta.hex, color: groupMeta.textHex}}
            >
              <span>{space.name}</span>
              <span className="font-num">${price}</span>
            </div>
          )}
          <div className="p-3.5 sm:p-4 text-center">
            <p className="text-xs text-[#13261E]/75 mb-3">
              {space.kind === 'property' && space.rents
                ? t.streetSummary(space.rents[0], space.rents[0] * 2, space.houseCost ?? 50)
                : space.kind === 'railroad'
                  ? t.rrSummary
                  : t.utilitySummary}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={!canAfford}
                onClick={onBuyProperty}
                className="min-h-[46px] px-5 py-2 rounded-md bg-[#11382B] text-[#FAFBF7] text-sm font-semibold hover:bg-[#194c3b] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
              >
                {t.buyFor(price)}
              </button>
              <button
                type="button"
                onClick={onStartAuction}
                className="inline-flex items-center gap-1.5 min-h-[46px] px-4 py-2 rounded-md border border-[#13261E]/25 bg-white text-[#13261E] text-sm font-semibold hover:bg-[#E8F0E3] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Gavel className="w-4 h-4" />
                {t.auction}
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (state.phase === 'AUCTION' && state.auction) {
      const auction = state.auction;
      const space = getLocalizedSpace(auction.spaceId, lang);
      const activeBidderId = auction.activeBidderIds[auction.currentBidderIndex];
      const bidder = getPlayerById(state, activeBidderId)!;
      const leader = auction.highestBidderId
        ? getPlayerById(state, auction.highestBidderId)
        : null;
      const minBid = auction.highestBid === 0 ? 10 : auction.highestBid + 10;

      return (
        <div className="w-full max-w-md bg-[#FAFBF7] border border-[#C9963B] rounded-lg p-3.5 sm:p-4 shadow-md text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#9A6E1C]">
            <Gavel className="w-3.5 h-3.5" />
            <span>
              {t.liveAuction} · {space.name}
            </span>
          </div>
          <div className="mt-1.5 text-sm font-num text-[#13261E]">
            {t.highBid} <strong>${auction.highestBid}</strong>{' '}
            {leader ? `(${leader.name})` : t.openingBid}
          </div>
          <div className="mt-1 flex items-center justify-center gap-1.5 text-xs text-[#13261E]/80">
            <TokenIcon token={bidder.token} color={bidder.color} size="xs" />
            <span>{t.turnToBid(bidder.name, bidder.cash)}</span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {[minBid, minBid + 20, minBid + 50].map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={bidder.cash < amt}
                onClick={() => onBidAuction(amt)}
                className="min-h-[44px] px-3.5 py-2 rounded-md bg-[#11382B] text-[#FAFBF7] text-xs font-num font-semibold hover:bg-[#194c3b] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
              >
                {t.bidAmount(amt)}
              </button>
            ))}
            <button
              type="button"
              onClick={onPassAuction}
              className="min-h-[44px] px-4 py-2 rounded-md border border-[#13261E]/25 bg-white text-[#13261E] text-xs font-semibold hover:bg-[#E8F0E3] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              {t.pass}
            </button>
          </div>
        </div>
      );
    }

    if (state.phase === 'DEBT_RESOLUTION' && state.debt) {
      const debtor = getPlayerById(state, state.debt.debtorId)!;
      const creditorName =
        state.debt.creditorId === 'bank'
          ? t.theBank
          : state.debt.creditorId === 'all_players'
            ? t.otherPlayers
            : getPlayerById(state, state.debt.creditorId)?.name ?? t.theBank;
      const canPayNow = debtor.cash >= state.debt.amount;
      const maxLiquidation = getPlayerLiquidationValue(state, debtor.id);
      const localizedReason = localizeDynamicText(state.debt.reason, lang);

      return (
        <div className="w-full max-w-md bg-[#FEF2F2] border border-[#B91C1C]/45 rounded-lg p-3.5 sm:p-4 shadow-md text-center">
          <div className="text-xs font-semibold text-[#B91C1C]">{t.debtResolutionTitle}</div>
          <p className="mt-1 text-xs sm:text-sm text-[#13261E]">
            {t.debtOwes(debtor.name, state.debt.amount, creditorName, localizedReason)}
          </p>
          <p className="mt-1 text-xs text-[#13261E]/75 font-num">
            {t.debtCashSummary(debtor.cash, maxLiquidation)}
          </p>
          {!canPayNow && (
            <p className="mt-1.5 text-xs text-[#13261E]/75">{t.debtRaiseHint}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={!canPayNow}
              onClick={onSettleDebt}
              className="min-h-[44px] px-4 py-2 rounded-md bg-[#11382B] text-[#FAFBF7] text-xs font-semibold hover:bg-[#194c3b] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
            >
              {t.payAmount(state.debt.amount)}
            </button>
            <button
              type="button"
              onClick={onDeclareBankruptcy}
              className="min-h-[44px] px-4 py-2 rounded-md bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              {t.declareBankruptcy}
            </button>
          </div>
        </div>
      );
    }

    if (state.phase === 'TRADE_REVIEW' && state.pendingTrade) {
      const offer = state.pendingTrade;
      const from = getPlayerById(state, offer.fromPlayerId)!;
      const to = getPlayerById(state, offer.toPlayerId)!;

      return (
        <div className="w-full max-w-md bg-[#FAFBF7] border border-[#C9963B] rounded-lg p-3.5 sm:p-4 shadow-md text-center">
          <div className="text-xs font-semibold text-[#9A6E1C]">{t.incomingTrade}</div>
          <p className="mt-1 text-xs sm:text-sm text-[#13261E]">
            {t.reviewProposal(to.name, from.name)}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 text-left text-xs bg-[#E8F0E3]/60 rounded p-2.5 border border-[#13261E]/10">
            <div>
              <div className="font-semibold text-[#13261E] mb-0.5">{t.playerGives(from.name)}</div>
              {offer.offerCash > 0 && <div className="font-num">${offer.offerCash}</div>}
              {offer.offerProperties.map((id) => (
                <div key={id}>{getLocalizedSpace(id, lang).shortName}</div>
              ))}
              {offer.offerJailCards > 0 && <div>{t.jailFreeCardCount(offer.offerJailCards)}</div>}
            </div>
            <div>
              <div className="font-semibold text-[#13261E] mb-0.5">{t.playerGives(to.name)}</div>
              {offer.requestCash > 0 && <div className="font-num">${offer.requestCash}</div>}
              {offer.requestProperties.map((id) => (
                <div key={id}>{getLocalizedSpace(id, lang).shortName}</div>
              ))}
              {offer.requestJailCards > 0 && (
                <div>{t.jailFreeCardCount(offer.requestJailCards)}</div>
              )}
            </div>
          </div>
          <div className="mt-3 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onRespondTrade(true)}
              className="min-h-[44px] px-4 py-2 rounded-md bg-[#11382B] text-[#FAFBF7] text-xs font-semibold hover:bg-[#194c3b] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              {t.acceptTrade}
            </button>
            <button
              type="button"
              onClick={() => onRespondTrade(false)}
              className="min-h-[44px] px-4 py-2 rounded-md border border-[#13261E]/25 bg-white text-[#13261E] text-xs font-semibold hover:bg-[#E8F0E3] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              {t.decline}
            </button>
          </div>
        </div>
      );
    }

    if (state.phase === 'PRE_ROLL') {
      return (
        <div className="w-full max-w-md bg-[#FAFBF7]/95 border border-[#13261E]/18 rounded-lg p-3 sm:p-3.5 shadow-sm text-center">
          <p className="text-xs sm:text-sm text-[#13261E] mb-3 leading-snug">{localizedBanner}</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onRollDice}
              className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-md bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] active:scale-[0.98] transition-all shadow-xs cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="w-4 h-4" />
              {currentPlayer.inJail
                ? t.rollForDoubles(currentPlayer.jailTurns + 1)
                : state.extraRollPending
                  ? t.rollDoublesBonus
                  : t.rollDice}
            </button>
            {currentPlayer.inJail && (
              <>
                <button
                  type="button"
                  disabled={currentPlayer.cash < 50}
                  onClick={onPayJailFine}
                  className="min-h-[48px] px-4 py-2.5 rounded-md bg-[#11382B] text-[#FAFBF7] text-xs font-semibold hover:bg-[#194c3b] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
                >
                  {t.pay50Bail}
                </button>
                {currentPlayer.getOutOfJailCards.length > 0 && (
                  <button
                    type="button"
                    onClick={onUseJailCard}
                    className="min-h-[48px] px-4 py-2.5 rounded-md bg-[#C9963B] text-[#13261E] text-xs font-semibold hover:bg-[#d8a74e] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                  >
                    {t.useJailFreeCard}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      );
    }

    // POST_ROLL
    return (
      <div className="w-full max-w-md bg-[#FAFBF7]/95 border border-[#13261E]/18 rounded-lg p-3 sm:p-3.5 shadow-sm text-center">
        <p className="text-xs sm:text-sm text-[#13261E] mb-3 leading-snug">{localizedBanner}</p>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onEndTurn}
            className="min-h-[48px] px-6 py-2.5 rounded-md bg-[#11382B] text-[#FAFBF7] text-sm font-semibold hover:bg-[#194c3b] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            {t.endTurn}
          </button>
          <button
            type="button"
            onClick={onOpenTrade}
            className="min-h-[48px] px-4 py-2.5 rounded-md border border-[#13261E]/25 bg-white text-[#13261E] text-sm font-semibold hover:bg-[#E8F0E3] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            {t.proposeTrade}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full aspect-square max-w-[min(760px,96vw)] lg:max-w-[min(860px,calc(100dvh-96px))] mx-auto rounded-lg bg-[#13261E] p-1.5 sm:p-2 shadow-2xl border border-[#C9963B]/45">
      <div className="relative w-full h-full monopoly-board-grid bg-[#E5EFE0] rounded-[4px] overflow-hidden">
        {BOARD_SPACES.map(renderSpace)}

        {/* Center 9x9 Interior */}
        <div
          style={{gridRow: '2 / 11', gridColumn: '2 / 11'}}
          className="relative flex flex-col items-center justify-between p-2 sm:p-4 bg-[#E5EFE0] overflow-y-auto touch-scroll"
        >
          {/* Decorative deck corners */}
          <div className="w-full flex items-start justify-between pointer-events-none select-none">
            <div className="hidden sm:flex flex-col items-center justify-center w-20 h-12 rounded border border-dashed border-[#1C4E9C]/45 bg-[#EFF6FF]/65 -rotate-6 text-[9px] font-bold text-[#1C4E9C]">
              <span>{t.communityChestTwoLine[0]}</span>
              <span>{t.communityChestTwoLine[1]}</span>
            </div>

            <div className="mx-auto text-center">
              <div className="inline-block px-3 sm:px-6 py-0.5 sm:py-1.5 bg-[#B91C1C] border-2 border-[#13261E] shadow-sm -rotate-2">
                <span className="font-display text-xs sm:text-xl font-bold tracking-[0.16em] text-[#FAFBF7]">
                  MONOPOLY
                </span>
              </div>
              <div className="mt-1 sm:mt-1.5 flex items-center justify-center gap-2 text-[10px] sm:text-[11px] text-[#13261E]/70 font-num">
                <span>
                  {t.turnLabel} {state.turnNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {state.housesRemaining} {t.housesLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {state.hotelsRemaining} {t.hotelsLabel}
                </span>
              </div>
            </div>

            <div className="hidden sm:flex flex-col items-center justify-center w-20 h-12 rounded border border-dashed border-[#C9963B]/65 bg-[#FFF7E6]/75 rotate-6 text-[9px] font-bold text-[#9A6E1C]">
              <span>{t.chanceLabel}</span>
              <span>?</span>
            </div>
          </div>

          {/* Center Focal Turn & Dice Stage */}
          <div className="w-full flex flex-col items-center justify-center gap-2 sm:gap-3 my-auto py-1">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#13261E]">
              <TokenIcon
                token={currentPlayer.token}
                color={currentPlayer.color}
                size="md"
              />
              <div className="text-left">
                <div className="leading-tight">
                  {currentPlayer.name}
                  {currentPlayer.isBot ? ` · ${t.cpu}` : ''}
                </div>
                <div className="text-[11px] sm:text-xs font-num text-[#13261E]/75">
                  ${currentPlayer.cash.toLocaleString()} · {currentSpace.name}
                </div>
              </div>
            </div>

            <DicePair
              dice={state.lastDice}
              rollKey={rollKey}
              isRolling={isDiceRolling}
              lang={lang}
            />

            {renderCenterActionArea()}
          </div>

          {/* Quiet board footer hint */}
          <div className="text-[11px] text-[#13261E]/60 text-center hidden sm:block">
            {t.tapSpaceHint}
          </div>
        </div>

        {/* GPU-composited animated floating pieces overlay */}
        {renderAnimatedPiecesOverlay()}
      </div>
    </div>
  );
};
