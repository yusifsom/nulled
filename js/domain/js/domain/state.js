import { normalizeCutSession, createInitialCutSession } from './cut.js';

const STORAGE_KEY = 'nulled.threshold.state.v2';
const PROBE_KEY = 'nulled.storage.probe.v1';

const VOLATILE_NOTICE =
  'Временная память: данные будут потеряны после перезагрузки.';

export const MODES = Object.freeze({
  CUT: {
    id: 'CUT',
    title: 'CUT',
    meta: 'Быстрый разбор · 2–3 мин',
    statusText: 'CUT — 4 шага к одному ближайшему действию.'
  },
  DEPTH: {
    id: 'DEPTH',
    title: 'DEPTH',
    meta: 'Глубокий анализ · 5 уровней',
    statusText: 'DEPTH — подключим на следующем этапе.'
  }
});

const memoryFallback = new Map();

function resolveStorage() {
  try {
    const storage = window.localStorage;
    if (!storage) {
      return {
        storage: null,
        persistent: false,
        reason: VOLATILE_NOTICE
      };
    }
    storage.setItem(PROBE_KEY, '1');
    storage.removeItem(PROBE_KEY);
    return {
      storage,
      persistent: true,
      reason: null
    };
  } catch (_) {
    return {
      storage: null,
      persistent: false,
      reason: VOLATILE_NOTICE
    };
  }
}

export function createInitialState(storageWarning = null) {
  return {
    selectedMode: null,
    activeScreen: 'threshold',
    cutSession: createInitialCutSession(),
    updatedAt: null,
    storageWarning
  };
}

function parseStatePayload(raw, storageWarning) {
  if (!raw) return createInitialState(storageWarning);
  try {
    const parsed = JSON.parse(raw);
    const validMode =
      parsed && parsed.selectedMode && MODES[parsed.selectedMode]
        ? parsed.selectedMode
        : null;
    const validScreen =
      parsed && (parsed.activeScreen === 'threshold' || parsed.activeScreen === 'cut')
        ? parsed.activeScreen
        : 'threshold';
    const cutSession = normalizeCutSession(parsed?.cutSession);

    return {
      selectedMode: validMode,
      activeScreen: validScreen,
      cutSession,
      updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null,
      storageWarning
    };
  } catch (_) {
    return createInitialState(storageWarning);
  }
}

export function loadState() {
  const { storage, persistent, reason } = resolveStorage();

  if (!persistent || !storage) {
    const fallbackRaw = memoryFallback.get(STORAGE_KEY);
    return parseStatePayload(fallbackRaw, reason);
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    return parseStatePayload(raw, null);
  } catch (_) {
    return createInitialState(VOLATILE_NOTICE);
  }
}

export function saveState(state) {
  const payload = JSON.stringify({
    selectedMode: state.selectedMode,
    activeScreen: state.activeScreen,
    cutSession: state.cutSession,
    updatedAt: state.updatedAt
  });

  const { storage, persistent, reason } = resolveStorage();
  if (!persistent || !storage) {
    memoryFallback.set(STORAGE_KEY, payload);
    return {
      ...state,
      storageWarning: reason
    };
  }

  try {
    storage.setItem(STORAGE_KEY, payload);
    memoryFallback.set(STORAGE_KEY, payload);
    return {
      ...state,
      storageWarning: null
    };
  } catch (_) {
    memoryFallback.set(STORAGE_KEY, payload);
    return {
      ...state,
      storageWarning: VOLATILE_NOTICE
    };
  }
}

export function selectModeInState(state, modeId) {
  const nextMode = modeId && MODES[modeId] ? modeId : null;
  if (nextMode === 'CUT') {
    return {
      ...state,
      selectedMode: 'CUT',
      activeScreen: 'cut',
      cutSession: createInitialCutSession(),
      updatedAt: new Date().toISOString()
    };
  }

  return {
    ...state,
    selectedMode: nextMode,
    updatedAt: nextMode ? new Date().toISOString() : null
  };
}

export function returnToThresholdInState(state) {
  return {
    ...state,
    activeScreen: 'threshold',
    updatedAt: new Date().toISOString()
  };
}

export function updateCutSessionInState(state, updater) {
  const current = normalizeCutSession(state.cutSession);
  const nextRaw = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
  return {
    ...state,
    cutSession: normalizeCutSession(nextRaw),
    updatedAt: new Date().toISOString()
  };
}
