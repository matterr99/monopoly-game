import React, {useEffect, useMemo, useState} from 'react';
import {ArrowLeftRight, X} from 'lucide-react';
import {COLOR_GROUP_META} from '../game/boardData';
import {
  canTradeSpace,
  getActivePlayers,
  getCurrentPlayer,
  getPlayerOwnedSpaceIds,
  validateTradeOffer,
} from '../game/engine';
import {
  getLocalizedSpace,
  getUIStrings,
  translateEngineReason,
  type Language,
} from '../game/i18n';
import type {GameState, TradeOffer} from '../game/types';
import {TokenIcon} from './TokenIcon';

interface TradeModalProps {
  state: GameState;
  isOpen: boolean;
  lang: Language;
  onClose: () => void;
  onSubmitTrade: (offer: TradeOffer) => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  state,
  isOpen,
  lang,
  onClose,
  onSubmitTrade,
}) => {
  const t = getUIStrings(lang);
  const currentPlayer = getCurrentPlayer(state);
  const partners = useMemo(
    () => getActivePlayers(state).filter((p) => p.id !== currentPlayer.id),
    [state, currentPlayer.id]
  );

  const [partnerId, setPartnerId] = useState<string>(partners[0]?.id ?? '');
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);
  const [offerJailCards, setOfferJailCards] = useState(0);
  const [requestJailCards, setRequestJailCards] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || partners.length === 0) return null;

  const activePartner = partners.find((p) => p.id === partnerId) ?? partners[0];
  const myOwned = getPlayerOwnedSpaceIds(state, currentPlayer.id);
  const partnerOwned = getPlayerOwnedSpaceIds(state, activePartner.id);

  const toggleProp = (list: number[], setList: (v: number[]) => void, spaceId: number) => {
    setList(list.includes(spaceId) ? list.filter((id) => id !== spaceId) : [...list, spaceId]);
  };

  const offer: TradeOffer = {
    fromPlayerId: currentPlayer.id,
    toPlayerId: activePartner.id,
    offerCash,
    requestCash,
    offerProperties: offerProps,
    requestProperties: requestProps,
    offerJailCards,
    requestJailCards,
    returnPhase: state.phase === 'PRE_ROLL' ? 'PRE_ROLL' : 'POST_ROLL',
  };

  const validation = validateTradeOffer(state, offer);

  const handlePartnerChange = (nextId: string) => {
    setPartnerId(nextId);
    setRequestCash(0);
    setRequestProps([]);
    setRequestJailCards(0);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.proposeTrade}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-lg bg-[#FAFBF7] border-t-2 sm:border-2 border-[#13261E] shadow-2xl overflow-hidden text-[#13261E]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#11382B] text-[#FAFBF7] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-[#C9963B]" />
            <h3 className="font-display text-lg font-bold">{t.proposeTrade}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Partner selector */}
        <div className="px-5 py-2.5 bg-[#E8F0E3]/60 border-b border-[#13261E]/12 flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-xs font-semibold text-[#13261E]/75">{t.tradeWith}</span>
          {partners.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePartnerChange(p.id)}
              className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-md text-xs font-medium active:scale-[0.98] transition-all cursor-pointer ${
                activePartner.id === p.id
                  ? 'bg-[#11382B] text-[#FAFBF7]'
                  : 'bg-white border border-[#13261E]/20 text-[#13261E] hover:bg-[#E8F0E3]'
              }`}
            >
              <TokenIcon token={p.token} color={p.color} size="xs" ring={false} />
              <span>{p.name}</span>
            </button>
          ))}
        </div>

        {/* Two-column trade builder */}
        <div className="p-5 overflow-y-auto touch-scroll grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Sender side */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#13261E]/12">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <TokenIcon token={currentPlayer.token} color={currentPlayer.color} size="xs" />
                <span>{t.playerGives(currentPlayer.name)}</span>
              </div>
              <span className="text-xs font-num text-[#13261E]/70">
                {t.cashLabel} ${currentPlayer.cash}
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#13261E]/75 mb-1">
                {t.cashOffered}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={currentPlayer.cash}
                  step={10}
                  placeholder="0"
                  value={offerCash === 0 ? '' : offerCash}
                  onChange={(e) =>
                    setOfferCash(
                      Math.max(0, Math.min(currentPlayer.cash, Math.trunc(Number(e.target.value) || 0)))
                    )
                  }
                  className="w-full min-h-[44px] rounded-md border border-[#13261E]/25 bg-white px-3 py-2 text-sm font-num"
                />
                <button
                  type="button"
                  onClick={() => setOfferCash(Math.min(currentPlayer.cash, offerCash + 50))}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-[#13261E]/20 bg-white text-xs font-num font-semibold hover:bg-[#E8F0E3] active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  +$50
                </button>
              </div>
            </div>

            {currentPlayer.getOutOfJailCards.length > 0 && (
              <div className="flex items-center justify-between text-xs pt-1">
                <span>{t.jailFreeCardsOwned(currentPlayer.getOutOfJailCards.length)}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={currentPlayer.getOutOfJailCards.length}
                  value={offerJailCards}
                  onChange={(e) =>
                    setOfferJailCards(
                      Math.max(
                        0,
                        Math.min(
                          currentPlayer.getOutOfJailCards.length,
                          Number(e.target.value) || 0
                        )
                      )
                    )
                  }
                  className="w-16 min-h-[44px] rounded border border-[#13261E]/25 bg-white px-2 py-1 font-num text-center"
                />
              </div>
            )}

            <div>
              <div className="text-xs font-medium text-[#13261E]/75 mb-1.5">{t.properties}</div>
              {myOwned.length === 0 ? (
                <p className="text-xs text-[#13261E]/55">{t.noPropertiesOwned}</p>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto touch-scroll pr-1">
                  {myOwned.map((id) => {
                    const space = getLocalizedSpace(id, lang);
                    const tradable = canTradeSpace(state, currentPlayer.id, id);
                    const prop = state.properties[id];
                    const checked = offerProps.includes(id);
                    const groupHex = space.group ? COLOR_GROUP_META[space.group].hex : '#334155';
                    return (
                      <label
                        key={id}
                        className={`flex items-center justify-between gap-2 min-h-[44px] px-3 py-2 rounded-md border text-xs ${
                          !tradable
                            ? 'opacity-45 bg-[#13261E]/5 border-transparent cursor-not-allowed'
                            : checked
                              ? 'bg-[#E8F0E3] border-[#11382B] cursor-pointer'
                              : 'bg-white border-[#13261E]/15 hover:bg-[#F5F8F3] cursor-pointer'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            disabled={!tradable}
                            checked={checked}
                            onChange={() => toggleProp(offerProps, setOfferProps, id)}
                            className="w-4 h-4 accent-[#11382B] shrink-0"
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                            style={{backgroundColor: groupHex}}
                          />
                          <span className="truncate">{space.name}</span>
                        </span>
                        <span className="font-num text-[11px] text-[#13261E]/70 shrink-0">
                          {prop.mortgaged ? t.mortgaged : `$${space.price}`}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Partner side */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#13261E]/12">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <TokenIcon token={activePartner.token} color={activePartner.color} size="xs" />
                <span>{t.playerGives(activePartner.name)}</span>
              </div>
              <span className="text-xs font-num text-[#13261E]/70">
                {t.cashLabel} ${activePartner.cash}
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#13261E]/75 mb-1">
                {t.cashRequested}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={activePartner.cash}
                  step={10}
                  placeholder="0"
                  value={requestCash === 0 ? '' : requestCash}
                  onChange={(e) =>
                    setRequestCash(
                      Math.max(0, Math.min(activePartner.cash, Math.trunc(Number(e.target.value) || 0)))
                    )
                  }
                  className="w-full min-h-[44px] rounded-md border border-[#13261E]/25 bg-white px-3 py-2 text-sm font-num"
                />
                <button
                  type="button"
                  onClick={() => setRequestCash(Math.min(activePartner.cash, requestCash + 50))}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-[#13261E]/20 bg-white text-xs font-num font-semibold hover:bg-[#E8F0E3] active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  +$50
                </button>
              </div>
            </div>

            {activePartner.getOutOfJailCards.length > 0 && (
              <div className="flex items-center justify-between text-xs pt-1">
                <span>{t.jailFreeCardsOwned(activePartner.getOutOfJailCards.length)}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={activePartner.getOutOfJailCards.length}
                  value={requestJailCards}
                  onChange={(e) =>
                    setRequestJailCards(
                      Math.max(
                        0,
                        Math.min(
                          activePartner.getOutOfJailCards.length,
                          Number(e.target.value) || 0
                        )
                      )
                    )
                  }
                  className="w-16 min-h-[44px] rounded border border-[#13261E]/25 bg-white px-2 py-1 font-num text-center"
                />
              </div>
            )}

            <div>
              <div className="text-xs font-medium text-[#13261E]/75 mb-1.5">{t.properties}</div>
              {partnerOwned.length === 0 ? (
                <p className="text-xs text-[#13261E]/55">{t.noPropertiesOwned}</p>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto touch-scroll pr-1">
                  {partnerOwned.map((id) => {
                    const space = getLocalizedSpace(id, lang);
                    const tradable = canTradeSpace(state, activePartner.id, id);
                    const prop = state.properties[id];
                    const checked = requestProps.includes(id);
                    const groupHex = space.group ? COLOR_GROUP_META[space.group].hex : '#334155';
                    return (
                      <label
                        key={id}
                        className={`flex items-center justify-between gap-2 min-h-[44px] px-3 py-2 rounded-md border text-xs ${
                          !tradable
                            ? 'opacity-45 bg-[#13261E]/5 border-transparent cursor-not-allowed'
                            : checked
                              ? 'bg-[#E8F0E3] border-[#11382B] cursor-pointer'
                              : 'bg-white border-[#13261E]/15 hover:bg-[#F5F8F3] cursor-pointer'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            disabled={!tradable}
                            checked={checked}
                            onChange={() => toggleProp(requestProps, setRequestProps, id)}
                            className="w-4 h-4 accent-[#11382B] shrink-0"
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                            style={{backgroundColor: groupHex}}
                          />
                          <span className="truncate">{space.name}</span>
                        </span>
                        <span className="font-num text-[11px] text-[#13261E]/70 shrink-0">
                          {prop.mortgaged ? t.mortgaged : `$${space.price}`}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#E8F0E3]/50 border-t border-[#13261E]/12 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-[#13261E]/75">
            {!validation.ok
              ? translateEngineReason(validation.reason, lang)
              : activePartner.isBot
                ? t.botEvalImmediate(activePartner.name)
                : t.humanEvalPrompt(activePartner.name)}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-md border border-[#13261E]/25 bg-white text-xs font-semibold hover:bg-[#E8F0E3] active:scale-[0.98] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              disabled={!validation.ok}
              onClick={() => {
                onSubmitTrade(offer);
                onClose();
              }}
              className="min-h-[44px] px-5 py-2 rounded-md bg-[#11382B] text-[#FAFBF7] text-xs font-semibold hover:bg-[#194c3b] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              {t.sendProposal}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
