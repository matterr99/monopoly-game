import {
  ALL_CARDS_BY_ID,
  BOARD_SPACES,
  CHANCE_CARDS,
  COLOR_GROUP_META,
  COMMUNITY_CHEST_CARDS,
  PURCHASABLE_SPACE_IDS,
} from './boardData';
import {cloneGameState} from './timeline';
import type {
  CardDeckType,
  ColorGroup,
  EngineResult,
  GameSettings,
  GameState,
  LogEntry,
  PlayerSetupConfig,
  PlayerState,
  PropertyState,
  SoundCue,
  TradeOffer,
} from './types';

function shuffleIds(ids: string[]): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function rollRandomDice(): [number, number] {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  return [d1, d2];
}

function addLog(
  state: GameState,
  text: string,
  kind: LogEntry['kind'] = 'system'
): void {
  state.logs.push({
    id: state.nextLogId++,
    turn: state.turnNumber,
    text,
    kind,
  });
  if (state.logs.length > 250) {
    state.logs = state.logs.slice(state.logs.length - 250);
  }
}

export function getActivePlayers(state: GameState): PlayerState[] {
  return state.players.filter((p) => !p.bankrupt);
}

export function getPlayerById(state: GameState, playerId: string): PlayerState | undefined {
  return state.players.find((p) => p.id === playerId);
}

export function getCurrentPlayer(state: GameState): PlayerState {
  return state.players[state.currentPlayerIndex];
}

export function ownsFullColorGroup(
  state: GameState,
  playerId: string,
  group: ColorGroup
): boolean {
  const ids = COLOR_GROUP_META[group].spaceIds;
  return ids.every((id) => state.properties[id]?.ownerId === playerId);
}

export function countOwnedInGroup(
  state: GameState,
  playerId: string,
  group: ColorGroup
): number {
  return COLOR_GROUP_META[group].spaceIds.filter(
    (id) => state.properties[id]?.ownerId === playerId
  ).length;
}

export function getUnmortgageCost(spaceId: number): number {
  const space = BOARD_SPACES[spaceId];
  const mv = space?.mortgageValue ?? 0;
  return Math.ceil(mv * 1.1);
}

export function getPlayerOwnedSpaceIds(state: GameState, playerId: string): number[] {
  return PURCHASABLE_SPACE_IDS.filter((id) => state.properties[id]?.ownerId === playerId);
}

export function getPlayerNetWorth(state: GameState, playerId: string): number {
  const player = getPlayerById(state, playerId);
  if (!player || player.bankrupt) return 0;
  let total = player.cash;
  for (const spaceId of PURCHASABLE_SPACE_IDS) {
    const prop = state.properties[spaceId];
    if (prop?.ownerId !== playerId) continue;
    const space = BOARD_SPACES[spaceId];
    total += prop.mortgaged ? (space.mortgageValue ?? 0) : (space.price ?? 0);
    if (prop.houses > 0 && space.houseCost) {
      total += prop.houses * space.houseCost;
    }
  }
  return total;
}

export function getPlayerLiquidationValue(state: GameState, playerId: string): number {
  const player = getPlayerById(state, playerId);
  if (!player || player.bankrupt) return 0;
  let total = player.cash;
  for (const spaceId of PURCHASABLE_SPACE_IDS) {
    const prop = state.properties[spaceId];
    if (prop?.ownerId !== playerId) continue;
    const space = BOARD_SPACES[spaceId];
    if (prop.houses > 0 && space.houseCost) {
      total += Math.floor((prop.houses * space.houseCost) / 2);
    }
    if (!prop.mortgaged && space.mortgageValue) {
      total += space.mortgageValue;
    }
  }
  return total;
}

export function calculateRent(
  state: GameState,
  spaceId: number,
  diceTotal: number,
  specialMode: GameState['specialRentMode'] = 'normal'
): number {
  const space = BOARD_SPACES[spaceId];
  const prop = state.properties[spaceId];
  if (!space || !prop || !prop.ownerId || prop.mortgaged) return 0;

  const owner = getPlayerById(state, prop.ownerId);
  if (!owner || owner.bankrupt) return 0;

  if (space.kind === 'property' && space.rents && space.group) {
    if (prop.houses > 0) {
      return space.rents[prop.houses];
    }
    const base = space.rents[0];
    return ownsFullColorGroup(state, prop.ownerId, space.group) ? base * 2 : base;
  }

  if (space.kind === 'railroad') {
    const ownedCount = countOwnedInGroup(state, prop.ownerId, 'railroad');
    const baseRent = 25 * Math.pow(2, Math.max(0, ownedCount - 1));
    return specialMode === 'double_rr' ? baseRent * 2 : baseRent;
  }

  if (space.kind === 'utility') {
    if (specialMode === 'ten_x_utility') {
      return diceTotal * 10;
    }
    const ownedCount = countOwnedInGroup(state, prop.ownerId, 'utility');
    const multiplier = ownedCount >= 2 ? 10 : 4;
    return diceTotal * multiplier;
  }

  return 0;
}

export function canBuildOnSpace(
  state: GameState,
  playerId: string,
  spaceId: number
): {ok: boolean; reason?: string} {
  if (state.phase !== 'PRE_ROLL' && state.phase !== 'POST_ROLL') {
    return {ok: false, reason: 'Can only build during your turn'};
  }
  if (getCurrentPlayer(state).id !== playerId) {
    return {ok: false, reason: 'Only the active player can build'};
  }
  const space = BOARD_SPACES[spaceId];
  const prop = state.properties[spaceId];
  const player = getPlayerById(state, playerId);
  if (!space || !prop || !player || space.kind !== 'property' || !space.group || !space.houseCost) {
    return {ok: false, reason: 'Only streets can hold houses or hotels'};
  }
  if (prop.ownerId !== playerId) {
    return {ok: false, reason: 'You do not own this property'};
  }
  if (!ownsFullColorGroup(state, playerId, space.group)) {
    return {ok: false, reason: 'Must own full color set to build'};
  }
  const groupIds = COLOR_GROUP_META[space.group].spaceIds;
  if (groupIds.some((id) => state.properties[id].mortgaged)) {
    return {ok: false, reason: 'Unmortgage all properties in this set first'};
  }
  if (prop.houses >= 5) {
    return {ok: false, reason: 'Already has a hotel'};
  }
  const minHouses = Math.min(...groupIds.map((id) => state.properties[id].houses));
  if (prop.houses > minHouses) {
    return {ok: false, reason: 'Must build evenly across the color set'};
  }
  if (prop.houses === 4 && state.hotelsRemaining <= 0) {
    return {ok: false, reason: 'No hotels left in the Bank'};
  }
  if (prop.houses < 4 && state.housesRemaining <= 0) {
    return {ok: false, reason: 'No houses left in the Bank'};
  }
  if (player.cash < space.houseCost) {
    return {ok: false, reason: `Need $${space.houseCost} to build`};
  }
  return {ok: true};
}

export function canSellBuildingOnSpace(
  state: GameState,
  playerId: string,
  spaceId: number
): {ok: boolean; reason?: string} {
  const isDebtSelf = state.phase === 'DEBT_RESOLUTION' && state.debt?.debtorId === playerId;
  const isOwnTurn =
    (state.phase === 'PRE_ROLL' || state.phase === 'POST_ROLL') &&
    getCurrentPlayer(state).id === playerId;
  if (!isDebtSelf && !isOwnTurn) {
    return {ok: false, reason: 'Cannot sell right now'};
  }
  const space = BOARD_SPACES[spaceId];
  const prop = state.properties[spaceId];
  if (!space || !prop || space.kind !== 'property' || !space.group || !space.houseCost) {
    return {ok: false, reason: 'No buildings on this space'};
  }
  if (prop.ownerId !== playerId) {
    return {ok: false, reason: 'You do not own this property'};
  }
  if (prop.houses <= 0) {
    return {ok: false, reason: 'No buildings to sell'};
  }
  const groupIds = COLOR_GROUP_META[space.group].spaceIds;
  const maxHouses = Math.max(...groupIds.map((id) => state.properties[id].houses));
  if (prop.houses < maxHouses) {
    return {ok: false, reason: 'Must sell buildings evenly across the color set'};
  }
  return {ok: true};
}

export function canMortgageSpace(
  state: GameState,
  playerId: string,
  spaceId: number
): {ok: boolean; reason?: string} {
  const isDebtSelf = state.phase === 'DEBT_RESOLUTION' && state.debt?.debtorId === playerId;
  const isOwnTurn =
    (state.phase === 'PRE_ROLL' || state.phase === 'POST_ROLL') &&
    getCurrentPlayer(state).id === playerId;
  if (!isDebtSelf && !isOwnTurn) {
    return {ok: false, reason: 'Cannot mortgage right now'};
  }
  const space = BOARD_SPACES[spaceId];
  const prop = state.properties[spaceId];
  if (!space || !prop || !space.mortgageValue) {
    return {ok: false, reason: 'Cannot be mortgaged'};
  }
  if (prop.ownerId !== playerId) {
    return {ok: false, reason: 'You do not own this property'};
  }
  if (prop.mortgaged) {
    return {ok: false, reason: 'Already mortgaged'};
  }
  if (space.kind === 'property' && space.group) {
    const groupIds = COLOR_GROUP_META[space.group].spaceIds;
    if (groupIds.some((id) => state.properties[id].houses > 0)) {
      return {ok: false, reason: 'Sell all buildings in this color set first'};
    }
  }
  return {ok: true};
}

export function canUnmortgageSpace(
  state: GameState,
  playerId: string,
  spaceId: number
): {ok: boolean; reason?: string} {
  if (state.phase !== 'PRE_ROLL' && state.phase !== 'POST_ROLL') {
    return {ok: false, reason: 'Can only unmortgage during your turn'};
  }
  if (getCurrentPlayer(state).id !== playerId) {
    return {ok: false, reason: 'Only the active player can unmortgage'};
  }
  const space = BOARD_SPACES[spaceId];
  const prop = state.properties[spaceId];
  const player = getPlayerById(state, playerId);
  if (!space || !prop || !player || !prop.mortgaged || prop.ownerId !== playerId) {
    return {ok: false, reason: 'Property is not mortgaged'};
  }
  const cost = getUnmortgageCost(spaceId);
  if (player.cash < cost) {
    return {ok: false, reason: `Need $${cost} to unmortgage`};
  }
  return {ok: true};
}

export function canTradeSpace(state: GameState, playerId: string, spaceId: number): boolean {
  const space = BOARD_SPACES[spaceId];
  const prop = state.properties[spaceId];
  if (!space || !prop || prop.ownerId !== playerId) return false;
  if (space.kind === 'property' && space.group) {
    const groupIds = COLOR_GROUP_META[space.group].spaceIds;
    if (groupIds.some((id) => state.properties[id].houses > 0)) {
      return false;
    }
  }
  return true;
}

export function createInitialGameState(
  playersConfig: PlayerSetupConfig[],
  settings: GameSettings
): GameState {
  const players: PlayerState[] = playersConfig.map((cfg) => ({
    id: cfg.id,
    name: cfg.name.trim() || 'Player',
    isBot: cfg.isBot,
    token: cfg.token,
    color: cfg.color,
    cash: settings.startingCash,
    position: 0,
    inJail: false,
    jailTurns: 0,
    getOutOfJailCards: [],
    bankrupt: false,
  }));

  const properties: Record<number, PropertyState> = {};
  for (const spaceId of PURCHASABLE_SPACE_IDS) {
    properties[spaceId] = {ownerId: null, houses: 0, mortgaged: false};
  }

  return {
    phase: 'PRE_ROLL',
    settings: {...settings},
    players,
    currentPlayerIndex: 0,
    turnNumber: 1,
    properties,
    housesRemaining: 32,
    hotelsRemaining: 12,
    freeParkingPot: 0,
    lastDice: null,
    consecutiveDoubles: 0,
    extraRollPending: false,
    specialRentMode: 'normal',
    chanceDeck: shuffleIds(CHANCE_CARDS.map((c) => c.id)),
    communityDeck: shuffleIds(COMMUNITY_CHEST_CARDS.map((c) => c.id)),
    activeCard: null,
    pendingPurchaseSpaceId: null,
    auction: null,
    debt: null,
    pendingTrade: null,
    winnerId: null,
    lastBanner: `${players[0].name}'s turn — Roll the dice to begin.`,
    logs: [
      {
        id: 1,
        turn: 1,
        text: `Match started with ${players.length} players ($${settings.startingCash.toLocaleString()} starting cash).`,
        kind: 'system',
      },
    ],
    nextLogId: 2,
  };
}

function getNextPhaseAfterResolution(state: GameState): 'PRE_ROLL' | 'POST_ROLL' {
  const current = getCurrentPlayer(state);
  if (state.extraRollPending && !current.inJail && !current.bankrupt) {
    return 'PRE_ROLL';
  }
  return 'POST_ROLL';
}

function sendPlayerToJail(state: GameState, player: PlayerState, reason: string): void {
  player.position = 10;
  player.inJail = true;
  player.jailTurns = 0;
  state.consecutiveDoubles = 0;
  state.extraRollPending = false;
  state.specialRentMode = 'normal';
  state.phase = 'POST_ROLL';
  state.lastBanner = `${player.name} was sent to Jail (${reason}).`;
  addLog(state, `${player.name} sent to Jail: ${reason}.`, 'jail');
}

function chargeOrDebt(
  state: GameState,
  debtor: PlayerState,
  creditorId: string,
  amount: number,
  reason: string,
  resumePhase: 'PRE_ROLL' | 'POST_ROLL',
  postDebtMoveSteps?: number,
  remainingPayers?: Array<{debtorId: string; amount: number}>
): SoundCue {
  if (amount <= 0) {
    state.phase = resumePhase;
    return 'card';
  }

  if (debtor.cash >= amount) {
    debtor.cash -= amount;
    if (creditorId === 'bank') {
      if (state.settings.freeParkingJackpot) {
        state.freeParkingPot += amount;
      }
      addLog(state, `${debtor.name} paid $${amount} to the Bank (${reason}).`, 'money');
    } else if (creditorId === 'all_players') {
      const others = getActivePlayers(state).filter((p) => p.id !== debtor.id);
      const each = others.length > 0 ? Math.floor(amount / others.length) : 0;
      for (const other of others) {
        other.cash += each;
      }
      addLog(state, `${debtor.name} paid $${each} to each player (${reason}).`, 'money');
    } else {
      const creditor = getPlayerById(state, creditorId);
      if (creditor && !creditor.bankrupt) {
        creditor.cash += amount;
        addLog(state, `${debtor.name} paid $${amount} to ${creditor.name} (${reason}).`, 'money');
      }
    }
    state.phase = resumePhase;
    return 'rent';
  }

  // Insufficient cash -> enter DEBT_RESOLUTION so debtor can sell/mortgage or declare bankruptcy
  state.debt = {
    debtorId: debtor.id,
    creditorId,
    amount,
    reason,
    resumePhase,
    postDebtMoveSteps,
    remainingPayers,
  };
  state.phase = 'DEBT_RESOLUTION';
  const creditorName =
    creditorId === 'bank'
      ? 'the Bank'
      : creditorId === 'all_players'
        ? 'other players'
        : getPlayerById(state, creditorId)?.name ?? 'owner';
  state.lastBanner = `${debtor.name} owes $${amount} to ${creditorName} (${reason}). Raise funds or declare bankruptcy.`;
  addLog(state, `${debtor.name} is short $${amount - debtor.cash} for ${reason}.`, 'money');
  return 'bankrupt';
}

function drawCard(state: GameState, deckType: CardDeckType): SoundCue {
  const deck = deckType === 'chance' ? state.chanceDeck : state.communityDeck;
  const cardId = deck.shift();
  if (!cardId) {
    state.phase = getNextPhaseAfterResolution(state);
    return 'card';
  }
  const card = ALL_CARDS_BY_ID[cardId];
  if (card.effect.type !== 'get_out_of_jail') {
    deck.push(cardId);
  }
  state.activeCard = card;
  state.phase = 'CARD_REVEAL';
  const player = getCurrentPlayer(state);
  const deckName = deckType === 'chance' ? 'Chance' : 'Community Chest';
  state.lastBanner = `${player.name} drew ${deckName}: ${card.title}`;
  addLog(state, `${player.name} drew ${deckName}: "${card.text}"`, 'card');
  return 'card';
}

function resolveLanding(state: GameState, diceTotal: number): SoundCue {
  const player = getCurrentPlayer(state);
  const space = BOARD_SPACES[player.position];
  const rentMode = state.specialRentMode;
  state.specialRentMode = 'normal';

  if (space.kind === 'go') {
    if (state.settings.doubleGoSalary) {
      player.cash += 200;
      state.lastBanner = `${player.name} landed on GO and collected a $200 bonus!`;
      addLog(state, `${player.name} landed directly on GO (+$200 bonus).`, 'money');
    } else {
      state.lastBanner = `${player.name} landed on GO.`;
    }
    state.phase = getNextPhaseAfterResolution(state);
    return 'buy';
  }

  if (space.kind === 'free_parking') {
    if (state.settings.freeParkingJackpot && state.freeParkingPot > 0) {
      const pot = state.freeParkingPot;
      player.cash += pot;
      state.freeParkingPot = 0;
      state.lastBanner = `${player.name} won the Free Parking jackpot of $${pot}!`;
      addLog(state, `${player.name} collected $${pot} from Free Parking.`, 'money');
      state.phase = getNextPhaseAfterResolution(state);
      return 'buy';
    }
    state.lastBanner = `${player.name} is resting at Free Parking.`;
    state.phase = getNextPhaseAfterResolution(state);
    return 'dice';
  }

  if (space.kind === 'jail') {
    state.lastBanner = `${player.name} is Just Visiting Jail.`;
    state.phase = getNextPhaseAfterResolution(state);
    return 'dice';
  }

  if (space.kind === 'go_to_jail') {
    sendPlayerToJail(state, player, 'Landed on Go To Jail');
    return 'jail';
  }

  if (space.kind === 'tax') {
    const amount = space.taxAmount ?? 100;
    const resume = getNextPhaseAfterResolution(state);
    state.lastBanner = `${player.name} landed on ${space.name} ($${amount}).`;
    return chargeOrDebt(state, player, 'bank', amount, space.name, resume);
  }

  if (space.kind === 'chance') {
    return drawCard(state, 'chance');
  }

  if (space.kind === 'community_chest') {
    return drawCard(state, 'community_chest');
  }

  // Purchasable space (property, railroad, utility)
  const prop = state.properties[space.id];
  if (!prop.ownerId) {
    state.pendingPurchaseSpaceId = space.id;
    state.phase = 'BUY_DECISION';
    state.lastBanner = `${player.name} landed on ${space.name} ($${space.price}). Buy or Auction?`;
    return 'dice';
  }

  if (prop.ownerId === player.id) {
    state.lastBanner = `${player.name} landed on their own property (${space.name}).`;
    state.phase = getNextPhaseAfterResolution(state);
    return 'dice';
  }

  if (prop.mortgaged) {
    state.lastBanner = `${space.name} is mortgaged — no rent owed.`;
    addLog(state, `${player.name} landed on mortgaged ${space.name} ($0 rent).`, 'move');
    state.phase = getNextPhaseAfterResolution(state);
    return 'dice';
  }

  const owner = getPlayerById(state, prop.ownerId);
  if (!owner || owner.bankrupt) {
    state.phase = getNextPhaseAfterResolution(state);
    return 'dice';
  }

  const rent = calculateRent(state, space.id, diceTotal, rentMode);
  const resume = getNextPhaseAfterResolution(state);
  const modeNote =
    rentMode === 'double_rr'
      ? ' (2× Chance rent)'
      : rentMode === 'ten_x_utility'
        ? ` (10× roll of ${diceTotal})`
        : '';
  state.lastBanner = `${player.name} pays $${rent} rent to ${owner.name} for ${space.name}${modeNote}.`;
  return chargeOrDebt(state, player, owner.id, rent, `Rent for ${space.name}${modeNote}`, resume);
}

function advancePlayerBySteps(state: GameState, player: PlayerState, steps: number): void {
  const prev = player.position;
  const next = (prev + steps) % 40;
  if (prev + steps >= 40) {
    player.cash += 200;
    addLog(state, `${player.name} passed GO and collected $200.`, 'money');
  }
  player.position = next;
  addLog(
    state,
    `${player.name} moved ${steps} spaces to ${BOARD_SPACES[next].name}.`,
    'move'
  );
}

export function rollDiceAction(
  prevState: GameState,
  forcedDice?: [number, number]
): EngineResult {
  const state = cloneGameState(prevState);
  if (state.phase !== 'PRE_ROLL') {
    return {state: prevState, label: 'Invalid roll'};
  }

  const player = getCurrentPlayer(state);
  const [d1, d2] = forcedDice ?? rollRandomDice();
  const total = d1 + d2;
  const isDoubles = d1 === d2;
  state.lastDice = [d1, d2];

  // Player currently in Jail choosing to roll for doubles
  if (player.inJail) {
    if (isDoubles) {
      player.inJail = false;
      player.jailTurns = 0;
      state.consecutiveDoubles = 0;
      state.extraRollPending = false; // Official rule: doubles out of jail do NOT grant an extra roll
      addLog(
        state,
        `${player.name} rolled doubles (${d1}+${d2}) and escaped Jail!`,
        'jail'
      );
      advancePlayerBySteps(state, player, total);
      const sound = resolveLanding(state, total);
      return {
        state,
        label: `${player.name} rolled ${d1}+${d2} (escaped Jail → ${BOARD_SPACES[player.position].shortName})`,
        sound,
        rolledDice: true,
      };
    }

    // Failed to roll doubles in Jail
    player.jailTurns += 1;
    if (player.jailTurns < 3) {
      state.extraRollPending = false;
      state.phase = 'POST_ROLL';
      state.lastBanner = `${player.name} rolled ${d1}+${d2} (not doubles). Remains in Jail (attempt ${player.jailTurns}/3).`;
      addLog(
        state,
        `${player.name} rolled ${d1}+${d2} and remains in Jail (${player.jailTurns}/3).`,
        'jail'
      );
      return {
        state,
        label: `${player.name} rolled ${d1}+${d2} (stayed in Jail)`,
        sound: 'jail',
        rolledDice: true,
      };
    }

    // 3rd failed roll in Jail: mandatory $50 fine + move
    addLog(
      state,
      `${player.name} rolled ${d1}+${d2} on 3rd Jail attempt — must pay $50 and move ${total}.`,
      'jail'
    );
    if (player.cash >= 50) {
      player.cash -= 50;
      if (state.settings.freeParkingJackpot) {
        state.freeParkingPot += 50;
      }
      player.inJail = false;
      player.jailTurns = 0;
      state.extraRollPending = false;
      advancePlayerBySteps(state, player, total);
      const sound = resolveLanding(state, total);
      return {
        state,
        label: `${player.name} paid $50 Jail fine & moved ${total} to ${BOARD_SPACES[player.position].shortName}`,
        sound,
        rolledDice: true,
      };
    }

    // Short on cash for the mandatory 3rd-turn $50 jail fine
    state.extraRollPending = false;
    chargeOrDebt(
      state,
      player,
      'bank',
      50,
      'Mandatory $50 Jail fine (3rd turn)',
      'POST_ROLL',
      total
    );
    return {
      state,
      label: `${player.name} owes $50 mandatory Jail fine`,
      sound: 'bankrupt',
      rolledDice: true,
    };
  }

  // Normal (not in Jail) roll
  if (isDoubles) {
    if (state.consecutiveDoubles >= 2) {
      addLog(state, `${player.name} rolled 3 consecutive doubles (${d1}+${d2})!`, 'jail');
      sendPlayerToJail(state, player, 'Rolled 3 consecutive doubles');
      return {
        state,
        label: `${player.name} rolled 3rd doubles → Jail`,
        sound: 'jail',
        rolledDice: true,
      };
    }
    state.consecutiveDoubles += 1;
    state.extraRollPending = true;
    addLog(
      state,
      `${player.name} rolled doubles (${d1}+${d2} = ${total}) — gets an extra roll.`,
      'move'
    );
  } else {
    state.consecutiveDoubles = 0;
    state.extraRollPending = false;
    addLog(state, `${player.name} rolled ${d1}+${d2} = ${total}.`, 'move');
  }

  advancePlayerBySteps(state, player, total);
  const sound = resolveLanding(state, total);
  return {
    state,
    label: `${player.name} rolled ${d1}+${d2} → ${BOARD_SPACES[player.position].shortName}`,
    sound,
    rolledDice: true,
  };
}

export function payJailFineAction(prevState: GameState): EngineResult {
  const state = cloneGameState(prevState);
  const player = getCurrentPlayer(state);
  if (state.phase !== 'PRE_ROLL' || !player.inJail || player.cash < 50) {
    return {state: prevState, label: 'Cannot pay jail fine'};
  }
  player.cash -= 50;
  if (state.settings.freeParkingJackpot) {
    state.freeParkingPot += 50;
  }
  player.inJail = false;
  player.jailTurns = 0;
  state.lastBanner = `${player.name} paid $50 bail and left Jail. Roll the dice!`;
  addLog(state, `${player.name} paid $50 to leave Jail.`, 'jail');
  return {
    state,
    label: `${player.name} paid $50 Jail fine`,
    sound: 'rent',
  };
}

export function useJailCardAction(prevState: GameState): EngineResult {
  const state = cloneGameState(prevState);
  const player = getCurrentPlayer(state);
  if (state.phase !== 'PRE_ROLL' || !player.inJail || player.getOutOfJailCards.length === 0) {
    return {state: prevState, label: 'No jail card available'};
  }
  const deckType = player.getOutOfJailCards.pop()!;
  if (deckType === 'chance') {
    state.chanceDeck.push('ch_goojf');
  } else {
    state.communityDeck.push('cc_goojf');
  }
  player.inJail = false;
  player.jailTurns = 0;
  state.lastBanner = `${player.name} used Get Out of Jail Free! Roll the dice.`;
  addLog(state, `${player.name} used a Get Out of Jail Free card.`, 'jail');
  return {
    state,
    label: `${player.name} used Get Out of Jail Free card`,
    sound: 'card',
  };
}

export function buyPendingPropertyAction(prevState: GameState): EngineResult {
  const state = cloneGameState(prevState);
  if (state.phase !== 'BUY_DECISION' || state.pendingPurchaseSpaceId === null) {
    return {state: prevState, label: 'No property to buy'};
  }
  const player = getCurrentPlayer(state);
  const space = BOARD_SPACES[state.pendingPurchaseSpaceId];
  const price = space.price ?? 0;
  if (player.cash < price) {
    return {state: prevState, label: 'Insufficient funds'};
  }

  player.cash -= price;
  state.properties[space.id].ownerId = player.id;
  state.pendingPurchaseSpaceId = null;
  state.phase = getNextPhaseAfterResolution(state);
  state.lastBanner = `${player.name} bought ${space.name} for $${price}!${
    state.phase === 'PRE_ROLL' ? ' Doubles — roll again!' : ''
  }`;
  addLog(state, `${player.name} bought ${space.name} for $${price}.`, 'property');
  return {
    state,
    label: `${player.name} bought ${space.shortName} ($${price})`,
    sound: 'buy',
  };
}

export function startAuctionAction(prevState: GameState): EngineResult {
  const state = cloneGameState(prevState);
  if (state.phase !== 'BUY_DECISION' || state.pendingPurchaseSpaceId === null) {
    return {state: prevState, label: 'Cannot start auction'};
  }
  const space = BOARD_SPACES[state.pendingPurchaseSpaceId];
  const active = getActivePlayers(state);
  // Start bidding order with current player (so anyone can bid below list price)
  const orderedIds: string[] = [];
  for (let i = 0; i < state.players.length; i++) {
    const idx = (state.currentPlayerIndex + i) % state.players.length;
    if (!state.players[idx].bankrupt) {
      orderedIds.push(state.players[idx].id);
    }
  }
  if (orderedIds.length === 0 || active.length === 0) {
    state.pendingPurchaseSpaceId = null;
    state.phase = getNextPhaseAfterResolution(state);
    return {state, label: 'Auction skipped'};
  }

  state.auction = {
    spaceId: space.id,
    highestBid: 0,
    highestBidderId: null,
    activeBidderIds: orderedIds,
    currentBidderIndex: 0,
  };
  state.pendingPurchaseSpaceId = null;
  state.phase = 'AUCTION';
  const firstBidder = getPlayerById(state, orderedIds[0])!;
  state.lastBanner = `Auction for ${space.name} (list $${space.price})! ${firstBidder.name} to bid.`;
  addLog(state, `${space.name} went to Auction.`, 'property');
  return {
    state,
    label: `Auction started for ${space.shortName}`,
    sound: 'card',
  };
}

function finalizeAuctionWinner(state: GameState): EngineResult {
  const auction = state.auction!;
  const space = BOARD_SPACES[auction.spaceId];
  const winner = auction.highestBidderId ? getPlayerById(state, auction.highestBidderId) : null;
  state.auction = null;
  state.phase = getNextPhaseAfterResolution(state);

  if (winner && auction.highestBid > 0) {
    winner.cash -= auction.highestBid;
    state.properties[space.id].ownerId = winner.id;
    state.lastBanner = `${winner.name} won ${space.name} at auction for $${auction.highestBid}!`;
    addLog(
      state,
      `${winner.name} won ${space.name} at auction for $${auction.highestBid}.`,
      'property'
    );
    return {
      state,
      label: `${winner.name} won ${space.shortName} ($${auction.highestBid})`,
      sound: 'buy',
    };
  }

  state.lastBanner = `No bids for ${space.name} — remains unowned.`;
  addLog(state, `Auction for ${space.name} ended with no bids.`, 'property');
  return {
    state,
    label: `No bids for ${space.shortName}`,
    sound: 'dice',
  };
}

export function placeAuctionBidAction(prevState: GameState, bidAmount: number): EngineResult {
  const state = cloneGameState(prevState);
  if (state.phase !== 'AUCTION' || !state.auction) {
    return {state: prevState, label: 'No active auction'};
  }
  const auction = state.auction;
  const bidderId = auction.activeBidderIds[auction.currentBidderIndex];
  const bidder = getPlayerById(state, bidderId);
  const minBid = auction.highestBid === 0 ? 10 : auction.highestBid + 10;
  if (!bidder || bidAmount < minBid || bidder.cash < bidAmount) {
    return {state: prevState, label: 'Invalid bid'};
  }

  auction.highestBid = bidAmount;
  auction.highestBidderId = bidder.id;
  addLog(
    state,
    `${bidder.name} bid $${bidAmount} on ${BOARD_SPACES[auction.spaceId].shortName}.`,
    'property'
  );

  // If this bidder is the only one left in the auction, they win immediately!
  if (auction.activeBidderIds.length === 1) {
    return finalizeAuctionWinner(state);
  }

  auction.currentBidderIndex = (auction.currentBidderIndex + 1) % auction.activeBidderIds.length;
  const nextBidder = getPlayerById(state, auction.activeBidderIds[auction.currentBidderIndex])!;
  state.lastBanner = `${bidder.name} bid $${bidAmount} on ${BOARD_SPACES[auction.spaceId].name}. ${nextBidder.name} to bid.`;
  return {
    state,
    label: `${bidder.name} bid $${bidAmount}`,
    sound: 'dice',
  };
}

export function passAuctionBidAction(prevState: GameState): EngineResult {
  const state = cloneGameState(prevState);
  if (state.phase !== 'AUCTION' || !state.auction) {
    return {state: prevState, label: 'No active auction'};
  }
  const auction = state.auction;
  const passingId = auction.activeBidderIds[auction.currentBidderIndex];
  const passingPlayer = getPlayerById(state, passingId);
  auction.activeBidderIds.splice(auction.currentBidderIndex, 1);

  if (passingPlayer) {
    addLog(
      state,
      `${passingPlayer.name} passed on ${BOARD_SPACES[auction.spaceId].shortName}.`,
      'property'
    );
  }

  if (auction.activeBidderIds.length === 0) {
    return finalizeAuctionWinner(state);
  }

  // Wrap index if we removed the last item
  if (auction.currentBidderIndex >= auction.activeBidderIds.length) {
    auction.currentBidderIndex = 0;
  }

  // If 1 bidder left AND they are already the highest bidder, they win!
  if (
    auction.activeBidderIds.length === 1 &&
    auction.highestBidderId === auction.activeBidderIds[0]
  ) {
    return finalizeAuctionWinner(state);
  }

  const nextBidder = getPlayerById(state, auction.activeBidderIds[auction.currentBidderIndex])!;
  state.lastBanner = `${passingPlayer?.name ?? 'Player'} passed. ${nextBidder.name} to bid on ${BOARD_SPACES[auction.spaceId].name}.`;
  return {
    state,
    label: `${passingPlayer?.name ?? 'Player'} passed auction`,
    sound: 'dice',
  };
}

export function applyActiveCardAction(
  prevState: GameState,
  forcedUtilityDice?: [number, number]
): EngineResult {
  const state = cloneGameState(prevState);
  if (state.phase !== 'CARD_REVEAL' || !state.activeCard) {
    return {state: prevState, label: 'No card to apply'};
  }

  const card = state.activeCard;
  state.activeCard = null;
  const player = getCurrentPlayer(state);
  const diceTotal = state.lastDice ? state.lastDice[0] + state.lastDice[1] : 7;
  const resume = getNextPhaseAfterResolution(state);

  switch (card.effect.type) {
    case 'advance_to': {
      const target = card.effect.spaceId;
      const passedGo =
        card.effect.collectGo !== false && (target === 0 || target < player.position);
      if (passedGo) {
        player.cash += 200;
        addLog(state, `${player.name} passed GO and collected $200.`, 'money');
      }
      player.position = target;
      addLog(state, `${player.name} advanced to ${BOARD_SPACES[target].name}.`, 'move');
      const sound = resolveLanding(state, diceTotal);
      return {state, label: `${player.name}: ${card.title}`, sound};
    }

    case 'advance_nearest': {
      const targets = card.effect.target === 'railroad' ? [5, 15, 25, 35] : [12, 28];
      let nextSpace = targets.find((t) => t > player.position);
      let passedGo = false;
      if (nextSpace === undefined) {
        nextSpace = targets[0];
        passedGo = true;
      }
      if (passedGo) {
        player.cash += 200;
        addLog(state, `${player.name} passed GO and collected $200.`, 'money');
      }
      player.position = nextSpace;
      const prop = state.properties[nextSpace];
      let effectiveDiceTotal = diceTotal;
      let didRollUtilityDice = false;
      if (card.effect.target === 'railroad') {
        state.specialRentMode = 'double_rr';
      } else {
        state.specialRentMode = 'ten_x_utility';
        if (prop.ownerId && prop.ownerId !== player.id && !prop.mortgaged) {
          const utilRoll = forcedUtilityDice ?? rollRandomDice();
          state.lastDice = utilRoll;
          didRollUtilityDice = true;
          effectiveDiceTotal = utilRoll[0] + utilRoll[1];
          addLog(
            state,
            `${player.name} rolled ${utilRoll[0]}+${utilRoll[1]} = ${effectiveDiceTotal} for Utility rent.`,
            'move'
          );
        }
      }
      addLog(state, `${player.name} advanced to ${BOARD_SPACES[nextSpace].name}.`, 'move');
      const sound = resolveLanding(state, effectiveDiceTotal);
      return {
        state,
        label: `${player.name}: ${card.title}`,
        sound,
        rolledDice: didRollUtilityDice || undefined,
      };
    }

    case 'move_relative': {
      const nextPos = (player.position + card.effect.delta + 40) % 40;
      player.position = nextPos;
      addLog(state, `${player.name} moved to ${BOARD_SPACES[nextPos].name}.`, 'move');
      const sound = resolveLanding(state, diceTotal);
      return {state, label: `${player.name}: ${card.title}`, sound};
    }

    case 'cash_bank': {
      if (card.effect.amount >= 0) {
        player.cash += card.effect.amount;
        state.phase = resume;
        state.lastBanner = `${player.name} collected $${card.effect.amount} (${card.title}).`;
        addLog(state, `${player.name} collected $${card.effect.amount} from Bank.`, 'money');
        return {state, label: `${player.name} +$${card.effect.amount} (${card.title})`, sound: 'buy'};
      }
      const owed = Math.abs(card.effect.amount);
      state.lastBanner = `${player.name} pays $${owed} (${card.title}).`;
      const sound = chargeOrDebt(state, player, 'bank', owed, card.title, resume);
      return {state, label: `${player.name} -$${owed} (${card.title})`, sound};
    }

    case 'pay_each_player': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      const totalOwed = others.length * card.effect.amount;
      state.lastBanner = `${player.name} must pay $${card.effect.amount} to each player ($${totalOwed} total).`;
      const sound = chargeOrDebt(state, player, 'all_players', totalOwed, card.title, resume);
      return {state, label: `${player.name}: ${card.title}`, sound};
    }

    case 'collect_each_player': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      const shortPayers: Array<{debtorId: string; amount: number}> = [];
      let collected = 0;
      for (const other of others) {
        if (other.cash >= card.effect.amount) {
          other.cash -= card.effect.amount;
          player.cash += card.effect.amount;
          collected += card.effect.amount;
        } else {
          shortPayers.push({debtorId: other.id, amount: card.effect.amount});
        }
      }
      if (collected > 0) {
        addLog(state, `${player.name} collected $${collected} from other players.`, 'money');
      }
      if (shortPayers.length > 0) {
        const first = shortPayers.shift()!;
        const debtor = getPlayerById(state, first.debtorId)!;
        const sound = chargeOrDebt(
          state,
          debtor,
          player.id,
          first.amount,
          card.title,
          resume,
          undefined,
          shortPayers
        );
        return {state, label: `${player.name}: ${card.title}`, sound};
      }
      state.phase = resume;
      state.lastBanner = `${player.name} collected $${collected} (${card.title}).`;
      return {state, label: `${player.name} collected $${collected}`, sound: 'buy'};
    }

    case 'repairs': {
      let houses = 0;
      let hotels = 0;
      for (const spaceId of PURCHASABLE_SPACE_IDS) {
        const prop = state.properties[spaceId];
        if (prop.ownerId === player.id) {
          if (prop.houses === 5) hotels += 1;
          else houses += prop.houses;
        }
      }
      const total = houses * card.effect.perHouse + hotels * card.effect.perHotel;
      if (total === 0) {
        state.phase = resume;
        state.lastBanner = `${player.name} owns no buildings — $0 repairs owed.`;
        addLog(state, `${player.name} owed $0 for ${card.title}.`, 'money');
        return {state, label: `${player.name}: $0 repairs`, sound: 'card'};
      }
      state.lastBanner = `${player.name} pays $${total} for repairs (${houses} houses, ${hotels} hotels).`;
      const sound = chargeOrDebt(
        state,
        player,
        'bank',
        total,
        `${card.title} (${houses}H / ${hotels}Ht)`,
        resume
      );
      return {state, label: `${player.name}: $${total} repairs`, sound};
    }

    case 'go_to_jail': {
      sendPlayerToJail(state, player, `${card.deck === 'chance' ? 'Chance' : 'Community Chest'} card`);
      return {state, label: `${player.name} sent to Jail`, sound: 'jail'};
    }

    case 'get_out_of_jail': {
      player.getOutOfJailCards.push(card.deck);
      state.phase = resume;
      state.lastBanner = `${player.name} kept a Get Out of Jail Free card.`;
      addLog(state, `${player.name} received a Get Out of Jail Free card.`, 'card');
      return {state, label: `${player.name} kept Jail Free card`, sound: 'buy'};
    }
  }
}

export function buildOnSpaceAction(prevState: GameState, spaceId: number): EngineResult {
  const state = cloneGameState(prevState);
  const player = getCurrentPlayer(state);
  const check = canBuildOnSpace(state, player.id, spaceId);
  if (!check.ok) {
    return {state: prevState, label: check.reason ?? 'Cannot build'};
  }
  const space = BOARD_SPACES[spaceId];
  const prop = state.properties[spaceId];
  const cost = space.houseCost!;

  player.cash -= cost;
  if (prop.houses === 4) {
    prop.houses = 5;
    state.hotelsRemaining -= 1;
    state.housesRemaining += 4;
    state.lastBanner = `${player.name} built a Hotel on ${space.name} ($${cost}).`;
    addLog(state, `${player.name} built a Hotel on ${space.name} for $${cost}.`, 'property');
    return {state, label: `${player.name} built Hotel on ${space.shortName}`, sound: 'build'};
  }

  prop.houses += 1;
  state.housesRemaining -= 1;
  state.lastBanner = `${player.name} built house #${prop.houses} on ${space.name} ($${cost}).`;
  addLog(state, `${player.name} built house #${prop.houses} on ${space.name} for $${cost}.`, 'property');
  return {state, label: `${player.name} built house on ${space.shortName}`, sound: 'build'};
}

export function sellBuildingOnSpaceAction(
  prevState: GameState,
  playerId: string,
  spaceId: number
): EngineResult {
  const state = cloneGameState(prevState);
  const check = canSellBuildingOnSpace(state, playerId, spaceId);
  if (!check.ok) {
    return {state: prevState, label: check.reason ?? 'Cannot sell'};
  }
  const player = getPlayerById(state, playerId)!;
  const space = BOARD_SPACES[spaceId];
  const prop = state.properties[spaceId];
  const refundPerLevel = Math.floor(space.houseCost! / 2);

  if (prop.houses === 5) {
    // Selling a hotel
    if (state.housesRemaining >= 4) {
      prop.houses = 4;
      state.hotelsRemaining += 1;
      state.housesRemaining -= 4;
      player.cash += refundPerLevel;
      state.lastBanner = `${player.name} sold Hotel on ${space.name} (+$${refundPerLevel}).`;
      addLog(state, `${player.name} sold Hotel on ${space.name} for $${refundPerLevel}.`, 'property');
      return {state, label: `${player.name} sold Hotel on ${space.shortName}`, sound: 'buy'};
    } else {
      // Housing shortage: convert hotel down to available houses (or 0) and refund every removed level
      const newLevel = Math.min(4, state.housesRemaining);
      const levelsRemoved = 5 - newLevel;
      const totalRefund = levelsRemoved * refundPerLevel;
      prop.houses = newLevel;
      state.hotelsRemaining += 1;
      state.housesRemaining -= newLevel;
      player.cash += totalRefund;
      state.lastBanner = `${player.name} liquidated Hotel on ${space.name} to ${newLevel} houses (+$${totalRefund}).`;
      addLog(
        state,
        `${player.name} sold Hotel on ${space.name} (shortage rule) for $${totalRefund}.`,
        'property'
      );
      return {state, label: `${player.name} sold Hotel on ${space.shortName}`, sound: 'buy'};
    }
  }

  prop.houses -= 1;
  state.housesRemaining += 1;
  player.cash += refundPerLevel;
  state.lastBanner = `${player.name} sold a house on ${space.name} (+$${refundPerLevel}).`;
  addLog(state, `${player.name} sold a house on ${space.name} for $${refundPerLevel}.`, 'property');
  return {state, label: `${player.name} sold house on ${space.shortName}`, sound: 'buy'};
}

export function mortgageSpaceAction(
  prevState: GameState,
  playerId: string,
  spaceId: number
): EngineResult {
  const state = cloneGameState(prevState);
  const check = canMortgageSpace(state, playerId, spaceId);
  if (!check.ok) {
    return {state: prevState, label: check.reason ?? 'Cannot mortgage'};
  }
  const player = getPlayerById(state, playerId)!;
  const space = BOARD_SPACES[spaceId];
  const value = space.mortgageValue!;
  state.properties[spaceId].mortgaged = true;
  player.cash += value;
  state.lastBanner = `${player.name} mortgaged ${space.name} (+$${value}).`;
  addLog(state, `${player.name} mortgaged ${space.name} for $${value}.`, 'property');
  return {state, label: `${player.name} mortgaged ${space.shortName}`, sound: 'buy'};
}

export function unmortgageSpaceAction(prevState: GameState, spaceId: number): EngineResult {
  const state = cloneGameState(prevState);
  const player = getCurrentPlayer(state);
  const check = canUnmortgageSpace(state, player.id, spaceId);
  if (!check.ok) {
    return {state: prevState, label: check.reason ?? 'Cannot unmortgage'};
  }
  const space = BOARD_SPACES[spaceId];
  const cost = getUnmortgageCost(spaceId);
  player.cash -= cost;
  state.properties[spaceId].mortgaged = false;
  state.lastBanner = `${player.name} unmortgaged ${space.name} (-$${cost}).`;
  addLog(state, `${player.name} unmortgaged ${space.name} for $${cost}.`, 'property');
  return {state, label: `${player.name} unmortgaged ${space.shortName}`, sound: 'buy'};
}

function advanceTurnToNextPlayer(state: GameState): void {
  const active = getActivePlayers(state);
  if (active.length <= 1) {
    state.phase = 'GAME_OVER';
    state.winnerId = active[0]?.id ?? null;
    state.lastBanner = active[0] ? `${active[0].name} wins the game!` : 'Game over!';
    return;
  }

  let nextIndex = (state.currentPlayerIndex + 1) % state.players.length;
  let guard = 0;
  while (state.players[nextIndex].bankrupt && guard < state.players.length) {
    nextIndex = (nextIndex + 1) % state.players.length;
    guard++;
  }
  state.currentPlayerIndex = nextIndex;
  state.turnNumber += 1;
  state.lastDice = null;
  state.consecutiveDoubles = 0;
  state.extraRollPending = false;
  state.specialRentMode = 'normal';
  state.phase = 'PRE_ROLL';
  const nextPlayer = state.players[nextIndex];
  state.lastBanner = nextPlayer.inJail
    ? `${nextPlayer.name}'s turn (In Jail — pay $50, use card, or roll for doubles).`
    : `${nextPlayer.name}'s turn — Roll the dice.`;
}

export function settleDebtAction(prevState: GameState): EngineResult {
  const state = cloneGameState(prevState);
  if (state.phase !== 'DEBT_RESOLUTION' || !state.debt) {
    return {state: prevState, label: 'No debt to settle'};
  }
  const debt = state.debt;
  const debtor = getPlayerById(state, debt.debtorId)!;
  if (debtor.cash < debt.amount) {
    return {state: prevState, label: 'Not enough cash yet'};
  }

  debtor.cash -= debt.amount;
  if (debt.creditorId === 'bank') {
    if (state.settings.freeParkingJackpot) {
      state.freeParkingPot += debt.amount;
    }
    addLog(state, `${debtor.name} settled $${debt.amount} debt to the Bank.`, 'money');
  } else if (debt.creditorId === 'all_players') {
    const others = getActivePlayers(state).filter((p) => p.id !== debtor.id);
    const each = others.length > 0 ? Math.floor(debt.amount / others.length) : 0;
    for (const other of others) {
      other.cash += each;
    }
    addLog(state, `${debtor.name} settled $${debt.amount} debt to other players.`, 'money');
  } else {
    const creditor = getPlayerById(state, debt.creditorId);
    if (creditor && !creditor.bankrupt) {
      creditor.cash += debt.amount;
      addLog(state, `${debtor.name} paid $${debt.amount} to ${creditor.name}.`, 'money');
    }
  }

  state.debt = null;

  // Check queued remaining payers (e.g., Birthday card)
  if (debt.remainingPayers && debt.remainingPayers.length > 0) {
    const remaining = [...debt.remainingPayers];
    const nextEntry = remaining.shift()!;
    const nextDebtor = getPlayerById(state, nextEntry.debtorId)!;
    const sound = chargeOrDebt(
      state,
      nextDebtor,
      debt.creditorId,
      nextEntry.amount,
      debt.reason,
      debt.resumePhase,
      undefined,
      remaining
    );
    return {state, label: `${debtor.name} paid $${debt.amount}`, sound};
  }

  // Handle mandatory 3rd-turn Jail fine movement after raising $50
  if (debt.postDebtMoveSteps && debt.postDebtMoveSteps > 0) {
    debtor.inJail = false;
    debtor.jailTurns = 0;
    advancePlayerBySteps(state, debtor, debt.postDebtMoveSteps);
    const sound = resolveLanding(state, debt.postDebtMoveSteps);
    return {
      state,
      label: `${debtor.name} paid $50 Jail fine & moved`,
      sound,
    };
  }

  state.phase = debt.resumePhase;
  state.lastBanner = `${debtor.name} settled $${debt.amount} debt.${
    state.phase === 'PRE_ROLL' ? ' Doubles — roll again!' : ''
  }`;
  return {state, label: `${debtor.name} paid $${debt.amount} debt`, sound: 'rent'};
}

export function declareBankruptcyAction(prevState: GameState): EngineResult {
  const state = cloneGameState(prevState);
  if (state.phase !== 'DEBT_RESOLUTION' || !state.debt) {
    return {state: prevState, label: 'No debt active'};
  }

  const debt = state.debt;
  const debtor = getPlayerById(state, debt.debtorId)!;
  state.debt = null;

  // Sell off all remaining buildings back to the Bank
  for (const spaceId of PURCHASABLE_SPACE_IDS) {
    const prop = state.properties[spaceId];
    if (prop.ownerId === debtor.id && prop.houses > 0) {
      const space = BOARD_SPACES[spaceId];
      if (prop.houses === 5) {
        state.hotelsRemaining += 1;
      } else {
        state.housesRemaining += prop.houses;
      }
      debtor.cash += Math.floor((prop.houses * (space.houseCost ?? 0)) / 2);
      prop.houses = 0;
    }
  }

  const remainingCash = Math.max(0, debtor.cash);
  debtor.cash = 0;
  debtor.bankrupt = true;
  debtor.inJail = false;

  if (debt.creditorId === 'bank' || debt.creditorId === 'all_players') {
    if (debt.creditorId === 'all_players' && remainingCash > 0) {
      const others = getActivePlayers(state);
      const each = others.length > 0 ? Math.floor(remainingCash / others.length) : 0;
      for (const other of others) {
        other.cash += each;
      }
    }
    for (const spaceId of PURCHASABLE_SPACE_IDS) {
      const prop = state.properties[spaceId];
      if (prop.ownerId === debtor.id) {
        prop.ownerId = null;
        prop.mortgaged = false;
        prop.houses = 0;
      }
    }
    while (debtor.getOutOfJailCards.length > 0) {
      const deckType = debtor.getOutOfJailCards.pop()!;
      if (deckType === 'chance') state.chanceDeck.push('ch_goojf');
      else state.communityDeck.push('cc_goojf');
    }
    addLog(state, `${debtor.name} declared bankruptcy to the Bank! All assets returned.`, 'system');
  } else {
    const creditor = getPlayerById(state, debt.creditorId);
    if (creditor && !creditor.bankrupt) {
      creditor.cash += remainingCash;
      for (const spaceId of PURCHASABLE_SPACE_IDS) {
        const prop = state.properties[spaceId];
        if (prop.ownerId === debtor.id) {
          prop.ownerId = creditor.id;
        }
      }
      while (debtor.getOutOfJailCards.length > 0) {
        creditor.getOutOfJailCards.push(debtor.getOutOfJailCards.pop()!);
      }
      addLog(
        state,
        `${debtor.name} declared bankruptcy! ${creditor.name} received $${remainingCash} and all properties.`,
        'system'
      );
    }
  }

  // Check if game is won
  const survivors = getActivePlayers(state);
  if (survivors.length <= 1) {
    state.phase = 'GAME_OVER';
    state.winnerId = survivors[0]?.id ?? null;
    state.lastBanner = survivors[0]
      ? `${survivors[0].name} is the last tycoon standing and wins!`
      : 'Game Over!';
    addLog(state, `${survivors[0]?.name ?? 'Winner'} won the game!`, 'system');
    return {
      state,
      label: `${debtor.name} went bankrupt — ${survivors[0]?.name ?? 'Winner'} wins!`,
      sound: 'win',
    };
  }

  // Check if there are remaining payers from a multi-player card
  if (debt.remainingPayers && debt.remainingPayers.length > 0) {
    const remaining = [...debt.remainingPayers];
    const nextEntry = remaining.shift()!;
    const nextDebtor = getPlayerById(state, nextEntry.debtorId)!;
    const sound = chargeOrDebt(
      state,
      nextDebtor,
      debt.creditorId,
      nextEntry.amount,
      debt.reason,
      debt.resumePhase,
      undefined,
      remaining
    );
    return {state, label: `${debtor.name} declared bankruptcy`, sound};
  }

  // If the current player went bankrupt, immediately advance to next active player
  if (getCurrentPlayer(state).id === debtor.id) {
    advanceTurnToNextPlayer(state);
  } else {
    state.phase = debt.resumePhase;
  }

  return {
    state,
    label: `${debtor.name} declared bankruptcy`,
    sound: 'bankrupt',
  };
}

export function endTurnAction(prevState: GameState): EngineResult {
  const state = cloneGameState(prevState);
  if (state.phase !== 'POST_ROLL') {
    return {state: prevState, label: 'Cannot end turn yet'};
  }
  const finishedName = getCurrentPlayer(state).name;
  advanceTurnToNextPlayer(state);
  const nextName = getCurrentPlayer(state).name;
  return {
    state,
    label: `${finishedName} ended turn → ${nextName}`,
    sound: 'dice',
  };
}

export function validateTradeOffer(
  state: GameState,
  offer: TradeOffer
): {ok: boolean; reason?: string} {
  if (state.phase !== 'PRE_ROLL' && state.phase !== 'POST_ROLL') {
    return {ok: false, reason: 'Can only trade during your turn'};
  }
  const from = getPlayerById(state, offer.fromPlayerId);
  const to = getPlayerById(state, offer.toPlayerId);
  if (!from || !to || from.bankrupt || to.bankrupt || from.id === to.id) {
    return {ok: false, reason: 'Invalid trade players'};
  }
  if (
    !Number.isInteger(offer.offerCash) ||
    !Number.isInteger(offer.requestCash) ||
    offer.offerCash < 0 ||
    offer.requestCash < 0
  ) {
    return {ok: false, reason: 'Cash amounts cannot be negative'};
  }
  if (offer.offerCash > from.cash) {
    return {ok: false, reason: `${from.name} does not have $${offer.offerCash}`};
  }
  if (offer.requestCash > to.cash) {
    return {ok: false, reason: `${to.name} does not have $${offer.requestCash}`};
  }
  if (
    !Number.isInteger(offer.offerJailCards) ||
    offer.offerJailCards < 0 ||
    offer.offerJailCards > from.getOutOfJailCards.length
  ) {
    return {ok: false, reason: 'Not enough Jail Free cards offered'};
  }
  if (
    !Number.isInteger(offer.requestJailCards) ||
    offer.requestJailCards < 0 ||
    offer.requestJailCards > to.getOutOfJailCards.length
  ) {
    return {ok: false, reason: 'Not enough Jail Free cards requested'};
  }
  if (
    new Set(offer.offerProperties).size !== offer.offerProperties.length ||
    new Set(offer.requestProperties).size !== offer.requestProperties.length
  ) {
    return {ok: false, reason: 'Invalid trade players'};
  }
  const nothingOffered =
    offer.offerCash === 0 && offer.offerProperties.length === 0 && offer.offerJailCards === 0;
  const nothingRequested =
    offer.requestCash === 0 && offer.requestProperties.length === 0 && offer.requestJailCards === 0;
  if (nothingOffered && nothingRequested) {
    return {ok: false, reason: 'Add cash, properties, or cards to trade'};
  }
  for (const spaceId of offer.offerProperties) {
    if (!BOARD_SPACES[spaceId] || !canTradeSpace(state, from.id, spaceId)) {
      return {
        ok: false,
        reason: `${BOARD_SPACES[spaceId]?.name ?? 'Property'} cannot be traded (sell buildings in its set first)`,
      };
    }
  }
  for (const spaceId of offer.requestProperties) {
    if (!BOARD_SPACES[spaceId] || !canTradeSpace(state, to.id, spaceId)) {
      return {
        ok: false,
        reason: `${BOARD_SPACES[spaceId]?.name ?? 'Property'} cannot be traded (has buildings in its set)`,
      };
    }
  }
  return {ok: true};
}

function executeTradeInternal(state: GameState, offer: TradeOffer): void {
  const from = getPlayerById(state, offer.fromPlayerId)!;
  const to = getPlayerById(state, offer.toPlayerId)!;

  from.cash = from.cash - offer.offerCash + offer.requestCash;
  to.cash = to.cash - offer.requestCash + offer.offerCash;

  for (const spaceId of offer.offerProperties) {
    state.properties[spaceId].ownerId = to.id;
  }
  for (const spaceId of offer.requestProperties) {
    state.properties[spaceId].ownerId = from.id;
  }
  for (let i = 0; i < offer.offerJailCards; i++) {
    const card = from.getOutOfJailCards.pop();
    if (card) to.getOutOfJailCards.push(card);
  }
  for (let i = 0; i < offer.requestJailCards; i++) {
    const card = to.getOutOfJailCards.pop();
    if (card) from.getOutOfJailCards.push(card);
  }

  state.pendingTrade = null;
  state.phase = offer.returnPhase;
  state.lastBanner = `Trade completed between ${from.name} and ${to.name}!`;
  addLog(state, `Trade completed between ${from.name} and ${to.name}.`, 'trade');
}

export function proposeTradeAction(
  prevState: GameState,
  offer: TradeOffer,
  botAcceptDecision?: {accepted: boolean; reason: string}
): EngineResult {
  const check = validateTradeOffer(prevState, offer);
  if (!check.ok) {
    return {state: prevState, label: check.reason ?? 'Invalid trade'};
  }

  const state = cloneGameState(prevState);
  const from = getPlayerById(state, offer.fromPlayerId)!;
  const to = getPlayerById(state, offer.toPlayerId)!;

  if (to.isBot && botAcceptDecision) {
    if (botAcceptDecision.accepted) {
      executeTradeInternal(state, offer);
      state.lastBanner = `${to.name} accepted the trade with ${from.name}!`;
      return {
        state,
        label: `Trade accepted (${from.name} ↔ ${to.name})`,
        sound: 'trade',
      };
    }
    state.lastBanner = `${to.name} declined the trade: ${botAcceptDecision.reason}`;
    addLog(state, `${to.name} declined trade from ${from.name} (${botAcceptDecision.reason}).`, 'trade');
    return {
      state,
      label: `${to.name} declined trade`,
      sound: 'dice',
    };
  }

  // Human recipient -> open review phase
  state.pendingTrade = offer;
  state.phase = 'TRADE_REVIEW';
  state.lastBanner = `${from.name} sent a trade offer to ${to.name}.`;
  return {
    state,
    label: `${from.name} proposed trade to ${to.name}`,
    sound: 'card',
  };
}

export function respondToTradeAction(prevState: GameState, accept: boolean): EngineResult {
  const state = cloneGameState(prevState);
  if (state.phase !== 'TRADE_REVIEW' || !state.pendingTrade) {
    return {state: prevState, label: 'No trade pending'};
  }
  const offer = state.pendingTrade;
  const from = getPlayerById(state, offer.fromPlayerId)!;
  const to = getPlayerById(state, offer.toPlayerId)!;

  if (accept) {
    executeTradeInternal(state, offer);
    return {
      state,
      label: `${to.name} accepted trade with ${from.name}`,
      sound: 'trade',
    };
  }

  state.pendingTrade = null;
  state.phase = offer.returnPhase;
  state.lastBanner = `${to.name} declined ${from.name}'s trade offer.`;
  addLog(state, `${to.name} declined trade from ${from.name}.`, 'trade');
  return {
    state,
    label: `${to.name} declined trade`,
    sound: 'dice',
  };
}
