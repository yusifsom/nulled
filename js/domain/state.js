const STORAGE_KEY = 'nulled.threshold.state.v1';
const PROBE_KEY = 'nulled.storage.probe.v1';

const VOLATILE_NOTICE =
  'Временная память: данные будут потеряны после перезагрузки.';

export const MODES = Object.freeze({
  CUT: {
    id: 'CUT',
    title: 'CUT',
    meta: 'Быстрый разбор · 2–3 мин',
    statusText: 'Выбран CUT — этап подключим на следующем шаге.'
  },
  DEPTH: {
    id: 'DEPTH',
    title: 'DEPTH',
    meta: 'Глубокий анализ · 5 уровней',
    statusText: 'Выбран DEPTH — модуль добавим после CUT.'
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
    updatedAt: null,
    storageWarning
  };
}

export function loadState() {
  const { storage, persistent, reason } = resolveStorage();

  if (!persistent || !storage) {
    const fallbackRaw = memoryFallback.get(STORAGE_KEY);
    if (!fallbackRaw) return createInitialState(reason);
    try {
      const parsed = JSON.parse(fallbackRaw);
      const validMode =
        parsed && parsed.selectedMode && MODES[parsed.selectedMode]
          ? parsed.selectedMode
          : null;
      return {
        selectedMode: validMode,
        updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null,
        storageWarning: reason
      };
    } catch (_) {
      return createInitialState(reason);
    }
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState(null);
    const parsed = JSON.parse(raw);
    const validMode =
      parsed && parsed.selectedMode && MODES[parsed.selectedMode]
        ? parsed.selectedMode
        : null;
    return {
      selectedMode: validMode,
      updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null,
      storageWarning: null
    };
  } catch (_) {
    return createInitialState(VOLATILE_NOTICE);
  }
}

export function saveState(state) {
  const payload = JSON.stringify({
    selectedMode: state.selectedMode,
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
  return {
    ...state,
    selectedMode: nextMode,
    updatedAt: nextMode ? new Date().toISOString() : null
  };
}
