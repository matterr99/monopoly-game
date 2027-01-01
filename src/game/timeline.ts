import type {GameState, GameTimeline} from './types';

const STORAGE_KEY = 'monopoly_tabletop_timeline_v1';
const MAX_HISTORY_ENTRIES = 200;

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
      const compactEntries = timeline.entries.slice(Math.max(0, timeline.cursor - 40), timeline.cursor + 1);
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

export function clearSavedTimeline(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

function isValidTimeline(data: unknown): data is GameTimeline {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<GameTimeline>;
  if (!Array.isArray(candidate.entries) || candidate.entries.length === 0) return false;
  if (typeof candidate.cursor !== 'number') return false;
  if (candidate.cursor < 0 || candidate.cursor >= candidate.entries.length) return false;
  const first = candidate.entries[0];
  return Boolean(
    first &&
      typeof first.label === 'string' &&
      first.state &&
      Array.isArray(first.state.players) &&
      first.state.players.length >= 2 &&
      first.state.properties
  );
}

export function loadTimelineFromStorage(): GameTimeline | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidTimeline(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseImportedTimeline(jsonText: string): GameTimeline | null {
  try {
    const parsed = JSON.parse(jsonText);
    if (!isValidTimeline(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}
