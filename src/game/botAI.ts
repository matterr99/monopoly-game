import {BOARD_SPACES, COLOR_GROUP_META, PURCHASABLE_SPACE_IDS} from './boardData';
import {
  applyActiveCardAction,
  buildOnSpaceAction,
  buyPendingPropertyAction,
  canBuildOnSpace,
  canMortgageSpace,
  canSellBuildingOnSpace,
  canUnmortgageSpace,
  countOwnedInGroup,
  declareBankruptcyAction,
  endTurnAction,
  getCurrentPlayer,
  getPlayerById,
  getPlayerOwnedSpaceIds,
  getUnmortgageCost,
  mortgageSpaceAction,
  ownsFullColorGroup,
  passAuctionBidAction,
  payJailFineAction,
  placeAuctionBidAction,
  rollDiceAction,
  sellBuildingOnSpaceAction,
  settleDebtAction,
  startAuctionAction,
  unmortgageSpaceAction,
  useJailCardAction,
} from './engine';
import type {EngineResult, GameState, TradeOffer} from './types';

function estimatePropertyValueForPlayer(
  state: GameState,
  playerId: string,
  spaceId: number,
  isReceiving: boolean
): number {
  const space = BOARD_SPACES[spaceId];
  const prop = state.properties[spaceId];
  if (!space || !space.price) return 0;

  let value = space.price;
  if (prop?.mortgaged) {
    value = Math.round(value * 0.55);
  }

  if (space.group && space.kind === 'property') {
    const groupIds = COLOR_GROUP_META[space.group].spaceIds;
    const ownedCount = countOwnedInGroup(state, playerId, space.group);
    if (isReceiving && ownedCount === groupIds.length - 1) {
      // Completing a monopoly is highly valuable
      value = Math.round(value * 1.55);
    } else if (!isReceiving && ownedCount === groupIds.length) {
      // Breaking own monopoly is very expensive
      value = Math.round(value * 2.1);
    } else if (ownedCount > 0) {
      value = Math.round(value * 1.15);
    }
  } else if (space.kind === 'railroad') {
    const rrCount = countOwnedInGroup(state, playerId, 'railroad');
    if (rrCount >= 2) value = Math.round(value * 1.35);
  }

  return value;
}

export function evaluateBotTrade(
  state: GameState,
  offer: TradeOffer
): {accepted: boolean; reason: string} {
  const botId = offer.toPlayerId;
  const senderId = offer.fromPlayerId;

  let botReceives = offer.offerCash + offer.offerJailCards * 50;
  for (const spaceId of offer.offerProperties) {
    botReceives += estimatePropertyValueForPlayer(state, botId, spaceId, true);
  }

  let botGives = offer.requestCash + offer.requestJailCards * 50;
  for (const spaceId of offer.requestProperties) {
    botGives += estimatePropertyValueForPlayer(state, botId, spaceId, false);
    // Penalize giving the sender a monopoly!
    const space = BOARD_SPACES[spaceId];
    if (space.group && space.kind === 'property') {
      const groupIds = COLOR_GROUP_META[space.group].spaceIds;
      const senderCount = countOwnedInGroup(state, senderId, space.group);
      if (senderCount === groupIds.length - 1) {
        botGives += Math.round((space.price ?? 100) * 0.45);
      }
    }
  }

  if (botReceives >= Math.round(botGives * 0.95) && botReceives > 0) {
    return {accepted: true, reason: 'Fair deal'};
  }
  return {
    accepted: false,
    reason: `Offer valued around $${botReceives} vs $${botGives} requested.`,
  };
}

export function isBotActionPending(state: GameState): boolean {
  if (state.phase === 'GAME_OVER' || state.phase === 'TRADE_REVIEW') {
    return false;
  }
  if (state.phase === 'AUCTION' && state.auction) {
    const bidderId = state.auction.activeBidderIds[state.auction.currentBidderIndex];
    return Boolean(getPlayerById(state, bidderId)?.isBot);
  }
  if (state.phase === 'DEBT_RESOLUTION' && state.debt) {
    return Boolean(getPlayerById(state, state.debt.debtorId)?.isBot);
  }
  return getCurrentPlayer(state).isBot;
}

export function executeNextBotStep(state: GameState): EngineResult | null {
  if (!isBotActionPending(state)) return null;

  // 1. Auction bidding
  if (state.phase === 'AUCTION' && state.auction) {
    const auction = state.auction;
    const bidderId = auction.activeBidderIds[auction.currentBidderIndex];
    const bot = getPlayerById(state, bidderId)!;
    const space = BOARD_SPACES[auction.spaceId];
    const listPrice = space.price ?? 100;
    const desired = estimatePropertyValueForPlayer(state, bot.id, space.id, true);
    const maxWilling = Math.min(bot.cash - 60, Math.round(Math.min(desired, listPrice * 1.15)));
    const nextBid = auction.highestBid === 0 ? 10 : auction.highestBid + 10;

    if (nextBid <= maxWilling && bot.cash >= nextBid) {
      return placeAuctionBidAction(state, nextBid);
    }
    return passAuctionBidAction(state);
  }

  // 2. Debt resolution
  if (state.phase === 'DEBT_RESOLUTION' && state.debt) {
    const debtor = getPlayerById(state, state.debt.debtorId)!;
    if (debtor.cash >= state.debt.amount) {
      return settleDebtAction(state);
    }

    // Try selling a house/hotel first (highest level first)
    const owned = getPlayerOwnedSpaceIds(state, debtor.id);
    const sellable = owned
      .filter((id) => canSellBuildingOnSpace(state, debtor.id, id).ok)
      .sort((a, b) => state.properties[b].houses - state.properties[a].houses);
    if (sellable.length > 0) {
      return sellBuildingOnSpaceAction(state, debtor.id, sellable[0]);
    }

    // Try mortgaging non-monopoly properties first, then lowest price
    const mortgageable = owned
      .filter((id) => canMortgageSpace(state, debtor.id, id).ok)
      .sort((a, b) => {
        const spA = BOARD_SPACES[a];
        const spB = BOARD_SPACES[b];
        const monoA = spA.group && ownsFullColorGroup(state, debtor.id, spA.group) ? 1 : 0;
        const monoB = spB.group && ownsFullColorGroup(state, debtor.id, spB.group) ? 1 : 0;
        if (monoA !== monoB) return monoA - monoB;
        return (spA.price ?? 0) - (spB.price ?? 0);
      });
    if (mortgageable.length > 0) {
      return mortgageSpaceAction(state, debtor.id, mortgageable[0]);
    }

    // Cannot cover debt -> declare bankruptcy
    return declareBankruptcyAction(state);
  }

  const bot = getCurrentPlayer(state);

  // 3. Card reveal
  if (state.phase === 'CARD_REVEAL') {
    return applyActiveCardAction(state);
  }

  // 4. Buy decision
  if (state.phase === 'BUY_DECISION' && state.pendingPurchaseSpaceId !== null) {
    const space = BOARD_SPACES[state.pendingPurchaseSpaceId];
    const price = space.price ?? 0;
    const completesSet =
      space.group &&
      space.kind === 'property' &&
      countOwnedInGroup(state, bot.id, space.group) ===
        COLOR_GROUP_META[space.group].spaceIds.length - 1;
    const reserve = completesSet ? 20 : 120;
    if (bot.cash >= price + reserve) {
      return buyPendingPropertyAction(state);
    }
    return startAuctionAction(state);
  }

  // 5. Pre-roll
  if (state.phase === 'PRE_ROLL') {
    if (bot.inJail) {
      if (bot.getOutOfJailCards.length > 0) {
        return useJailCardAction(state);
      }
      // Pay $50 early game when unowned properties still exist
      const unownedCount = PURCHASABLE_SPACE_IDS.filter(
        (id) => state.properties[id].ownerId === null
      ).length;
      if (unownedCount > 8 && bot.cash >= 250) {
        return payJailFineAction(state);
      }
    }
    return rollDiceAction(state);
  }

  // 6. Post-roll: unmortgage or build if rich, then end turn
  if (state.phase === 'POST_ROLL') {
    const owned = getPlayerOwnedSpaceIds(state, bot.id);

    // Unmortgage if comfortable cash buffer
    const unmortgageTarget = owned.find(
      (id) => canUnmortgageSpace(state, bot.id, id).ok && bot.cash - getUnmortgageCost(id) >= 280
    );
    if (unmortgageTarget !== undefined) {
      return unmortgageSpaceAction(state, unmortgageTarget);
    }

    // Build houses/hotels on monopolies while keeping safety buffer
    const buildable = owned
      .filter((id) => {
        const space = BOARD_SPACES[id];
        return (
          canBuildOnSpace(state, bot.id, id).ok &&
          bot.cash - (space.houseCost ?? 0) >= 220
        );
      })
      .sort((a, b) => (BOARD_SPACES[b].houseCost ?? 0) - (BOARD_SPACES[a].houseCost ?? 0));
    if (buildable.length > 0) {
      return buildOnSpaceAction(state, buildable[0]);
    }

    return endTurnAction(state);
  }

  return null;
}
