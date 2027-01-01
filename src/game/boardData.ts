import type {CardDef, ColorGroup, PlayerSetupConfig, SpaceDef, TokenId} from './types';

export const COLOR_GROUP_META: Record<
  ColorGroup,
  {label: string; hex: string; textHex: string; borderHex: string; spaceIds: number[]}
> = {
  brown: {
    label: 'Brown',
    hex: '#7C4A2D',
    textHex: '#FFFFFF',
    borderHex: '#5C341D',
    spaceIds: [1, 3],
  },
  light_blue: {
    label: 'Light Blue',
    hex: '#7CC2E8',
    textHex: '#13261E',
    borderHex: '#4B9AC6',
    spaceIds: [6, 8, 9],
  },
  pink: {
    label: 'Magenta',
    hex: '#C43B7D',
    textHex: '#FFFFFF',
    borderHex: '#96285D',
    spaceIds: [11, 13, 14],
  },
  orange: {
    label: 'Orange',
    hex: '#E07A1F',
    textHex: '#FFFFFF',
    borderHex: '#B65D11',
    spaceIds: [16, 18, 19],
  },
  red: {
    label: 'Red',
    hex: '#C82829',
    textHex: '#FFFFFF',
    borderHex: '#991B1B',
    spaceIds: [21, 23, 24],
  },
  yellow: {
    label: 'Yellow',
    hex: '#E2B926',
    textHex: '#13261E',
    borderHex: '#B89315',
    spaceIds: [26, 27, 29],
  },
  green: {
    label: 'Green',
    hex: '#1E7A46',
    textHex: '#FFFFFF',
    borderHex: '#145832',
    spaceIds: [31, 32, 34],
  },
  dark_blue: {
    label: 'Dark Blue',
    hex: '#1C4E9C',
    textHex: '#FFFFFF',
    borderHex: '#133770',
    spaceIds: [37, 39],
  },
  railroad: {
    label: 'Railroad',
    hex: '#2C3A35',
    textHex: '#FFFFFF',
    borderHex: '#1A2420',
    spaceIds: [5, 15, 25, 35],
  },
  utility: {
    label: 'Utility',
    hex: '#5F6F68',
    textHex: '#FFFFFF',
    borderHex: '#3E4C46',
    spaceIds: [12, 28],
  },
};

export const STREET_GROUPS: ColorGroup[] = [
  'brown',
  'light_blue',
  'pink',
  'orange',
  'red',
  'yellow',
  'green',
  'dark_blue',
];

export const BOARD_SPACES: SpaceDef[] = [
  {id: 0, name: 'GO', shortName: 'GO', kind: 'go'},
  {
    id: 1,
    name: 'Mediterranean Avenue',
    shortName: 'Med. Ave',
    kind: 'property',
    group: 'brown',
    price: 60,
    mortgageValue: 30,
    houseCost: 50,
    rents: [2, 10, 30, 90, 160, 250],
  },
  {id: 2, name: 'Community Chest', shortName: 'Chest', kind: 'community_chest'},
  {
    id: 3,
    name: 'Baltic Avenue',
    shortName: 'Baltic Ave',
    kind: 'property',
    group: 'brown',
    price: 60,
    mortgageValue: 30,
    houseCost: 50,
    rents: [4, 20, 60, 180, 320, 450],
  },
  {id: 4, name: 'Income Tax', shortName: 'Income Tax', kind: 'tax', taxAmount: 200},
  {
    id: 5,
    name: 'Reading Railroad',
    shortName: 'Reading RR',
    kind: 'railroad',
    group: 'railroad',
    price: 200,
    mortgageValue: 100,
  },
  {
    id: 6,
    name: 'Oriental Avenue',
    shortName: 'Oriental',
    kind: 'property',
    group: 'light_blue',
    price: 100,
    mortgageValue: 50,
    houseCost: 50,
    rents: [6, 30, 90, 270, 400, 550],
  },
  {id: 7, name: 'Chance', shortName: 'Chance', kind: 'chance'},
  {
    id: 8,
    name: 'Vermont Avenue',
    shortName: 'Vermont',
    kind: 'property',
    group: 'light_blue',
    price: 100,
    mortgageValue: 50,
    houseCost: 50,
    rents: [6, 30, 90, 270, 400, 550],
  },
  {
    id: 9,
    name: 'Connecticut Avenue',
    shortName: 'Conn. Ave',
    kind: 'property',
    group: 'light_blue',
    price: 120,
    mortgageValue: 60,
    houseCost: 50,
    rents: [8, 40, 100, 300, 450, 600],
  },
  {id: 10, name: 'Jail / Just Visiting', shortName: 'Jail', kind: 'jail'},
  {
    id: 11,
    name: 'St. Charles Place',
    shortName: 'St. Charles',
    kind: 'property',
    group: 'pink',
    price: 140,
    mortgageValue: 70,
    houseCost: 100,
    rents: [10, 50, 150, 450, 625, 750],
  },
  {
    id: 12,
    name: 'Electric Company',
    shortName: 'Electric',
    kind: 'utility',
    group: 'utility',
    price: 150,
    mortgageValue: 75,
  },
  {
    id: 13,
    name: 'States Avenue',
    shortName: 'States Ave',
    kind: 'property',
    group: 'pink',
    price: 140,
    mortgageValue: 70,
    houseCost: 100,
    rents: [10, 50, 150, 450, 625, 750],
  },
  {
    id: 14,
    name: 'Virginia Avenue',
    shortName: 'Virginia',
    kind: 'property',
    group: 'pink',
    price: 160,
    mortgageValue: 80,
    houseCost: 100,
    rents: [12, 60, 180, 500, 700, 900],
  },
  {
    id: 15,
    name: 'Pennsylvania Railroad',
    shortName: 'Penn. RR',
    kind: 'railroad',
    group: 'railroad',
    price: 200,
    mortgageValue: 100,
  },
  {
    id: 16,
    name: 'St. James Place',
    shortName: 'St. James',
    kind: 'property',
    group: 'orange',
    price: 180,
    mortgageValue: 90,
    houseCost: 100,
    rents: [14, 70, 200, 550, 750, 950],
  },
  {id: 17, name: 'Community Chest', shortName: 'Chest', kind: 'community_chest'},
  {
    id: 18,
    name: 'Tennessee Avenue',
    shortName: 'Tennessee',
    kind: 'property',
    group: 'orange',
    price: 180,
    mortgageValue: 90,
    houseCost: 100,
    rents: [14, 70, 200, 550, 750, 950],
  },
  {
    id: 19,
    name: 'New York Avenue',
    shortName: 'New York',
    kind: 'property',
    group: 'orange',
    price: 200,
    mortgageValue: 100,
    houseCost: 100,
    rents: [16, 80, 220, 600, 800, 1000],
  },
  {id: 20, name: 'Free Parking', shortName: 'Parking', kind: 'free_parking'},
  {
    id: 21,
    name: 'Kentucky Avenue',
    shortName: 'Kentucky',
    kind: 'property',
    group: 'red',
    price: 220,
    mortgageValue: 110,
    houseCost: 150,
    rents: [18, 90, 250, 700, 875, 1050],
  },
  {id: 22, name: 'Chance', shortName: 'Chance', kind: 'chance'},
  {
    id: 23,
    name: 'Indiana Avenue',
    shortName: 'Indiana',
    kind: 'property',
    group: 'red',
    price: 220,
    mortgageValue: 110,
    houseCost: 150,
    rents: [18, 90, 250, 700, 875, 1050],
  },
  {
    id: 24,
    name: 'Illinois Avenue',
    shortName: 'Illinois',
    kind: 'property',
    group: 'red',
    price: 240,
    mortgageValue: 120,
    houseCost: 150,
    rents: [20, 100, 300, 750, 925, 1100],
  },
  {
    id: 25,
    name: 'B. & O. Railroad',
    shortName: 'B. & O. RR',
    kind: 'railroad',
    group: 'railroad',
    price: 200,
    mortgageValue: 100,
  },
  {
    id: 26,
    name: 'Atlantic Avenue',
    shortName: 'Atlantic',
    kind: 'property',
    group: 'yellow',
    price: 260,
    mortgageValue: 130,
    houseCost: 150,
    rents: [22, 110, 330, 800, 975, 1150],
  },
  {
    id: 27,
    name: 'Ventnor Avenue',
    shortName: 'Ventnor',
    kind: 'property',
    group: 'yellow',
    price: 260,
    mortgageValue: 130,
    houseCost: 150,
    rents: [22, 110, 330, 800, 975, 1150],
  },
  {
    id: 28,
    name: 'Water Works',
    shortName: 'Water',
    kind: 'utility',
    group: 'utility',
    price: 150,
    mortgageValue: 75,
  },
  {
    id: 29,
    name: 'Marvin Gardens',
    shortName: 'Marvin Gdn',
    kind: 'property',
    group: 'yellow',
    price: 280,
    mortgageValue: 140,
    houseCost: 150,
    rents: [24, 120, 360, 850, 1025, 1200],
  },
  {id: 30, name: 'Go To Jail', shortName: 'Go To Jail', kind: 'go_to_jail'},
  {
    id: 31,
    name: 'Pacific Avenue',
    shortName: 'Pacific',
    kind: 'property',
    group: 'green',
    price: 300,
    mortgageValue: 150,
    houseCost: 200,
    rents: [26, 130, 390, 900, 1100, 1275],
  },
  {
    id: 32,
    name: 'North Carolina Avenue',
    shortName: 'N. Carolina',
    kind: 'property',
    group: 'green',
    price: 300,
    mortgageValue: 150,
    houseCost: 200,
    rents: [26, 130, 390, 900, 1100, 1275],
  },
  {id: 33, name: 'Community Chest', shortName: 'Chest', kind: 'community_chest'},
  {
    id: 34,
    name: 'Pennsylvania Avenue',
    shortName: 'Penn. Ave',
    kind: 'property',
    group: 'green',
    price: 320,
    mortgageValue: 160,
    houseCost: 200,
    rents: [28, 150, 450, 1000, 1200, 1400],
  },
  {
    id: 35,
    name: 'Short Line',
    shortName: 'Short Line',
    kind: 'railroad',
    group: 'railroad',
    price: 200,
    mortgageValue: 100,
  },
  {id: 36, name: 'Chance', shortName: 'Chance', kind: 'chance'},
  {
    id: 37,
    name: 'Park Place',
    shortName: 'Park Place',
    kind: 'property',
    group: 'dark_blue',
    price: 350,
    mortgageValue: 175,
    houseCost: 200,
    rents: [35, 175, 500, 1100, 1300, 1500],
  },
  {id: 38, name: 'Luxury Tax', shortName: 'Luxury Tax', kind: 'tax', taxAmount: 100},
  {
    id: 39,
    name: 'Boardwalk',
    shortName: 'Boardwalk',
    kind: 'property',
    group: 'dark_blue',
    price: 400,
    mortgageValue: 200,
    houseCost: 200,
    rents: [50, 200, 600, 1400, 1700, 2000],
  },
];

export const PURCHASABLE_SPACE_IDS: number[] = BOARD_SPACES.filter(
  (s) => s.kind === 'property' || s.kind === 'railroad' || s.kind === 'utility'
).map((s) => s.id);

export const CHANCE_CARDS: CardDef[] = [
  {
    id: 'ch_go',
    deck: 'chance',
    title: 'Advance to GO',
    text: 'Advance to GO. Collect $200.',
    effect: {type: 'advance_to', spaceId: 0, collectGo: true},
  },
  {
    id: 'ch_illinois',
    deck: 'chance',
    title: 'Illinois Avenue',
    text: 'Advance to Illinois Avenue. If you pass GO, collect $200.',
    effect: {type: 'advance_to', spaceId: 24, collectGo: true},
  },
  {
    id: 'ch_st_charles',
    deck: 'chance',
    title: 'St. Charles Place',
    text: 'Advance to St. Charles Place. If you pass GO, collect $200.',
    effect: {type: 'advance_to', spaceId: 11, collectGo: true},
  },
  {
    id: 'ch_utility',
    deck: 'chance',
    title: 'Nearest Utility',
    text: 'Advance token to the nearest Utility. If unowned, you may buy it. If owned, roll dice and pay owner 10× the total.',
    effect: {type: 'advance_nearest', target: 'utility'},
  },
  {
    id: 'ch_rr_1',
    deck: 'chance',
    title: 'Nearest Railroad',
    text: 'Advance to the nearest Railroad. If unowned, you may buy it. If owned, pay owner twice the rental.',
    effect: {type: 'advance_nearest', target: 'railroad'},
  },
  {
    id: 'ch_rr_2',
    deck: 'chance',
    title: 'Nearest Railroad',
    text: 'Advance to the nearest Railroad. If unowned, you may buy it. If owned, pay owner twice the rental.',
    effect: {type: 'advance_nearest', target: 'railroad'},
  },
  {
    id: 'ch_dividend',
    deck: 'chance',
    title: 'Bank Dividend',
    text: 'Bank pays you dividend of $50.',
    effect: {type: 'cash_bank', amount: 50},
  },
  {
    id: 'ch_goojf',
    deck: 'chance',
    title: 'Get Out of Jail Free',
    text: 'Get Out of Jail Free. Keep this card until needed or traded.',
    effect: {type: 'get_out_of_jail'},
  },
  {
    id: 'ch_back_3',
    deck: 'chance',
    title: 'Go Back 3 Spaces',
    text: 'Go back 3 spaces.',
    effect: {type: 'move_relative', delta: -3},
  },
  {
    id: 'ch_jail',
    deck: 'chance',
    title: 'Go to Jail',
    text: 'Go directly to Jail. Do not pass GO, do not collect $200.',
    effect: {type: 'go_to_jail'},
  },
  {
    id: 'ch_repairs',
    deck: 'chance',
    title: 'General Repairs',
    text: 'Make general repairs on all your property: pay $25 per house and $100 per hotel.',
    effect: {type: 'repairs', perHouse: 25, perHotel: 100},
  },
  {
    id: 'ch_speeding',
    deck: 'chance',
    title: 'Speeding Fine',
    text: 'Speeding fine: pay $15.',
    effect: {type: 'cash_bank', amount: -15},
  },
  {
    id: 'ch_reading',
    deck: 'chance',
    title: 'Reading Railroad',
    text: 'Take a trip to Reading Railroad. If you pass GO, collect $200.',
    effect: {type: 'advance_to', spaceId: 5, collectGo: true},
  },
  {
    id: 'ch_boardwalk',
    deck: 'chance',
    title: 'Boardwalk',
    text: 'Take a walk on the Boardwalk. Advance token to Boardwalk.',
    effect: {type: 'advance_to', spaceId: 39, collectGo: true},
  },
  {
    id: 'ch_chairman',
    deck: 'chance',
    title: 'Chairman of the Board',
    text: 'You have been elected Chairman of the Board. Pay each player $50.',
    effect: {type: 'pay_each_player', amount: 50},
  },
  {
    id: 'ch_loan',
    deck: 'chance',
    title: 'Building Loan Matures',
    text: 'Your building loan matures. Collect $150.',
    effect: {type: 'cash_bank', amount: 150},
  },
];

export const COMMUNITY_CHEST_CARDS: CardDef[] = [
  {
    id: 'cc_go',
    deck: 'community_chest',
    title: 'Advance to GO',
    text: 'Advance to GO. Collect $200.',
    effect: {type: 'advance_to', spaceId: 0, collectGo: true},
  },
  {
    id: 'cc_bank_error',
    deck: 'community_chest',
    title: 'Bank Error in Your Favor',
    text: 'Bank error in your favor. Collect $200.',
    effect: {type: 'cash_bank', amount: 200},
  },
  {
    id: 'cc_doctor',
    deck: 'community_chest',
    title: "Doctor's Fee",
    text: "Doctor's fee. Pay $50.",
    effect: {type: 'cash_bank', amount: -50},
  },
  {
    id: 'cc_stock',
    deck: 'community_chest',
    title: 'Sale of Stock',
    text: 'From sale of stock you get $50.',
    effect: {type: 'cash_bank', amount: 50},
  },
  {
    id: 'cc_goojf',
    deck: 'community_chest',
    title: 'Get Out of Jail Free',
    text: 'Get Out of Jail Free. Keep this card until needed or traded.',
    effect: {type: 'get_out_of_jail'},
  },
  {
    id: 'cc_jail',
    deck: 'community_chest',
    title: 'Go to Jail',
    text: 'Go directly to Jail. Do not pass GO, do not collect $200.',
    effect: {type: 'go_to_jail'},
  },
  {
    id: 'cc_holiday',
    deck: 'community_chest',
    title: 'Holiday Fund Matures',
    text: 'Holiday fund matures. Receive $100.',
    effect: {type: 'cash_bank', amount: 100},
  },
  {
    id: 'cc_tax_refund',
    deck: 'community_chest',
    title: 'Income Tax Refund',
    text: 'Income tax refund. Collect $20.',
    effect: {type: 'cash_bank', amount: 20},
  },
  {
    id: 'cc_birthday',
    deck: 'community_chest',
    title: 'It Is Your Birthday',
    text: 'It is your birthday. Collect $10 from every player.',
    effect: {type: 'collect_each_player', amount: 10},
  },
  {
    id: 'cc_insurance',
    deck: 'community_chest',
    title: 'Life Insurance Matures',
    text: 'Life insurance matures. Collect $100.',
    effect: {type: 'cash_bank', amount: 100},
  },
  {
    id: 'cc_hospital',
    deck: 'community_chest',
    title: 'Hospital Fees',
    text: 'Pay hospital fees of $100.',
    effect: {type: 'cash_bank', amount: -100},
  },
  {
    id: 'cc_school',
    deck: 'community_chest',
    title: 'School Fees',
    text: 'Pay school fees of $50.',
    effect: {type: 'cash_bank', amount: -50},
  },
  {
    id: 'cc_consultancy',
    deck: 'community_chest',
    title: 'Consultancy Fee',
    text: 'Receive $25 consultancy fee.',
    effect: {type: 'cash_bank', amount: 25},
  },
  {
    id: 'cc_repairs',
    deck: 'community_chest',
    title: 'Street Repairs',
    text: 'You are assessed for street repairs: pay $40 per house and $115 per hotel.',
    effect: {type: 'repairs', perHouse: 40, perHotel: 115},
  },
  {
    id: 'cc_beauty',
    deck: 'community_chest',
    title: 'Beauty Contest',
    text: 'You have won second prize in a beauty contest. Collect $10.',
    effect: {type: 'cash_bank', amount: 10},
  },
  {
    id: 'cc_inherit',
    deck: 'community_chest',
    title: 'Inheritance',
    text: 'You inherit $100.',
    effect: {type: 'cash_bank', amount: 100},
  },
];

export const ALL_CARDS_BY_ID: Record<string, CardDef> = Object.fromEntries(
  [...CHANCE_CARDS, ...COMMUNITY_CHEST_CARDS].map((card) => [card.id, card])
);

export const TOKEN_OPTIONS: Array<{id: TokenId; label: string}> = [
  {id: 'top_hat', label: 'Top Hat'},
  {id: 'dog', label: 'Scottie Dog'},
  {id: 'car', label: 'Race Car'},
  {id: 'ship', label: 'Battleship'},
  {id: 'thimble', label: 'Thimble'},
  {id: 'boot', label: 'Boot'},
];

export const PLAYER_COLORS: string[] = [
  '#B91C1C', // Ruby Crimson
  '#1D4ED8', // Royal Cobalt
  '#0F766E', // Deep Teal
  '#B45309', // Burnished Amber
  '#6D28D9', // Imperial Plum
  '#374151', // Charcoal Slate
];

export const DEFAULT_PLAYER_SETUP: PlayerSetupConfig[] = [
  {id: 'p1', name: 'Player 1', isBot: false, token: 'top_hat', color: PLAYER_COLORS[0]},
  {id: 'p2', name: 'Clara (CPU)', isBot: true, token: 'dog', color: PLAYER_COLORS[1]},
  {id: 'p3', name: 'Arthur (CPU)', isBot: true, token: 'car', color: PLAYER_COLORS[2]},
];

export function getSpaceGridCoords(spaceId: number): {row: number; col: number; side: 'bottom' | 'left' | 'top' | 'right' | 'corner'} {
  if (spaceId === 0) return {row: 11, col: 11, side: 'corner'};
  if (spaceId > 0 && spaceId < 10) return {row: 11, col: 11 - spaceId, side: 'bottom'};
  if (spaceId === 10) return {row: 11, col: 1, side: 'corner'};
  if (spaceId > 10 && spaceId < 20) return {row: 11 - (spaceId - 10), col: 1, side: 'left'};
  if (spaceId === 20) return {row: 1, col: 1, side: 'corner'};
  if (spaceId > 20 && spaceId < 30) return {row: 1, col: 1 + (spaceId - 20), side: 'top'};
  if (spaceId === 30) return {row: 1, col: 11, side: 'corner'};
  return {row: 1 + (spaceId - 30), col: 11, side: 'right'};
}

/**
 * Computes exact (x%, y%) center of a space on the 1.48fr / 9x1fr / 1.48fr board grid.
 * Used by the GPU-composited floating piece overlay layer.
 */
export function getSpaceCenterPercent(
  spaceId: number,
  inJail = false
): {x: number; y: number} {
  const TOTAL_FR = 11.96; // 1.48 + 9 + 1.48
  const trackCenter = (index1Based: number): number => {
    if (index1Based === 1) return 0.74;
    if (index1Based === 11) return 11.22;
    return 1.48 + (index1Based - 2) + 0.5;
  };

  const coords = getSpaceGridCoords(spaceId);
  let x = (trackCenter(coords.col) / TOTAL_FR) * 100;
  let y = (trackCenter(coords.row) / TOTAL_FR) * 100;

  // Separate "In Jail" inner cell from "Just Visiting" outer edge on corner 10
  if (spaceId === 10) {
    if (inJail) {
      x += 1.75;
      y -= 1.4;
    } else {
      x -= 2.1;
      y += 2.2;
    }
  }

  return {x, y};
}

/**
 * Returns the ordered sequence of intermediate + destination space IDs for step-by-step piece animation.
 */
export function getMovementPath(from: number, to: number, sentToJail: boolean): number[] {
  if (from === to) return [];
  if (sentToJail && to === 10) return [10];

  // Handle "Go Back 3 Spaces" Chance card cleanly
  if ((from - 3 + 40) % 40 === to) {
    return [(from - 1 + 40) % 40, (from - 2 + 40) % 40, to];
  }

  const steps: number[] = [];
  let cursor = from;
  for (let guard = 0; guard < 40 && cursor !== to; guard++) {
    cursor = (cursor + 1) % 40;
    steps.push(cursor);
  }
  return steps;
}
