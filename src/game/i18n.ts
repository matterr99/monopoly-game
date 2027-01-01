import {ALL_CARDS_BY_ID, BOARD_SPACES, COLOR_GROUP_META, TOKEN_OPTIONS} from './boardData';
import type {CardDef, ColorGroup, SpaceDef, TokenId} from './types';

export type Language = 'en' | 'es';

const LANG_STORAGE_KEY = 'monopoly_tabletop_lang_v1';

export function loadSavedLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'es') return saved;
    if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('es')) {
      return 'es';
    }
  } catch {
    // ignore
  }
  return 'en';
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore
  }
}

export const ES_SPACE_NAMES: Record<number, {name: string; shortName: string}> = {
  0: {name: 'SALIDA', shortName: 'SALIDA'},
  1: {name: 'Avenida Mediterráneo', shortName: 'Av. Medit.'},
  2: {name: 'Arca Comunal', shortName: 'Arca'},
  3: {name: 'Avenida Báltico', shortName: 'Av. Báltico'},
  4: {name: 'Impuesto sobre la Renta', shortName: 'Imp. Renta'},
  5: {name: 'Ferrocarril Reading', shortName: 'F.C. Reading'},
  6: {name: 'Avenida Oriental', shortName: 'Oriental'},
  7: {name: 'Suerte', shortName: 'Suerte'},
  8: {name: 'Avenida Vermont', shortName: 'Vermont'},
  9: {name: 'Avenida Connecticut', shortName: 'Connecticut'},
  10: {name: 'Cárcel / De Visita', shortName: 'Cárcel'},
  11: {name: 'Plaza San Carlos', shortName: 'San Carlos'},
  12: {name: 'Compañía de Electricidad', shortName: 'Electricidad'},
  13: {name: 'Avenida Estados', shortName: 'Av. Estados'},
  14: {name: 'Avenida Virginia', shortName: 'Virginia'},
  15: {name: 'Ferrocarril Pensilvania', shortName: 'F.C. Pensil.'},
  16: {name: 'Plaza Santiago', shortName: 'Santiago'},
  17: {name: 'Arca Comunal', shortName: 'Arca'},
  18: {name: 'Avenida Tennessee', shortName: 'Tennessee'},
  19: {name: 'Avenida Nueva York', shortName: 'Nueva York'},
  20: {name: 'Estacionamiento Gratis', shortName: 'Estacion.'},
  21: {name: 'Avenida Kentucky', shortName: 'Kentucky'},
  22: {name: 'Suerte', shortName: 'Suerte'},
  23: {name: 'Avenida Indiana', shortName: 'Indiana'},
  24: {name: 'Avenida Illinois', shortName: 'Illinois'},
  25: {name: 'Ferrocarril B. & O.', shortName: 'F.C. B. & O.'},
  26: {name: 'Avenida Atlántico', shortName: 'Atlántico'},
  27: {name: 'Avenida Ventnor', shortName: 'Ventnor'},
  28: {name: 'Compañía de Agua', shortName: 'Agua'},
  29: {name: 'Jardines Marvin', shortName: 'J. Marvin'},
  30: {name: 'Ve a la Cárcel', shortName: 'A la Cárcel'},
  31: {name: 'Avenida Pacífico', shortName: 'Pacífico'},
  32: {name: 'Avenida Carolina del Norte', shortName: 'C. del Norte'},
  33: {name: 'Arca Comunal', shortName: 'Arca'},
  34: {name: 'Avenida Pensilvania', shortName: 'Av. Pensil.'},
  35: {name: 'Ferrocarril Vía Corta', shortName: 'Vía Corta'},
  36: {name: 'Suerte', shortName: 'Suerte'},
  37: {name: 'Plaza Park', shortName: 'Plaza Park'},
  38: {name: 'Impuesto de Lujo', shortName: 'Imp. Lujo'},
  39: {name: 'Paseo Marítimo', shortName: 'Paseo Mar.'},
};

export const ES_GROUP_LABELS: Record<ColorGroup, string> = {
  brown: 'Marrón',
  light_blue: 'Celeste',
  pink: 'Magenta',
  orange: 'Naranja',
  red: 'Rojo',
  yellow: 'Amarillo',
  green: 'Verde',
  dark_blue: 'Azul Oscuro',
  railroad: 'Ferrocarril',
  utility: 'Servicio Público',
};

export const ES_TOKEN_LABELS: Record<TokenId, string> = {
  top_hat: 'Sombrero',
  dog: 'Perrito',
  car: 'Auto de Carreras',
  ship: 'Barco',
  thimble: 'Dedal',
  boot: 'Bota',
};

export const ES_CARDS: Record<string, {title: string; text: string}> = {
  ch_go: {title: 'Avanza hasta la SALIDA', text: 'Avanza hasta la SALIDA. Cobra $200.'},
  ch_illinois: {
    title: 'Avenida Illinois',
    text: 'Avanza hasta la Avenida Illinois. Si pasas por la SALIDA, cobra $200.',
  },
  ch_st_charles: {
    title: 'Plaza San Carlos',
    text: 'Avanza hasta la Plaza San Carlos. Si pasas por la SALIDA, cobra $200.',
  },
  ch_utility: {
    title: 'Servicio Público más cercano',
    text: 'Avanza al Servicio Público más cercano. Si no tiene dueño puedes comprarlo; si tiene dueño, tira los dados y paga 10× el total.',
  },
  ch_rr_1: {
    title: 'Ferrocarril más cercano',
    text: 'Avanza al Ferrocarril más cercano. Si no tiene dueño puedes comprarlo; si tiene dueño, paga el doble del alquiler.',
  },
  ch_rr_2: {
    title: 'Ferrocarril más cercano',
    text: 'Avanza al Ferrocarril más cercano. Si no tiene dueño puedes comprarlo; si tiene dueño, paga el doble del alquiler.',
  },
  ch_dividend: {title: 'Dividendo Bancario', text: 'El Banco te paga un dividendo de $50.'},
  ch_goojf: {
    title: 'Sal Gratis de la Cárcel',
    text: 'Sal gratis de la Cárcel. Guarda esta tarjeta hasta que la necesites o intercámbiala.',
  },
  ch_back_3: {title: 'Retrocede 3 Casillas', text: 'Retrocede 3 casillas.'},
  ch_jail: {
    title: 'Ve a la Cárcel',
    text: 'Ve directamente a la Cárcel. No pases por la SALIDA ni cobres $200.',
  },
  ch_repairs: {
    title: 'Reparaciones Generales',
    text: 'Haz reparaciones generales en tus propiedades: paga $25 por cada casa y $100 por cada hotel.',
  },
  ch_speeding: {title: 'Multa por Exceso de Velocidad', text: 'Multa de tránsito: paga $15.'},
  ch_reading: {
    title: 'Ferrocarril Reading',
    text: 'Haz un viaje al Ferrocarril Reading. Si pasas por la SALIDA, cobra $200.',
  },
  ch_boardwalk: {
    title: 'Paseo Marítimo',
    text: 'Da un paseo por el Paseo Marítimo. Avanza tu ficha hasta el Paseo Marítimo.',
  },
  ch_chairman: {
    title: 'Presidente de la Junta',
    text: 'Has sido elegido Presidente de la Junta. Paga $50 a cada jugador.',
  },
  ch_loan: {
    title: 'Vence tu Préstamo',
    text: 'Tu préstamo de construcción vence. Cobra $150.',
  },
  cc_go: {title: 'Avanza hasta la SALIDA', text: 'Avanza hasta la SALIDA. Cobra $200.'},
  cc_bank_error: {
    title: 'Error Bancario a tu Favor',
    text: 'Error bancario a tu favor. Cobra $200.',
  },
  cc_doctor: {title: 'Honorarios Médicos', text: 'Honorarios médicos. Paga $50.'},
  cc_stock: {title: 'Venta de Acciones', text: 'Por la venta de acciones recibes $50.'},
  cc_goojf: {
    title: 'Sal Gratis de la Cárcel',
    text: 'Sal gratis de la Cárcel. Guarda esta tarjeta hasta que la necesites o intercámbiala.',
  },
  cc_jail: {
    title: 'Ve a la Cárcel',
    text: 'Ve directamente a la Cárcel. No pases por la SALIDA ni cobres $200.',
  },
  cc_holiday: {title: 'Fondo de Vacaciones', text: 'Vence tu fondo de vacaciones. Recibe $100.'},
  cc_tax_refund: {
    title: 'Devolución de Impuestos',
    text: 'Devolución de impuestos. Cobra $20.',
  },
  cc_birthday: {
    title: 'Es tu Cumpleaños',
    text: '¡Es tu cumpleaños! Cobra $10 de cada jugador.',
  },
  cc_insurance: {title: 'Seguro de Vida', text: 'Vence tu seguro de vida. Cobra $100.'},
  cc_hospital: {title: 'Gastos de Hospital', text: 'Paga gastos de hospital por $100.'},
  cc_school: {title: 'Gastos Escolares', text: 'Paga gastos escolares por $50.'},
  cc_consultancy: {
    title: 'Honorarios de Consultoría',
    text: 'Recibe $25 por honorarios de consultoría.',
  },
  cc_repairs: {
    title: 'Reparación de Calles',
    text: 'Debes pagar por reparación de calles: $40 por cada casa y $115 por cada hotel.',
  },
  cc_beauty: {
    title: 'Concurso de Belleza',
    text: 'Ganaste el segundo premio en un concurso de belleza. Cobra $10.',
  },
  cc_inherit: {title: 'Herencia', text: 'Heredas $100.'},
};

export function getLocalizedSpace(spaceId: number, lang: Language): SpaceDef {
  const base = BOARD_SPACES[spaceId];
  if (lang === 'es' && ES_SPACE_NAMES[spaceId]) {
    return {
      ...base,
      name: ES_SPACE_NAMES[spaceId].name,
      shortName: ES_SPACE_NAMES[spaceId].shortName,
    };
  }
  return base;
}

export function getLocalizedGroupLabel(group: ColorGroup, lang: Language): string {
  return lang === 'es' ? ES_GROUP_LABELS[group] : COLOR_GROUP_META[group].label;
}

export function getLocalizedTokenLabel(token: TokenId, lang: Language): string {
  if (lang === 'es') return ES_TOKEN_LABELS[token];
  return TOKEN_OPTIONS.find((t) => t.id === token)?.label ?? token;
}

export function getLocalizedCard(card: CardDef, lang: Language): CardDef {
  if (lang === 'es' && ES_CARDS[card.id]) {
    return {
      ...card,
      title: ES_CARDS[card.id].title,
      text: ES_CARDS[card.id].text,
    };
  }
  return ALL_CARDS_BY_ID[card.id] ?? card;
}

export interface UIStrings {
  brand: string;
  undo: string;
  forward: string;
  nothingToUndo: string;
  noForwardStep: string;
  rules: string;
  newGame: string;
  soundOn: string;
  soundOff: string;
  switchLanguageLabel: string;
  switchLanguageAria: string;
  // Setup
  offlineReady: string;
  undoForwardHistory: string;
  localOrCpu: string;
  classicTabletopEdition: string;
  setupSubtitle: string;
  savedLocalMatch: string;
  resumeSavedMatch: string;
  offlineGithubNote: string;
  importSaveJson: string;
  emptyFileError: string;
  matchSetup: string;
  addPlayer: string;
  human: string;
  cpu: string;
  startingCash: string;
  freeParkingJackpot: string;
  freeParkingJackpotDesc: string;
  exactGoBonus: string;
  exactGoBonusDesc: string;
  startGame: string;
  clickToChangeToken: string;
  // Board & Center Console
  collectGo200: string;
  goLabel: string;
  inJailShort: string;
  justVisiting: string;
  freeParkingShort: string;
  restLabel: string;
  goToLabel: string;
  jailCaps: string;
  mortShort: string;
  communityChestTwoLine: [string, string];
  chanceLabel: string;
  turnLabel: string;
  housesLabel: string;
  hotelsLabel: string;
  tapSpaceHint: string;
  totalLabel: string;
  doublesLabel: string;
  rollingDice: string;
  readyToRoll: string;
  playerRollingDice: (name: string) => string;
  playerMovingThrough: (name: string, space: string) => string;
  winsExcl: string;
  matchComplete: string;
  cashLabel: string;
  netWorthLabel: string;
  playAgain: string;
  cpuPausedTitle: string;
  cpuPausedDesc: (name: string) => string;
  resumeCpu: string;
  stepForward: string;
  takingTurn: (name: string) => string;
  chanceCard: string;
  communityChest: string;
  applyCard: string;
  streetSummary: (base: number, full: number, house: number) => string;
  rrSummary: string;
  utilitySummary: string;
  buyFor: (price: number) => string;
  auction: string;
  liveAuction: string;
  highBid: string;
  openingBid: string;
  turnToBid: (name: string, cash: number) => string;
  bidAmount: (amt: number) => string;
  pass: string;
  debtResolutionTitle: string;
  debtOwes: (debtor: string, amount: number, creditor: string, reason: string) => string;
  debtCashSummary: (cash: number, maxLiq: number) => string;
  debtRaiseHint: string;
  payAmount: (amt: number) => string;
  declareBankruptcy: string;
  incomingTrade: string;
  reviewProposal: (to: string, from: string) => string;
  playerGives: (name: string) => string;
  jailFreeCardCount: (n: number) => string;
  acceptTrade: string;
  decline: string;
  rollForDoubles: (attempt: number) => string;
  rollDoublesBonus: string;
  rollDice: string;
  pay50Bail: string;
  useJailFreeCard: string;
  endTurn: string;
  proposeTrade: string;
  theBank: string;
  otherPlayers: string;
  // Sidebar
  players: string;
  activeCount: (count: number, turn: number) => string;
  bankrupt: string;
  currentTurn: string;
  deedsCount: (n: number) => string;
  inJail: string;
  jailFreeShort: (n: number) => string;
  netShort: string;
  tabPortfolio: string;
  tabHistory: (curr: number, total: number) => string;
  tabOffline: string;
  playerDeeds: (name: string) => string;
  backToActive: string;
  trade: string;
  noPropertiesYet: (name: string) => string;
  mortgaged: string;
  hotel: string;
  fullSet: string;
  plusHouse: string;
  sellShort: string;
  unmortgage: string;
  mortgage: string;
  tapStepToJump: string;
  stepOf: (curr: number, total: number) => string;
  currentStep: string;
  forwardStep: string;
  localOfflineStorage: string;
  offlineStorageDesc: (count: number) => string;
  exportSaveJson: string;
  importSaveImported: string;
  newGameSetup: string;
  // Title Deed Modal
  titleDeedSuffix: string;
  boardSpace: string;
  owner: string;
  unownedBank: string;
  rentSiteOnly: string;
  rentFullSet: string;
  activeParen: string;
  withNHouses: (n: number) => string;
  withHotel: string;
  rrOwned: (n: number) => string;
  utilRule1: string;
  utilRule2: string;
  purchasePrice: string;
  houseHotelCost: string;
  eachSuffix: string;
  mortgageValue: string;
  unmortgageCost: string;
  buildHotelBtn: (cost: number) => string;
  buildHouseBtn: (cost: number) => string;
  sellRefundBtn: (refund: number) => string;
  unmortgageForBtn: (cost: number) => string;
  mortgageForBtn: (val: number) => string;
  spaceDescGo: string;
  spaceDescJail: string;
  spaceDescFreeParkingPot: (pot: number) => string;
  spaceDescFreeParkingClassic: string;
  spaceDescGoToJail: string;
  spaceDescTax: (amt: number) => string;
  spaceDescChance: string;
  spaceDescChest: string;
  // Trade Modal
  tradeWith: string;
  cashOffered: string;
  cashRequested: string;
  jailFreeCardsOwned: (n: number) => string;
  properties: string;
  noPropertiesOwned: string;
  botEvalImmediate: (name: string) => string;
  humanEvalPrompt: (name: string) => string;
  cancel: string;
  sendProposal: string;
  // Rules Modal
  rulesTitle: string;
  rulesUndoTitle: string;
  rulesUndoBody: string;
  rulesCoreTitle: string;
  rulesBullets: string[];
  rulesOfflineTitle: string;
  rulesOfflineBody: string;
  close: string;
  // PWA & Toasts
  installApp: string;
  installOnIOS: string;
  iosGuideTitle: string;
  iosStep1: string;
  iosStep2: string;
  gotIt: string;
  offlineBannerText: string;
  toastExported: string;
  toastInvalidSave: string;
  toastLoaded: string;
  toastRestored: string;
}

const EN_STRINGS: UIStrings = {
  brand: 'Monopoly',
  undo: 'Undo',
  forward: 'Forward',
  nothingToUndo: 'Nothing to undo',
  noForwardStep: 'No forward step',
  rules: 'Rules',
  newGame: 'New Game',
  soundOn: 'Sound On',
  soundOff: 'Sound Off',
  switchLanguageLabel: 'Español',
  switchLanguageAria: 'Switch language to Spanish',
  offlineReady: 'Offline Ready',
  undoForwardHistory: 'Undo & Forward History',
  localOrCpu: 'Local Pass & Play or CPU',
  classicTabletopEdition: 'Classic Tabletop Edition',
  setupSubtitle:
    'Play locally with friends or offline CPU opponents. Every roll, auction, trade, and building upgrade is tracked so you can step Undo or Forward at any time.',
  savedLocalMatch: 'Saved Local Match',
  resumeSavedMatch: 'Resume Saved Match',
  offlineGithubNote:
    'Works 100% offline in your browser, optimized for touch screens & iPad, and deploys cleanly to GitHub Pages.',
  importSaveJson: 'Import Save File (.json)',
  emptyFileError: 'Selected file was empty.',
  matchSetup: 'Match Setup',
  addPlayer: 'Add Player',
  human: 'Human',
  cpu: 'CPU',
  startingCash: 'Starting Cash',
  freeParkingJackpot: 'Free Parking Jackpot',
  freeParkingJackpotDesc:
    'Taxes and fines collect in the center pot until someone lands on Free Parking.',
  exactGoBonus: 'Exact GO Landing Bonus (+$200)',
  exactGoBonusDesc: 'Collect $400 total instead of $200 when landing directly on GO.',
  startGame: 'Start Game',
  clickToChangeToken: 'Tap to change token',
  collectGo200: 'Collect $200',
  goLabel: 'GO',
  inJailShort: 'IN JAIL',
  justVisiting: 'Just Visiting',
  freeParkingShort: 'Free Parking',
  restLabel: 'Rest',
  goToLabel: 'Go To',
  jailCaps: 'JAIL',
  mortShort: 'MORT',
  communityChestTwoLine: ['Community', 'Chest'],
  chanceLabel: 'Chance',
  turnLabel: 'Turn',
  housesLabel: 'Houses',
  hotelsLabel: 'Hotels',
  tapSpaceHint: 'Tap any space on the board to inspect its Title Deed or manage buildings.',
  totalLabel: 'Total',
  doublesLabel: 'Doubles',
  rollingDice: 'Rolling dice...',
  readyToRoll: 'Ready to roll',
  playerRollingDice: (name) => `${name} is rolling the dice...`,
  playerMovingThrough: (name, space) => `${name} moving through ${space}`,
  winsExcl: 'Wins!',
  matchComplete: 'Match Complete',
  cashLabel: 'Cash',
  netWorthLabel: 'Net Worth',
  playAgain: 'Play Again',
  cpuPausedTitle: 'CPU Auto-Play Paused (History Mode)',
  cpuPausedDesc: (name) =>
    `Viewing ${name}'s turn. Step Forward through recorded history or resume live CPU play.`,
  resumeCpu: 'Resume CPU',
  stepForward: 'Step Forward',
  takingTurn: (name) => `${name} is taking a turn...`,
  chanceCard: 'Chance Card',
  communityChest: 'Community Chest',
  applyCard: 'Apply Card',
  streetSummary: (base, full, house) =>
    `Base rent $${base} · Full set $${full} · House $${house}`,
  rrSummary: 'Rent $25 / $50 / $100 / $200 based on Railroads owned',
  utilitySummary: 'Rent 4× dice roll (10× if both Utilities owned)',
  buyFor: (price) => `Buy for $${price}`,
  auction: 'Auction',
  liveAuction: 'Live Auction',
  highBid: 'High Bid:',
  openingBid: '(Opening)',
  turnToBid: (name, cash) => `${name}'s turn to bid (Cash $${cash})`,
  bidAmount: (amt) => `Bid $${amt}`,
  pass: 'Pass',
  debtResolutionTitle: 'Debt Resolution Required',
  debtOwes: (debtor, amount, creditor, reason) =>
    `${debtor} owes $${amount} to ${creditor} (${reason}).`,
  debtCashSummary: (cash, maxLiq) => `Cash on hand: $${cash} · Max liquidatable: $${maxLiq}`,
  debtRaiseHint:
    'Sell houses or mortgage properties in the Portfolio tab (or tap your spaces on the board) to raise funds.',
  payAmount: (amt) => `Pay $${amt}`,
  declareBankruptcy: 'Declare Bankruptcy',
  incomingTrade: 'Incoming Trade Offer',
  reviewProposal: (to, from) => `${to}, review ${from}'s proposal:`,
  playerGives: (name) => `${name} gives`,
  jailFreeCardCount: (n) => `${n}× Jail Free Card`,
  acceptTrade: 'Accept Trade',
  decline: 'Decline',
  rollForDoubles: (attempt) => `Roll for Doubles (${attempt}/3)`,
  rollDoublesBonus: 'Roll Doubles Bonus',
  rollDice: 'Roll Dice',
  pay50Bail: 'Pay $50 Bail',
  useJailFreeCard: 'Use Jail Free Card',
  endTurn: 'End Turn',
  proposeTrade: 'Propose Trade',
  theBank: 'the Bank',
  otherPlayers: 'other players',
  players: 'Players',
  activeCount: (count, turn) => `${count} Active · Turn ${turn}`,
  bankrupt: 'Bankrupt',
  currentTurn: 'Current Turn',
  deedsCount: (n) => `${n} deeds`,
  inJail: 'In Jail',
  jailFreeShort: (n) => `${n} Jail Free`,
  netShort: 'Net',
  tabPortfolio: 'Portfolio',
  tabHistory: (curr, total) => `History (${curr}/${total})`,
  tabOffline: 'Offline & Save',
  playerDeeds: (name) => `${name}'s Deeds`,
  backToActive: 'Back to active',
  trade: 'Trade',
  noPropertiesYet: (name) => `${name} does not own any properties yet.`,
  mortgaged: 'Mortgaged',
  hotel: 'Hotel',
  fullSet: 'Full Set',
  plusHouse: '+House',
  sellShort: '-Sell',
  unmortgage: 'Unmortgage',
  mortgage: 'Mortgage',
  tapStepToJump: 'Tap any step to jump',
  stepOf: (curr, total) => `Step ${curr} of ${total}`,
  currentStep: 'Current',
  forwardStep: 'Forward',
  localOfflineStorage: 'Local Offline Storage',
  offlineStorageDesc: (count) =>
    `Your match and all ${count} Undo/Forward steps are saved automatically in this browser. No internet connection or account is required.`,
  exportSaveJson: 'Export Match Save (.json)',
  importSaveImported: 'Save file imported.',
  newGameSetup: 'New Game Setup',
  titleDeedSuffix: 'Title Deed',
  boardSpace: 'Board Space',
  owner: 'Owner',
  unownedBank: 'Unowned · Bank',
  rentSiteOnly: 'Rent (Site only)',
  rentFullSet: 'Rent with Color Set',
  activeParen: '(Active)',
  withNHouses: (n) => `With ${n} House${n > 1 ? 's' : ''}`,
  withHotel: 'With Hotel',
  rrOwned: (n) => `${n} Railroad${n > 1 ? 's' : ''} owned`,
  utilRule1: 'If 1 Utility is owned, rent is 4× amount shown on dice.',
  utilRule2: 'If both Utilities are owned, rent is 10× amount shown on dice.',
  purchasePrice: 'Purchase Price',
  houseHotelCost: 'House / Hotel Cost',
  eachSuffix: 'each',
  mortgageValue: 'Mortgage Value',
  unmortgageCost: 'Unmortgage Cost (+10%)',
  buildHotelBtn: (cost) => `Build Hotel ($${cost})`,
  buildHouseBtn: (cost) => `Build ($${cost})`,
  sellRefundBtn: (refund) => `Sell (+$${refund})`,
  unmortgageForBtn: (cost) => `Unmortgage for $${cost}`,
  mortgageForBtn: (val) => `Mortgage for +$${val}`,
  spaceDescGo: 'Collect $200 salary every time you pass or land on GO.',
  spaceDescJail:
    'Land here normally to visit. If sent to Jail, roll doubles, pay $50 bail, or play a Get Out of Jail Free card.',
  spaceDescFreeParkingPot: (pot) =>
    `House Rule Active: Current jackpot is $${pot.toLocaleString()}.`,
  spaceDescFreeParkingClassic: 'Classic Rules: A safe resting space with no penalty or bonus.',
  spaceDescGoToJail:
    'Move directly to Jail without passing GO or collecting $200. Ends your turn immediately.',
  spaceDescTax: (amt) => `Pay $${amt} to the Bank when landing on this space.`,
  spaceDescChance: 'Draw the top card from the Chance deck and follow its instructions.',
  spaceDescChest: 'Draw the top card from the Community Chest deck and follow its instructions.',
  tradeWith: 'Trade with:',
  cashOffered: 'Cash Offered ($)',
  cashRequested: 'Cash Requested ($)',
  jailFreeCardsOwned: (n) => `Get Out of Jail Free Cards (${n})`,
  properties: 'Properties',
  noPropertiesOwned: 'No properties owned.',
  botEvalImmediate: (name) => `${name} will evaluate this offer immediately.`,
  humanEvalPrompt: (name) => `${name} will be prompted to Accept or Decline.`,
  cancel: 'Cancel',
  sendProposal: 'Send Proposal',
  rulesTitle: 'Rules & Shortcuts',
  rulesUndoTitle: 'Undo & Forward History',
  rulesUndoBody:
    'Every roll, purchase, auction bid, card, trade, and building change is saved as an immutable step. Use Undo and Forward in the top bar—or tap any entry in the History tab—to move backward or forward through the match. Shortcuts: Ctrl/Cmd+Z for Undo and Ctrl/Cmd+Y for Forward.',
  rulesCoreTitle: 'Core Monopoly Rules',
  rulesBullets: [
    'Collect $200 each time you pass or land on GO.',
    'Rolling doubles grants an extra roll, but 3 consecutive doubles send you straight to Jail.',
    'Declining an unowned property sends it to an open Auction starting at $10.',
    'Own all streets in a color set (unmortgaged) to charge double base rent and build houses evenly up to a Hotel (Bank supply: 32 houses, 12 hotels).',
    'If you cannot afford a payment, sell buildings at half price or mortgage properties during Debt Resolution before declaring bankruptcy.',
  ],
  rulesOfflineTitle: 'Offline, Touch & GitHub Pages',
  rulesOfflineBody:
    'Your current match and full Undo/Forward timeline are saved automatically in your browser with zero network dependencies. Designed for desktop, iPad, and touch screens, and ready for GitHub Pages.',
  close: 'Close',
  installApp: 'Install App',
  installOnIOS: 'Install on iPad / iPhone',
  iosGuideTitle: 'Install on iPad or iPhone',
  iosStep1: '1. Tap the Share icon in Safari’s toolbar.',
  iosStep2: '2. Scroll down and tap Add to Home Screen to play fullscreen offline anytime.',
  gotIt: 'Got it',
  offlineBannerText: 'Offline Mode — Playing locally with cached assets',
  toastExported: 'Match save exported.',
  toastInvalidSave: 'Invalid Monopoly save file.',
  toastLoaded: 'Match save loaded.',
  toastRestored: 'Saved match automatically restored.',
};

const ES_STRINGS: UIStrings = {
  brand: 'Monopoly',
  undo: 'Deshacer',
  forward: 'Adelantar',
  nothingToUndo: 'Nada que deshacer',
  noForwardStep: 'Sin paso siguiente',
  rules: 'Reglas',
  newGame: 'Nueva Partida',
  soundOn: 'Sonido activado',
  soundOff: 'Sonido silenciado',
  switchLanguageLabel: 'English',
  switchLanguageAria: 'Cambiar idioma a inglés',
  offlineReady: 'Funciona sin internet',
  undoForwardHistory: 'Historial Deshacer y Adelantar',
  localOrCpu: 'Local o contra CPU',
  classicTabletopEdition: 'Edición Clásica de Mesa',
  setupSubtitle:
    'Juega localmente con amigos o contra oponentes CPU sin conexión. Cada tirada, subasta, intercambio y construcción se guarda para Deshacer o Adelantar en cualquier momento.',
  savedLocalMatch: 'Partida Local Guardada',
  resumeSavedMatch: 'Reanudar Partida Guardada',
  offlineGithubNote:
    'Funciona 100% sin conexión en tu navegador, optimizado para pantallas táctiles e iPad, y listo para GitHub Pages.',
  importSaveJson: 'Importar Partida (.json)',
  emptyFileError: 'El archivo seleccionado está vacío.',
  matchSetup: 'Configurar Partida',
  addPlayer: 'Agregar Jugador',
  human: 'Humano',
  cpu: 'CPU',
  startingCash: 'Dinero Inicial',
  freeParkingJackpot: 'Pozo en Estacionamiento Gratis',
  freeParkingJackpotDesc:
    'Los impuestos y multas se acumulan en el centro hasta que alguien caiga en Estacionamiento Gratis.',
  exactGoBonus: 'Bono exacto en SALIDA (+$200)',
  exactGoBonusDesc: 'Cobra $400 en total en vez de $200 al caer exactamente en la SALIDA.',
  startGame: 'Iniciar Partida',
  clickToChangeToken: 'Toca para cambiar ficha',
  collectGo200: 'Cobra $200',
  goLabel: 'SALIDA',
  inJailShort: 'CÁRCEL',
  justVisiting: 'De Visita',
  freeParkingShort: 'Estacion. Gratis',
  restLabel: 'Descanso',
  goToLabel: 'Ve a la',
  jailCaps: 'CÁRCEL',
  mortShort: 'HIPOT.',
  communityChestTwoLine: ['Arca', 'Comunal'],
  chanceLabel: 'Suerte',
  turnLabel: 'Turno',
  housesLabel: 'Casas',
  hotelsLabel: 'Hoteles',
  tapSpaceHint: 'Toca cualquier casilla del tablero para ver su escritura o construir.',
  totalLabel: 'Total',
  doublesLabel: 'Dobles',
  rollingDice: 'Tirando dados...',
  readyToRoll: 'Listo para tirar',
  playerRollingDice: (name) => `${name} está tirando los dados...`,
  playerMovingThrough: (name, space) => `${name} avanza por ${space}`,
  winsExcl: '¡Gana!',
  matchComplete: 'Partida Terminada',
  cashLabel: 'Efectivo',
  netWorthLabel: 'Patrimonio',
  playAgain: 'Jugar de Nuevo',
  cpuPausedTitle: 'CPU en Pausa (Modo Historial)',
  cpuPausedDesc: (name) =>
    `Viendo el turno de ${name}. Usa Adelantar para recorrer el historial o reanuda la CPU.`,
  resumeCpu: 'Reanudar CPU',
  stepForward: 'Adelantar',
  takingTurn: (name) => `${name} está jugando su turno...`,
  chanceCard: 'Tarjeta de Suerte',
  communityChest: 'Arca Comunal',
  applyCard: 'Aplicar Tarjeta',
  streetSummary: (base, full, house) =>
    `Alquiler base $${base} · Grupo completo $${full} · Casa $${house}`,
  rrSummary: 'Alquiler $25 / $50 / $100 / $200 según Ferrocarriles propios',
  utilitySummary: 'Alquiler 4× dados (10× si tienes ambos Servicios)',
  buyFor: (price) => `Comprar por $${price}`,
  auction: 'Subastar',
  liveAuction: 'Subasta en Vivo',
  highBid: 'Puja máxima:',
  openingBid: '(Inicial)',
  turnToBid: (name, cash) => `Turno de puja de ${name} (Efectivo $${cash})`,
  bidAmount: (amt) => `Pujar $${amt}`,
  pass: 'Pasar',
  debtResolutionTitle: 'Resolución de Deuda',
  debtOwes: (debtor, amount, creditor, reason) =>
    `${debtor} debe $${amount} ${creditor === 'el Banco' ? 'al Banco' : `a ${creditor}`} (${reason}).`,
  debtCashSummary: (cash, maxLiq) => `Efectivo: $${cash} · Máx. liquidable: $${maxLiq}`,
  debtRaiseHint:
    'Vende casas o hipoteca propiedades en la pestaña Propiedades (o toca tus casillas en el tablero) para reunir fondos.',
  payAmount: (amt) => `Pagar $${amt}`,
  declareBankruptcy: 'Declararse en Bancarrota',
  incomingTrade: 'Oferta de Intercambio',
  reviewProposal: (to, from) => `${to}, revisa la propuesta de ${from}:`,
  playerGives: (name) => `${name} entrega`,
  jailFreeCardCount: (n) => `${n}× Sal Gratis de la Cárcel`,
  acceptTrade: 'Aceptar Trato',
  decline: 'Rechazar',
  rollForDoubles: (attempt) => `Tirar por Dobles (${attempt}/3)`,
  rollDoublesBonus: 'Tirada Extra (Dobles)',
  rollDice: 'Tirar Dados',
  pay50Bail: 'Pagar $50 Fianza',
  useJailFreeCard: 'Usar Sal Gratis',
  endTurn: 'Terminar Turno',
  proposeTrade: 'Proponer Trato',
  theBank: 'el Banco',
  otherPlayers: 'otros jugadores',
  players: 'Jugadores',
  activeCount: (count, turn) => `${count} Activos · Turno ${turn}`,
  bankrupt: 'Bancarrota',
  currentTurn: 'Turno Actual',
  deedsCount: (n) => `${n} títulos`,
  inJail: 'En la Cárcel',
  jailFreeShort: (n) => `${n} Sal Gratis`,
  netShort: 'Total',
  tabPortfolio: 'Propiedades',
  tabHistory: (curr, total) => `Historial (${curr}/${total})`,
  tabOffline: 'Guardar / App',
  playerDeeds: (name) => `Títulos de ${name}`,
  backToActive: 'Ver turno actual',
  trade: 'Negociar',
  noPropertiesYet: (name) => `${name} aún no tiene propiedades.`,
  mortgaged: 'Hipotecada',
  hotel: 'Hotel',
  fullSet: 'Grupo Completo',
  plusHouse: '+Casa',
  sellShort: '-Vender',
  unmortgage: 'Deshipotecar',
  mortgage: 'Hipotecar',
  tapStepToJump: 'Toca cualquier paso para ir',
  stepOf: (curr, total) => `Paso ${curr} de ${total}`,
  currentStep: 'Actual',
  forwardStep: 'Siguiente',
  localOfflineStorage: 'Guardado Local sin Conexión',
  offlineStorageDesc: (count) =>
    `Tu partida y los ${count} pasos de Deshacer/Adelantar se guardan automáticamente en este navegador. No necesitas internet ni cuenta.`,
  exportSaveJson: 'Exportar Partida (.json)',
  importSaveImported: 'Archivo de partida importado.',
  newGameSetup: 'Nueva Configuración',
  titleDeedSuffix: 'Escritura',
  boardSpace: 'Casilla del Tablero',
  owner: 'Propietario',
  unownedBank: 'Sin dueño · Banco',
  rentSiteOnly: 'Alquiler (solo terreno)',
  rentFullSet: 'Alquiler con grupo de color',
  activeParen: '(Activo)',
  withNHouses: (n) => `Con ${n} Casa${n > 1 ? 's' : ''}`,
  withHotel: 'Con Hotel',
  rrOwned: (n) => `${n} Ferrocarril${n > 1 ? 'es' : ''}`,
  utilRule1: 'Con 1 Servicio Público, el alquiler es 4× el resultado de los dados.',
  utilRule2: 'Con ambos Servicios Públicos, el alquiler es 10× el resultado de los dados.',
  purchasePrice: 'Precio de Compra',
  houseHotelCost: 'Costo de Casa / Hotel',
  eachSuffix: 'c/u',
  mortgageValue: 'Valor de Hipoteca',
  unmortgageCost: 'Deshipotecar (+10%)',
  buildHotelBtn: (cost) => `Construir Hotel ($${cost})`,
  buildHouseBtn: (cost) => `Construir ($${cost})`,
  sellRefundBtn: (refund) => `Vender (+$${refund})`,
  unmortgageForBtn: (cost) => `Deshipotecar por $${cost}`,
  mortgageForBtn: (val) => `Hipotecar por +$${val}`,
  spaceDescGo: 'Cobra $200 cada vez que pases o caigas en la SALIDA.',
  spaceDescJail:
    'Si caes aquí estás solo de visita. Si te envían a la Cárcel, tira dobles, paga $50 o usa una tarjeta Sal Gratis.',
  spaceDescFreeParkingPot: (pot) =>
    `Regla activa: El pozo acumulado es de $${pot.toLocaleString()}.`,
  spaceDescFreeParkingClassic: 'Regla clásica: Casilla de descanso sin multa ni premio.',
  spaceDescGoToJail:
    'Ve directo a la Cárcel sin pasar por la SALIDA ni cobrar $200. Tu turno termina de inmediato.',
  spaceDescTax: (amt) => `Paga $${amt} al Banco al caer en esta casilla.`,
  spaceDescChance: 'Toma la tarjeta superior de Suerte y sigue sus instrucciones.',
  spaceDescChest: 'Toma la tarjeta superior de Arca Comunal y sigue sus instrucciones.',
  tradeWith: 'Negociar con:',
  cashOffered: 'Efectivo Ofrecido ($)',
  cashRequested: 'Efectivo Solicitado ($)',
  jailFreeCardsOwned: (n) => `Tarjetas Sal Gratis de la Cárcel (${n})`,
  properties: 'Propiedades',
  noPropertiesOwned: 'Sin propiedades.',
  botEvalImmediate: (name) => `${name} evaluará esta oferta de inmediato.`,
  humanEvalPrompt: (name) => `${name} podrá Aceptar o Rechazar la oferta.`,
  cancel: 'Cancelar',
  sendProposal: 'Enviar Propuesta',
  rulesTitle: 'Reglas y Atajos',
  rulesUndoTitle: 'Historial Deshacer y Adelantar',
  rulesUndoBody:
    'Cada tirada, compra, subasta, tarjeta, trato y construcción se guarda como un paso. Usa Deshacer y Adelantar en la barra superior—o toca cualquier paso en Historial—para retroceder o avanzar en la partida. Atajos: Ctrl/Cmd+Z (Deshacer) y Ctrl/Cmd+Y (Adelantar).',
  rulesCoreTitle: 'Reglas Principales',
  rulesBullets: [
    'Cobra $200 cada vez que pases o caigas en la SALIDA.',
    'Sacar dobles otorga una tirada extra, pero 3 dobles seguidos te envían directo a la Cárcel.',
    'Si decides no comprar una propiedad libre, pasa a una Subasta abierta desde $10.',
    'Posee todas las calles de un color (sin hipotecas) para cobrar doble alquiler y construir casas de forma pareja hasta un Hotel (Banco: 32 casas, 12 hoteles).',
    'Si no te alcanza para pagar, vende casas a mitad de precio o hipoteca propiedades en Resolución de Deuda antes de declararte en bancarrota.',
  ],
  rulesOfflineTitle: 'Sin Conexión, iPad y GitHub Pages',
  rulesOfflineBody:
    'Tu partida y todo el historial se guardan automáticamente en tu navegador sin necesidad de internet. Optimizado para computadora, iPad y pantallas táctiles, y listo para GitHub Pages.',
  close: 'Cerrar',
  installApp: 'Instalar App',
  installOnIOS: 'Instalar en iPad / iPhone',
  iosGuideTitle: 'Instalar en iPad o iPhone',
  iosStep1: '1. Toca el botón Compartir en la barra de Safari.',
  iosStep2: '2. Baja y toca Agregar a pantalla de inicio para jugar sin conexión en pantalla completa.',
  gotIt: 'Entendido',
  offlineBannerText: 'Modo Sin Conexión — Jugando localmente con datos guardados',
  toastExported: 'Partida exportada.',
  toastInvalidSave: 'Archivo de partida no válido.',
  toastLoaded: 'Partida cargada.',
  toastRestored: 'Partida guardada restaurada automáticamente.',
};

export function getUIStrings(lang: Language): UIStrings {
  return lang === 'es' ? ES_STRINGS : EN_STRINGS;
}

export function translateEngineReason(reason: string | undefined, lang: Language): string | undefined {
  if (!reason || lang === 'en') return reason;
  const map: Record<string, string> = {
    'Can only build during your turn': 'Solo puedes construir en tu turno',
    'Only the active player can build': 'Solo el jugador activo puede construir',
    'Only streets can hold houses or hotels': 'Solo las calles pueden tener casas u hoteles',
    'You do not own this property': 'No eres dueño de esta propiedad',
    'Must own full color set to build': 'Debes tener todo el grupo de color para construir',
    'Unmortgage all properties in this set first': 'Deshipoteca todo el grupo primero',
    'Already has a hotel': 'Ya tiene un hotel',
    'Must build evenly across the color set': 'Debes construir de forma pareja en el grupo',
    'No hotels left in the Bank': 'No quedan hoteles en el Banco',
    'No houses left in the Bank': 'No quedan casas en el Banco',
    'Cannot sell right now': 'No puedes vender en este momento',
    'No buildings on this space': 'No hay edificios en esta casilla',
    'No buildings to sell': 'No hay edificios para vender',
    'Must sell buildings evenly across the color set': 'Debes vender de forma pareja en el grupo',
    'Cannot mortgage right now': 'No puedes hipotecar en este momento',
    'Cannot be mortgaged': 'No se puede hipotecar',
    'Already mortgaged': 'Ya está hipotecada',
    'Sell all buildings in this color set first': 'Vende primero todos los edificios del grupo',
    'Can only unmortgage during your turn': 'Solo puedes deshipotecar en tu turno',
    'Only the active player can unmortgage': 'Solo el jugador activo puede deshipotecar',
    'Property is not mortgaged': 'La propiedad no está hipotecada',
    'Can only trade during your turn': 'Solo puedes negociar en tu turno',
    'Invalid trade players': 'Jugadores de intercambio no válidos',
    'Cash amounts cannot be negative': 'Los montos no pueden ser negativos',
    'Not enough Jail Free cards offered': 'No tienes suficientes tarjetas Sal Gratis',
    'Not enough Jail Free cards requested': 'El jugador no tiene suficientes tarjetas Sal Gratis',
    'Add cash, properties, or cards to trade': 'Agrega dinero, propiedades o tarjetas para negociar',
  };
  if (map[reason]) return map[reason];
  if (reason.startsWith('Need $') && reason.endsWith(' to build')) {
    const amt = reason.slice(6, -9);
    return `Necesitas $${amt} para construir`;
  }
  if (reason.startsWith('Need $') && reason.endsWith(' to unmortgage')) {
    const amt = reason.slice(6, -14);
    return `Necesitas $${amt} para deshipotecar`;
  }
  if (reason.includes('does not have $')) {
    return reason.replace('does not have $', 'no tiene $');
  }
  if (reason.includes('cannot be traded')) {
    return 'No se puede intercambiar una propiedad de un grupo con edificios';
  }
  return reason;
}

const SPACE_NAME_REPLACEMENTS: Array<[string, string]> = (() => {
  const pairs: Array<[string, string]> = [];
  for (const space of BOARD_SPACES) {
    if (space.id === 0) continue; // Handle standalone 'GO' via word-boundary regex so names like DIEGO/HUGO never corrupt
    const es = ES_SPACE_NAMES[space.id];
    if (!es) continue;
    if (space.name !== es.name) pairs.push([space.name, es.name]);
    if (space.shortName !== es.shortName && space.shortName !== space.name) {
      pairs.push([space.shortName, es.shortName]);
    }
  }
  // Sort longest first so partial matches never break full names
  pairs.sort((a, b) => b[0].length - a[0].length);
  return pairs;
})();

const CARD_TITLE_REPLACEMENTS: Array<[string, string]> = (() => {
  const pairs: Array<[string, string]> = [];
  for (const [id, card] of Object.entries(ALL_CARDS_BY_ID)) {
    const es = ES_CARDS[id];
    if (es && card.title !== es.title) {
      pairs.push([card.title, es.title]);
    }
  }
  pairs.sort((a, b) => b[0].length - a[0].length);
  return pairs;
})();

export function localizeDynamicText(text: string, lang: Language): string {
  if (lang === 'en' || !text) return text;
  if (text === 'Game started') return 'Partida iniciada';

  let out = text;

  const phraseReplacements: Array<[RegExp, string]> = [
    [/^(.+?)'s turn — Roll the dice to begin\.$/, 'Turno de $1 — Tira los dados para empezar.'],
    [/^(.+?)'s turn — Roll the dice\.$/, 'Turno de $1 — Tira los dados.'],
    [
      /^(.+?)'s turn \(In Jail — pay \$50, use card, or roll for doubles\)\.$/,
      'Turno de $1 (En la Cárcel — paga $50, usa tarjeta o tira por dobles).',
    ],
    [/^(.+?) ended turn → (.+)$/, '$1 terminó turno → $2'],
    [/^(.+?) rolled (\d+\+\d+) → (.+)$/, '$1 sacó $2 → $3'],
    [/^(.+?) rolled (\d+\+\d+) \(escaped Jail → (.+)\)$/, '$1 sacó $2 (salió de la Cárcel → $3)'],
    [/^(.+?) rolled (\d+\+\d+) \(stayed in Jail\)$/, '$1 sacó $2 (siguió en la Cárcel)'],
    [/^(.+?) rolled 3rd doubles → Jail$/, '$1 sacó 3 dobles seguidos → Cárcel'],
    [
      /^(.+?) rolled (\d+\+\d+) \(not doubles\)\. Remains in Jail \(attempt (\d+)\/3\)\.$/,
      '$1 sacó $2 (no fueron dobles). Sigue en la Cárcel (intento $3/3).',
    ],
    [
      /^(.+?) paid \$50 Jail fine & moved (\d+) to (.+)$/,
      '$1 pagó $50 de fianza y avanzó $2 a $3',
    ],
    [/^(.+?) owes \$50 mandatory Jail fine$/, '$1 debe $50 de fianza obligatoria'],
    [/^(.+?) paid \$50 Jail fine$/, '$1 pagó $50 de fianza'],
    [
      /^(.+?) paid \$50 bail and left Jail\. Roll the dice!$/,
      '$1 pagó $50 de fianza y salió de la Cárcel. ¡Tira los dados!',
    ],
    [/^(.+?) used Get Out of Jail Free card$/, '$1 usó tarjeta Sal Gratis de la Cárcel'],
    [
      /^(.+?) used Get Out of Jail Free! Roll the dice\.$/,
      '$1 usó Sal Gratis de la Cárcel. ¡Tira los dados!',
    ],
    [/^(.+?) was sent to Jail \((.+)\)\.$/, '$1 fue enviado a la Cárcel ($2).'],
    [/^(.+?) sent to Jail$/, '$1 enviado a la Cárcel'],
    [/^(.+?) landed on GO and collected a \$200 bonus!$/, '$1 cayó en SALIDA y cobró un bono de $200.'],
    [/^(.+?) landed on GO\.$/, '$1 cayó en SALIDA.'],
    [
      /^(.+?) won the Free Parking jackpot of \$(\d+)!$/,
      '$1 ganó el pozo de Estacionamiento Gratis de $$$2.',
    ],
    [/^(.+?) is resting at Free Parking\.$/, '$1 descansa en Estacionamiento Gratis.'],
    [/^(.+?) is Just Visiting Jail\.$/, '$1 está solo de visita en la Cárcel.'],
    [/^(.+?) landed on (.+?) \(\$(\d+)\)\. Buy or Auction\?$/, '$1 cayó en $2 ($$$3). ¿Comprar o Subastar?'],
    [/^(.+?) landed on (.+?) \(\$(\d+)\)\.$/, '$1 cayó en $2 ($$$3).'],
    [/^(.+?) landed on their own property \((.+)\)\.$/, '$1 cayó en su propia propiedad ($2).'],
    [/^(.+?) is mortgaged — no rent owed\.$/, '$1 está hipotecada — no se paga alquiler.'],
    [
      /^(.+?) pays \$(\d+) rent to (.+?) for (.+)\.$/,
      '$1 paga $$$2 de alquiler a $3 por $4.',
    ],
    [/^(.+?) bought (.+?) for \$(\d+)! Doubles — roll again!$/, '$1 compró $2 por $$$3. ¡Dobles: tira otra vez!'],
    [/^(.+?) bought (.+?) for \$(\d+)!$/, '$1 compró $2 por $$$3.'],
    [/^(.+?) bought (.+?) \(\$(\d+)\)$/, '$1 compró $2 ($$$3)'],
    [/^Auction started for (.+)$/, 'Subasta iniciada por $1'],
    [/^Auction for (.+?) \(list \$(\d+)\)! (.+?) to bid\.$/, 'Subasta por $1 (precio $$$2). Turno de $3.'],
    [/^(.+?) won (.+?) at auction for \$(\d+)!$/, '$1 ganó $2 en subasta por $$$3.'],
    [/^(.+?) won (.+?) \(\$(\d+)\)$/, '$1 ganó $2 ($$$3)'],
    [/^No bids for (.+?) — remains unowned\.$/, 'Sin pujas por $1 — sigue sin dueño.'],
    [/^No bids for (.+)$/, 'Sin pujas por $1'],
    [/^(.+?) bid \$(\d+) on (.+?)\. (.+?) to bid\.$/, '$1 pujó $$$2 por $3. Turno de $4.'],
    [/^(.+?) bid \$(\d+)$/, '$1 pujó $$$2'],
    [/^(.+?) passed\. (.+?) to bid on (.+?)\.$/, '$1 pasó. Turno de $2 para pujar por $3.'],
    [/^(.+?) passed auction$/, '$1 pasó en la subasta'],
    [/^(.+?) drew Chance: (.+)$/, '$1 sacó Suerte: $2'],
    [/^(.+?) drew Community Chest: (.+)$/, '$1 sacó Arca Comunal: $2'],
    [/^(.+?) collected \$(\d+) \((.+)\)\.$/, '$1 cobró $$$2 ($3).'],
    [/^(.+?) collected \$(\d+)$/, '$1 cobró $$$2'],
    [/^(.+?) pays \$(\d+) \((.+)\)\.$/, '$1 paga $$$2 ($3).'],
    [
      /^(.+?) must pay \$(\d+) to each player \(\$(\d+) total\)\.$/,
      '$1 debe pagar $$$2 a cada jugador ($$$3 en total).',
    ],
    [/^(.+?) owns no buildings — \$0 repairs owed\.$/, '$1 no tiene edificios — $0 en reparaciones.'],
    [
      /^(.+?) pays \$(\d+) for repairs \((\d+) houses, (\d+) hotels\)\.$/,
      '$1 paga $$$2 por reparaciones ($3 casas, $4 hoteles).',
    ],
    [/^(.+?): \$0 repairs$/, '$1: $0 reparaciones'],
    [/^(.+?): \$(\d+) repairs$/, '$1: $$$2 reparaciones'],
    [/^(.+?) kept a Get Out of Jail Free card\.$/, '$1 guardó una tarjeta Sal Gratis de la Cárcel.'],
    [/^(.+?) kept Jail Free card$/, '$1 guardó Sal Gratis de la Cárcel'],
    [/^(.+?) built a Hotel on (.+?) \(\$(\d+)\)\.$/, '$1 construyó un Hotel en $2 ($$$3).'],
    [/^(.+?) built Hotel on (.+)$/, '$1 construyó Hotel en $2'],
    [/^(.+?) built house #(\d+) on (.+?) \(\$(\d+)\)\.$/, '$1 construyó casa #$2 en $3 ($$$4).'],
    [/^(.+?) built house on (.+)$/, '$1 construyó casa en $2'],
    [/^(.+?) sold Hotel on (.+?) \(\+\$(\d+)\)\.$/, '$1 vendió Hotel en $2 (+$$$3).'],
    [/^(.+?) sold Hotel on (.+)$/, '$1 vendió Hotel en $2'],
    [
      /^(.+?) liquidated Hotel on (.+?) to (\d+) houses \(\+\$(\d+)\)\.$/,
      '$1 liquidó Hotel en $2 a $3 casas (+$$$4).',
    ],
    [/^(.+?) sold a house on (.+?) \(\+\$(\d+)\)\.$/, '$1 vendió una casa en $2 (+$$$3).'],
    [/^(.+?) sold house on (.+)$/, '$1 vendió casa en $2'],
    [/^(.+?) mortgaged (.+?) \(\+\$(\d+)\)\.$/, '$1 hipotecó $2 (+$$$3).'],
    [/^(.+?) mortgaged (.+)$/, '$1 hipotecó $2'],
    [/^(.+?) unmortgaged (.+?) \(-\$(\d+)\)\.$/, '$1 deshipotecó $2 (-$$$3).'],
    [/^(.+?) unmortgaged (.+)$/, '$1 deshipotecó $2'],
    [/^(.+?) settled \$(\d+) debt\. Doubles — roll again!$/, '$1 pagó su deuda de $$$2. ¡Dobles: tira otra vez!'],
    [/^(.+?) settled \$(\d+) debt\.$/, '$1 pagó su deuda de $$$2.'],
    [/^(.+?) paid \$(\d+) debt$/, '$1 pagó deuda de $$$2'],
    [/^(.+?) paid \$50 Jail fine & moved$/, '$1 pagó $50 de fianza y avanzó'],
    [/^(.+?) paid \$(\d+)$/, '$1 pagó $$$2'],
    [
      /^(.+?) owes \$(\d+) to (.+?) \((.+)\)\. Raise funds or declare bankruptcy\.$/,
      '$1 debe $$$2 a $3 ($4). Reúne fondos o declárate en bancarrota.',
    ],
    [/^(.+?) went bankrupt — (.+?) wins!$/, '$1 quedó en bancarrota — ¡$2 gana!'],
    [/^(.+?) declared bankruptcy$/, '$1 se declaró en bancarrota'],
    [/^(.+?) is the last tycoon standing and wins!$/, '¡$1 es el último magnate en pie y gana la partida!'],
    [/^(.+?) wins the game!$/, '¡$1 gana la partida!'],
    [/^Trade completed between (.+?) and (.+?)!$/, '¡Intercambio completado entre $1 y $2!'],
    [/^(.+?) accepted the trade with (.+?)!$/, '¡$1 aceptó el intercambio con $2!'],
    [/^Trade accepted \((.+?) ↔ (.+?)\)$/, 'Trato aceptado ($1 ↔ $2)'],
    [/^(.+?) declined the trade: (.+)$/, '$1 rechazó el intercambio: $2'],
    [/^(.+?) declined (.+?)'s trade offer\.$/, '$1 rechazó la oferta de $2.'],
    [/^(.+?) declined trade$/, '$1 rechazó el trato'],
    [/^(.+?) sent a trade offer to (.+?)\.$/, '$1 envió una oferta de intercambio a $2.'],
    [/^(.+?) proposed trade to (.+)$/, '$1 propuso trato a $2'],
    [/^(.+?) accepted trade with (.+)$/, '$1 aceptó trato con $2'],
    [/^(.+?) \+\$(\d+) \((.+)\)$/, '$1 +$$$2 ($3)'],
    [/^(.+?) -\$(\d+) \((.+)\)$/, '$1 -$$$2 ($3)'],
    [/^Offer valued around \$(\d+) vs \$(\d+) requested\.$/, 'Oferta valorada en $$$1 frente a $$$2 pedidos.'],
    [/^Mandatory \$50 Jail fine \(3rd turn\)$/, 'Fianza obligatoria de $50 (3er turno)'],
    [/^Rent for (.+)$/, 'Alquiler de $1'],
  ];

  for (const [pattern, replacement] of phraseReplacements) {
    if (pattern.test(out)) {
      out = out.replace(pattern, replacement);
      break;
    }
  }

  // Secondary inline phrases
  out = out
    .replace(/Landed on Go To Jail/g, 'Cayó en Ve a la Cárcel')
    .replace(/Rolled 3 consecutive doubles/g, 'Sacó 3 dobles consecutivos')
    .replace(/Chance card/g, 'Tarjeta de Suerte')
    .replace(/Community Chest card/g, 'Tarjeta de Arca Comunal')
    .replace(/\(2× Chance rent\)/g, '(2× alquiler de Suerte)')
    .replace(/\(10× roll of (\d+)\)/g, '(10× tirada de $1)')
    .replace(/the Bank/g, 'el Banco')
    .replace(/a el Banco/g, 'al Banco')
    .replace(/other players/g, 'otros jugadores')
    .replace(/Fair deal/g, 'Trato justo');

  // Replace English card titles & space names cleanly
  for (const [enTitle, esTitle] of CARD_TITLE_REPLACEMENTS) {
    if (out.includes(enTitle)) {
      out = out.split(enTitle).join(esTitle);
    }
  }
  for (const [enName, esName] of SPACE_NAME_REPLACEMENTS) {
    if (out.includes(enName)) {
      out = out.split(enName).join(esName);
    }
  }
  // Standalone word-boundary replacement for 'GO' so player names like DIEGO or HUGO stay intact
  out = out.replace(/(?<![A-Za-zÀ-ÿ])GO(?![A-Za-zÀ-ÿ])/g, 'SALIDA');

  return out;
}

