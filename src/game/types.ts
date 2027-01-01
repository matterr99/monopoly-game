export type ColorGroup =
  | 'brown'
  | 'light_blue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'dark_blue'
  | 'railroad'
  | 'utility';

export type SpaceKind =
  | 'go'
  | 'property'
  | 'railroad'
  | 'utility'
  | 'chance'
  | 'community_chest'
  | 'tax'
  | 'jail'
  | 'free_parking'
  | 'go_to_jail';

export interface SpaceDef {
  id: number;
  name: string;
  shortName: string;
  kind: SpaceKind;
  group?: ColorGroup;
  price?: number;
  mortgageValue?: number;
  houseCost?: number;
  /** For streets: [base, 1H, 2H, 3H, 4H, Hotel] */
  rents?: [number, number, number, number, number, number];
  taxAmount?: number;
}

export type TokenId = 'top_hat' | 'dog' | 'car' | 'ship' | 'thimble' | 'boot';

export interface PlayerSetupConfig {
  id: string;
  name: string;
  isBot: boolean;
  token: TokenId;
  color: string;
}

export interface GameSettings {
  startingCash: number;
  freeParkingJackpot: boolean;
  doubleGoSalary: boolean;
}

export interface PlayerState {
  id: string;
  name: string;
  isBot: boolean;
  token: TokenId;
  color: string;
  cash: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  getOutOfJailCards: Array<'chance' | 'community_chest'>;
  bankrupt: boolean;
}

export interface PropertyState {
  ownerId: string | null;
  /** 0 = unimproved, 1-4 = houses, 5 = hotel */
  houses: number;
  mortgaged: boolean;
}

export type CardDeckType = 'chance' | 'community_chest';

export type CardEffect =
  | {type: 'advance_to'; spaceId: number; collectGo?: boolean}
  | {type: 'advance_nearest'; target: 'railroad' | 'utility'}
  | {type: 'move_relative'; delta: number}
  | {type: 'cash_bank'; amount: number}
  | {type: 'pay_each_player'; amount: number}
  | {type: 'collect_each_player'; amount: number}
  | {type: 'repairs'; perHouse: number; perHotel: number}
  | {type: 'go_to_jail'}
  | {type: 'get_out_of_jail'};

export interface CardDef {
  id: string;
  deck: CardDeckType;
  title: string;
  text: string;
  effect: CardEffect;
}

export interface AuctionState {
  spaceId: number;
  highestBid: number;
  highestBidderId: string | null;
  activeBidderIds: string[];
  currentBidderIndex: number;
}

export interface PendingDebt {
  debtorId: string;
  /** 'bank' | 'all_players' | specific playerId */
  creditorId: string;
  amount: number;
  reason: string;
  resumePhase: 'PRE_ROLL' | 'POST_ROLL';
  /** Used when paying jail fine on 3rd failed roll so player still moves */
  postDebtMoveSteps?: number;
  /** Remaining players who still owe money on a collect_each_player card */
  remainingPayers?: Array<{debtorId: string; amount: number}>;
}

export interface TradeOffer {
  fromPlayerId: string;
  toPlayerId: string;
  offerCash: number;
  requestCash: number;
  offerProperties: number[];
  requestProperties: number[];
  offerJailCards: number;
  requestJailCards: number;
  returnPhase: 'PRE_ROLL' | 'POST_ROLL';
}

export interface LogEntry {
  id: number;
  turn: number;
  text: string;
  kind: 'move' | 'money' | 'property' | 'card' | 'jail' | 'trade' | 'system';
}

export type GamePhase =
  | 'PRE_ROLL'
  | 'BUY_DECISION'
  | 'AUCTION'
  | 'CARD_REVEAL'
  | 'DEBT_RESOLUTION'
  | 'TRADE_REVIEW'
  | 'POST_ROLL'
  | 'GAME_OVER';

export interface GameState {
  phase: GamePhase;
  settings: GameSettings;
  players: PlayerState[];
  currentPlayerIndex: number;
  turnNumber: number;
  properties: Record<number, PropertyState>;
  housesRemaining: number;
  hotelsRemaining: number;
  freeParkingPot: number;
  lastDice: [number, number] | null;
  consecutiveDoubles: number;
  extraRollPending: boolean;
  /** Multiplier for Chance "advance to nearest RR (2x)" or "utility (10x)" */
  specialRentMode: 'normal' | 'double_rr' | 'ten_x_utility';
  chanceDeck: string[];
  communityDeck: string[];
  activeCard: CardDef | null;
  pendingPurchaseSpaceId: number | null;
  auction: AuctionState | null;
  debt: PendingDebt | null;
  pendingTrade: TradeOffer | null;
  winnerId: string | null;
  lastBanner: string;
  logs: LogEntry[];
  nextLogId: number;
}

export type SoundCue =
  | 'dice'
  | 'step'
  | 'buy'
  | 'rent'
  | 'card'
  | 'build'
  | 'jail'
  | 'trade'
  | 'undo'
  | 'win'
  | 'bankrupt';

export interface EngineResult {
  state: GameState;
  label: string;
  sound?: SoundCue;
  rolledDice?: boolean;
}

export interface HistoryEntry {
  id: number;
  label: string;
  turnNumber: number;
  state: GameState;
}

export interface GameTimeline {
  entries: HistoryEntry[];
  cursor: number;
}
