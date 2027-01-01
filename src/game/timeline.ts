import {PURCHASABLE_SPACE_IDS, TOKEN_OPTIONS} from './boardData';
import type {
  GamePhase,
  GameSettings,
  GameState,
  GameTimeline,
  PlayerSetupConfig,
  TokenId,
} from './types';

const STORAGE_KEY = 'monopoly_tabletop_timeline_v1';
const SESSION_KEY = 'monopoly_tabletop_session_v1';
const MAX_HISTORY_ENTRIES = 200;
const MAX_IMPORT_BYTES = 8 * 1024 * 1024; // 8 MB safety cap
const VALID_TOKENS = new Set<string>(TOKEN_OPTIONS.map((t) => t.id));
const VALID_PHASES = new Set<GamePhase>([
  'PRE_ROLL',
  'BUY_DECISION',
  'AUCTION',
  'CARD_REVEAL',
  'DEBT_RESOLUTION',
  'TRADE_REVIEW',
  'POST_ROLL',
  'GAME_OVER',
]);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export interface SavedSessionMeta {
  view: 'SETUP' | 'PLAYING';
  soundEnabled: boolean;
  savedAt: number;
  setupDraft?: {
    players: PlayerSetupConfig[];
    settings: GameSettings;
  };
}

export function cloneGameState(state: GameState): GameState {
  if (typeof structuredClone === 'function') {
    return structuredClone(state);
  }
  return JSON.parse(JSON.stringify(state)) as GameState;
}

export function createTimeline(initialState: GameState, label = 'Game started'): GameTimeline {
  return {
    entries: [
      {
        id: 1,
        label,
        turnNumber: initialState.turnNumber,
        state: cloneGameState(initialState),
      },
    ],
    cursor: 0,
  };
}

export function getCurrentState(timeline: GameTimeline): GameState {
  return timeline.entries[timeline.cursor].state;
}

export function canUndo(timeline: GameTimeline): boolean {
  return timeline.cursor > 0;
}

export function canForward(timeline: GameTimeline): boolean {
  return timeline.cursor < timeline.entries.length - 1;
}

export function pushTimelineState(
  timeline: GameTimeline,
  nextState: GameState,
  label: string
): GameTimeline {
  // Discard any future branch when making a new move after undoing
  const kept = timeline.entries.slice(0, timeline.cursor + 1);
  const lastId = kept[kept.length - 1]?.id ?? 0;
  const nextEntries = [
    ...kept,
    {
      id: lastId + 1,
      label,
      turnNumber: nextState.turnNumber,
      state: cloneGameState(nextState),
    },
  ];
  const trimmed =
    nextEntries.length > MAX_HISTORY_ENTRIES
      ? nextEntries.slice(nextEntries.length - MAX_HISTORY_ENTRIES)
      : nextEntries;

  return {
    entries: trimmed,
    cursor: trimmed.length - 1,
  };
}

export function undoTimeline(timeline: GameTimeline): GameTimeline {
  if (!canUndo(timeline)) return timeline;
  return {
    ...timeline,
    cursor: timeline.cursor - 1,
  };
}

export function forwardTimeline(timeline: GameTimeline): GameTimeline {
  if (!canForward(timeline)) return timeline;
  return {
    ...timeline,
    cursor: timeline.cursor + 1,
  };
}

export function jumpToTimelineIndex(timeline: GameTimeline, index: number): GameTimeline {
  if (index < 0 || index >= timeline.entries.length) return timeline;
  return {
    ...timeline,
    cursor: index,
  };
}

export function saveTimelineToStorage(timeline: GameTimeline): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(timeline));
    return true;
  } catch {
    // If quota exceeded, keep a smaller tail of snapshots
    try {
      const compactEntries = timeline.entries.slice(
        Math.max(0, timeline.cursor - 40),
        timeline.cursor + 1
      );
      const compact: GameTimeline = {
        entries: compactEntries,
        cursor: compactEntries.length - 1,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
      return true;
    } catch {
      return false;
    }
  }
}

export function saveSessionMeta(meta: Partial<SavedSessionMeta>): void {
  try {
    const existing = loadSessionMeta();
    const merged: SavedSessionMeta = {
      view: meta.view ?? existing?.view ?? 'SETUP',
      soundEnabled: meta.soundEnabled ?? existing?.soundEnabled ?? true,
      savedAt: Date.now(),
      setupDraft: meta.setupDraft !== undefined ? meta.setupDraft : existing?.setupDraft,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
}

function isValidSetupDraft(draft: unknown): draft is NonNullable<SavedSessionMeta['setupDraft']> {
  if (!draft || typeof draft !== 'object') return false;
  const d = draft as {players?: unknown; settings?: unknown};
  if (!Array.isArray(d.players) || d.players.length < 2 || d.players.length > 6) return false;
  for (const p of d.players) {
    if (!p || typeof p !== 'object') return false;
    const pl = p as Partial<PlayerSetupConfig>;
    if (
      typeof pl.id !== 'string' ||
      typeof pl.name !== 'string' ||
      typeof pl.isBot !== 'boolean' ||
      typeof pl.token !== 'string' ||
      !VALID_TOKENS.has(pl.token) ||
      typeof pl.color !== 'string' ||
      !HEX_COLOR_RE.test(pl.color)
    ) {
      return false;
    }
  }
  if (!d.settings || typeof d.settings !== 'object') return false;
  const s = d.settings as Partial<GameSettings>;
  return (
    typeof s.startingCash === 'number' &&
    Number.isFinite(s.startingCash) &&
    s.startingCash >= 100 &&
    s.startingCash <= 100000 &&
    typeof s.freeParkingJackpot === 'boolean' &&
    typeof s.doubleGoSalary === 'boolean'
  );
}

export function loadSessionMeta(): SavedSessionMeta | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedSessionMeta>;
    if (parsed.view !== 'SETUP' && parsed.view !== 'PLAYING') return null;
    return {
      view: parsed.view,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      savedAt: typeof parsed.savedAt === 'number' && Number.isFinite(parsed.savedAt) ? parsed.savedAt : Date.now(),
      setupDraft: isValidSetupDraft(parsed.setupDraft) ? parsed.setupDraft : undefined,
    };
  } catch {
    return null;
  }
}

export function clearSavedTimeline(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

function isValidGameState(state: unknown): state is GameState {
  if (!state || typeof state !== 'object') return false;
  const s = state as Partial<GameState>;
  if (!s.phase || !VALID_PHASES.has(s.phase)) return false;
  if (!Array.isArray(s.players) || s.players.length < 2 || s.players.length > 6) return false;
  if (
    typeof s.currentPlayerIndex !== 'number' ||
    !Number.isInteger(s.currentPlayerIndex) ||
    s.currentPlayerIndex < 0 ||
    s.currentPlayerIndex >= s.players.length
  ) {
    return false;
  }
  if (typeof s.turnNumber !== 'number' || !Number.isInteger(s.turnNumber) || s.turnNumber < 1) {
    return false;
  }
  if (typeof s.housesRemaining !== 'number' || typeof s.hotelsRemaining !== 'number') return false;
  if (typeof s.lastBanner !== 'string') return false;
  if (!s.settings || typeof s.settings !== 'object') return false;
  if (!Array.isArray(s.chanceDeck) || !Array.isArray(s.communityDeck) || !Array.isArray(s.logs)) {
    return false;
  }

  if (s.lastDice !== null) {
    if (
      !Array.isArray(s.lastDice) ||
      s.lastDice.length !== 2 ||
      !Number.isInteger(s.lastDice[0]) ||
      !Number.isInteger(s.lastDice[1]) ||
      s.lastDice[0] < 1 ||
      s.lastDice[0] > 6 ||
      s.lastDice[1] < 1 ||
      s.lastDice[1] > 6
    ) {
      return false;
    }
  }

  const playerIds = new Set<string>();
  for (const p of s.players) {
    if (!p || typeof p !== 'object') return false;
    if (
      typeof p.id !== 'string' ||
      !p.id ||
      playerIds.has(p.id) ||
      typeof p.name !== 'string' ||
      typeof p.isBot !== 'boolean' ||
      typeof p.token !== 'string' ||
      !VALID_TOKENS.has(p.token as TokenId) ||
      typeof p.color !== 'string' ||
      !HEX_COLOR_RE.test(p.color) ||
      typeof p.cash !== 'number' ||
      !Number.isFinite(p.cash) ||
      typeof p.position !== 'number' ||
      !Number.isInteger(p.position) ||
      p.position < 0 ||
      p.position > 39 ||
      typeof p.inJail !== 'boolean' ||
      typeof p.jailTurns !== 'number' ||
      !Array.isArray(p.getOutOfJailCards) ||
      typeof p.bankrupt !== 'boolean'
    ) {
      return false;
    }
    playerIds.add(p.id);
  }

  if (!s.properties || typeof s.properties !== 'object') return false;
  for (const spaceId of PURCHASABLE_SPACE_IDS) {
    const prop = s.properties[spaceId];
    if (!prop || typeof prop !== 'object') return false;
    if (
      (prop.ownerId !== null && (typeof prop.ownerId !== 'string' || !playerIds.has(prop.ownerId))) ||
      typeof prop.houses !== 'number' ||
      !Number.isInteger(prop.houses) ||
      prop.houses < 0 ||
      prop.houses > 5 ||
      typeof prop.mortgaged !== 'boolean'
    ) {
      return false;
    }
  }

  return true;
}

function isValidTimeline(data: unknown): data is GameTimeline {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<GameTimeline>;
  if (
    !Array.isArray(candidate.entries) ||
    candidate.entries.length === 0 ||
    candidate.entries.length > MAX_HISTORY_ENTRIES
  ) {
    return false;
  }
  if (
    typeof candidate.cursor !== 'number' ||
    !Number.isInteger(candidate.cursor) ||
    candidate.cursor < 0 ||
    candidate.cursor >= candidate.entries.length
  ) {
    return false;
  }
  for (const entry of candidate.entries) {
    if (
      !entry ||
      typeof entry !== 'object' ||
      typeof entry.id !== 'number' ||
      typeof entry.label !== 'string' ||
      typeof entry.turnNumber !== 'number' ||
      !isValidGameState(entry.state)
    ) {
      return false;
    }
  }
  return true;
}

export function loadTimelineFromStorage(): GameTimeline | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > MAX_IMPORT_BYTES) return null;
    const parsed = JSON.parse(raw);
    if (!isValidTimeline(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseImportedTimeline(jsonText: string): GameTimeline | null {
  try {
    if (!jsonText || jsonText.length > MAX_IMPORT_BYTES) return null;
    const parsed = JSON.parse(jsonText);
    if (!isValidTimeline(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}
