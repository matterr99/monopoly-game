import React, {useEffect} from 'react';
import {Building2, Home, X} from 'lucide-react';
import {COLOR_GROUP_META} from '../game/boardData';
import {
  canBuildOnSpace,
  canMortgageSpace,
  canSellBuildingOnSpace,
  canUnmortgageSpace,
  getCurrentPlayer,
  getPlayerById,
  getUnmortgageCost,
  ownsFullColorGroup,
} from '../game/engine';
import {
  getLocalizedGroupLabel,
  getLocalizedSpace,
  getUIStrings,
  translateEngineReason,
  type Language,
} from '../game/i18n';
import type {GameState} from '../game/types';
import {TokenIcon} from './TokenIcon';

interface TitleDeedModalProps {
  state: GameState;
  spaceId: number | null;
  lang: Language;
  isAnimating: boolean;
  onClose: () => void;
  onBuild: (spaceId: number) => void;
  onSellBuilding: (playerId: string, spaceId: number) => void;
  onMortgage: (playerId: string, spaceId: number) => void;
  onUnmortgage: (spaceId: number) => void;
}

export const TitleDeedModal: React.FC<TitleDeedModalProps> = ({
  state,
  spaceId,
  lang,
  isAnimating,
  onClose,
  onBuild,
  onSellBuilding,
  onMortgage,
  onUnmortgage,
}) => {
  useEffect(() => {
    if (spaceId === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spaceId, onClose]);

  if (spaceId === null) return null;
  const space = getLocalizedSpace(spaceId, lang);
  if (!space) return null;
  const t = getUIStrings(lang);

  const prop = state.properties[spaceId];
  const owner = prop?.ownerId ? getPlayerById(state, prop.ownerId) : null;
  const groupMeta = space.group ? COLOR_GROUP_META[space.group] : null;
  const groupLabel = space.group ? getLocalizedGroupLabel(space.group, lang) : null;
  const actingPlayerId =
    state.phase === 'DEBT_RESOLUTION' && state.debt
      ? state.debt.debtorId
      : getCurrentPlayer(state).id;
  const actingPlayer = getPlayerById(state, actingPlayerId);
  const canControl = Boolean(
    !isAnimating && owner && actingPlayer && !actingPlayer.isBot && owner.id === actingPlayer.id
  );

  const buildCheck = canBuildOnSpace(state, actingPlayerId, spaceId);
  const sellCheck = canSellBuildingOnSpace(state, actingPlayerId, spaceId);
  const mortgageCheck = canMortgageSpace(state, actingPlayerId, spaceId);
  const unmortgageCheck = canUnmortgageSpace(state, actingPlayerId, spaceId);
  const unmortgageCost = getUnmortgageCost(spaceId);
  const hasFullSet = Boolean(
    owner && space.group && ownsFullColorGroup(state, owner.id, space.group)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={space.name}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-lg bg-[#FAFBF7] border-t-2 sm:border-2 border-[#13261E] shadow-2xl overflow-hidden text-[#13261E]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header banner */}
        <div
          className="px-5 py-3.5 flex items-center justify-between gap-3 border-b border-[#13261E]/20 shrink-0"
          style={
            groupMeta
              ? {backgroundColor: groupMeta.hex, color: groupMeta.textHex}
              : {backgroundColor: '#11382B', color: '#FAFBF7'}
          }
        >
          <div>
            <div className="text-xs font-medium opacity-85">
              {groupLabel ? `${groupLabel} · ${t.titleDeedSuffix}` : t.boardSpace}
            </div>
            <h3 className="font-display text-xl font-bold leading-tight mt-0.5">{space.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg hover:bg-black/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto touch-scroll space-y-4">
          {/* Ownership status */}
          {prop ? (
            <div className="flex items-center justify-between text-sm pb-3 border-b border-[#13261E]/12">
              <span className="text-[#13261E]/70">{t.owner}</span>
              {owner ? (
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <TokenIcon token={owner.token} color={owner.color} size="xs" />
                  <span>{owner.name}</span>
                  {prop.mortgaged && <span className="text-xs text-[#B91C1C]">· {t.mortgaged}</span>}
                </span>
              ) : (
                <span className="font-medium text-[#13261E]/70">{t.unownedBank}</span>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#13261E]/80 leading-relaxed">
              {space.kind === 'go' && t.spaceDescGo}
              {space.kind === 'jail' && t.spaceDescJail}
              {space.kind === 'free_parking' &&
                (state.settings.freeParkingJackpot
                  ? t.spaceDescFreeParkingPot(state.freeParkingPot)
                  : t.spaceDescFreeParkingClassic)}
              {space.kind === 'go_to_jail' && t.spaceDescGoToJail}
              {space.kind === 'tax' && t.spaceDescTax(space.taxAmount ?? 100)}
              {space.kind === 'chance' && t.spaceDescChance}
              {space.kind === 'community_chest' && t.spaceDescChest}
            </p>
          )}

          {/* Rent schedule */}
          {space.kind === 'property' && space.rents && (
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#13261E]/75">{t.rentSiteOnly}</span>
                <span className="font-num font-semibold">${space.rents[0]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#13261E]/75">{t.rentFullSet}</span>
                <span className="font-num font-semibold">
                  ${space.rents[0] * 2}
                  {hasFullSet && prop.houses === 0 ? ` ${t.activeParen}` : ''}
                </span>
              </div>
              {[1, 2, 3, 4].map((level) => (
                <div
                  key={level}
                  className={`flex justify-between ${
                    prop?.houses === level ? 'font-bold text-[#1E7A46]' : ''
                  }`}
                >
                  <span className="text-[#13261E]/80">{t.withNHouses(level)}</span>
                  <span className="font-num">${space.rents![level]}</span>
                </div>
              ))}
              <div
                className={`flex justify-between pt-1 border-t border-[#13261E]/10 ${
                  prop?.houses === 5 ? 'font-bold text-[#B91C1C]' : ''
                }`}
              >
                <span>{t.withHotel}</span>
                <span className="font-num font-semibold">${space.rents[5]}</span>
              </div>
            </div>
          )}

          {space.kind === 'railroad' && (
            <div className="space-y-1.5 text-sm">
              {[
                [1, 25],
                [2, 50],
                [3, 100],
                [4, 200],
              ].map(([count, rent]) => (
                <div key={count} className="flex justify-between">
                  <span className="text-[#13261E]/75">{t.rrOwned(count)}</span>
                  <span className="font-num font-semibold">${rent}</span>
                </div>
              ))}
            </div>
          )}

          {space.kind === 'utility' && (
            <div className="space-y-1.5 text-sm text-[#13261E]/80">
              <p>{t.utilRule1}</p>
              <p>{t.utilRule2}</p>
            </div>
          )}

          {/* Price / House / Mortgage footer metadata */}
          {space.price && (
            <div className="pt-3 border-t border-[#13261E]/12 grid grid-cols-2 gap-y-1.5 text-xs text-[#13261E]/75">
              <span>{t.purchasePrice}</span>
              <span className="text-right font-num font-semibold text-[#13261E]">
                ${space.price}
              </span>
              {space.houseCost && (
                <>
                  <span>{t.houseHotelCost}</span>
                  <span className="text-right font-num font-semibold text-[#13261E]">
                    ${space.houseCost} {t.eachSuffix}
                  </span>
                </>
              )}
              <span>{t.mortgageValue}</span>
              <span className="text-right font-num font-semibold text-[#13261E]">
                ${space.mortgageValue}
              </span>
              <span>{t.unmortgageCost}</span>
              <span className="text-right font-num font-semibold text-[#13261E]">
                ${unmortgageCost}
              </span>
            </div>
          )}

          {/* Direct Property Management Actions (44px+ touch targets) */}
          {canControl && prop && (
            <div className="pt-3 border-t border-[#13261E]/15 space-y-2.5">
              {space.kind === 'property' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!buildCheck.ok}
                    title={translateEngineReason(buildCheck.reason, lang)}
                    onClick={() => onBuild(spaceId)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-md bg-[#11382B] text-[#FAFBF7] text-xs font-semibold hover:bg-[#194c3b] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
                  >
                    {prop.houses === 4 ? (
                      <Building2 className="w-4 h-4" />
                    ) : (
                      <Home className="w-4 h-4" />
                    )}
                    {prop.houses === 4
                      ? t.buildHotelBtn(space.houseCost ?? 0)
                      : t.buildHouseBtn(space.houseCost ?? 0)}
                  </button>
                  <button
                    type="button"
                    disabled={!sellCheck.ok}
                    title={translateEngineReason(sellCheck.reason, lang)}
                    onClick={() => onSellBuilding(actingPlayerId, spaceId)}
                    className="min-h-[44px] px-3 py-2 rounded-md border border-[#13261E]/25 bg-white text-[#13261E] text-xs font-semibold hover:bg-[#E8F0E3] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
                  >
                    {t.sellRefundBtn(Math.floor((space.houseCost ?? 0) / 2))}
                  </button>
                </div>
              )}

              {prop.mortgaged ? (
                <button
                  type="button"
                  disabled={!unmortgageCheck.ok}
                  title={translateEngineReason(unmortgageCheck.reason, lang)}
                  onClick={() => onUnmortgage(spaceId)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md bg-[#C9963B] text-[#13261E] text-xs font-semibold hover:bg-[#d8a74e] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  {t.unmortgageForBtn(unmortgageCost)}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!mortgageCheck.ok}
                  title={translateEngineReason(mortgageCheck.reason, lang)}
                  onClick={() => onMortgage(actingPlayerId, spaceId)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-[#B91C1C]/40 text-[#B91C1C] bg-white text-xs font-semibold hover:bg-[#FEF2F2] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  {t.mortgageForBtn(space.mortgageValue ?? 0)}
                </button>
              )}

              {!buildCheck.ok && space.kind === 'property' && prop.houses < 5 && (
                <p className="text-xs text-[#13261E]/65 text-center">
                  {translateEngineReason(buildCheck.reason, lang)}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
