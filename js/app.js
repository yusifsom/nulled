import { loadState, saveState, selectModeInState } from './domain/state.js';
import { renderThreshold } from './ui/threshold.js';

let isWaitingForController = false;
let activeControllerChangeHandler = null;

function activateWaitingWorkerAndWaitForController(worker) {
  return new Promise((resolve) => {
    if (!('serviceWorker' in navigator) || !worker) {
      resolve(false);
      return;
    }

    if (isWaitingForController) {
      resolve(false);
      return;
    }

    isWaitingForController = true;
    let settled = false;

    const cleanup = () => {
      if (activeControllerChangeHandler) {
        navigator.serviceWorker.removeEventListener(
          'controllerchange',
          activeControllerChangeHandler
        );
        activeControllerChangeHandler = null;
      }
      isWaitingForController = false;
    };

    const onControllerChange = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timerId);
      cleanup();
      resolve(true);
    };

    activeControllerChangeHandler = onControllerChange;

    const timerId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(false);
    }, 4000);

    navigator.serviceWorker.addEventListener(
      'controllerchange',
      onControllerChange
    );

    try {
      worker.postMessage({ type: 'SKIP_WAITING' });
    } catch (_) {
      if (!settled) {
        settled = true;
        clearTimeout(timerId);
        cleanup();
        resolve(false);
      }
    }
  });
}

function registerServiceWorker(onUpdateReady) {
  if (!('serviceWorker' in navigator)) return;

  const swUrl = new URL('./sw.js', window.location.href).href;
  const scopeUrl = new URL('./', window.location.href).pathname;

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(swUrl, {
        scope: scopeUrl
      });

      const bindWaitingWorker = (worker) => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (
            worker.state === 'installed' &&
            navigator.serviceWorker.controller
          ) {
            onUpdateReady(() =>
              activateWaitingWorkerAndWaitForController(worker)
            );
          }
        });
      };

      if (registration.waiting && navigator.serviceWorker.controller) {
        onUpdateReady(() =>
          activateWaitingWorkerAndWaitForController(registration.waiting)
        );
      }

      bindWaitingWorker(registration.installing);

      registration.addEventListener('updatefound', () => {
        bindWaitingWorker(registration.installing);
      });
    } catch (_) {
      // Игнорируем ошибку регистрации SW; базовый интерфейс остаётся рабочим
    }
  });
}

function initApp() {
  const root = document.getElementById('app');
  if (!root) return;

  let pendingUpdateActivator = null;
  let reloading = false;

  let state = {
    ...loadState(),
    updateAvailable: false,
    isApplyingUpdate: false
  };

  const updateView = () => {
    renderThreshold(root, state, {
      onSelectMode: (modeId) => {
        state = {
          ...state,
          ...saveState(selectModeInState(state, modeId))
        };
        updateView();
      },
      onResetMode: () => {
        state = {
          ...state,
          ...saveState(selectModeInState(state, null))
        };
        updateView();
      },
      onApplyUpdate: async () => {
        if (state.isApplyingUpdate || reloading) return;

        state = {
          ...state,
          isApplyingUpdate: true
        };
        updateView();

        const controllerChanged =
          typeof pendingUpdateActivator === 'function'
            ? await pendingUpdateActivator()
            : false;

        if (!controllerChanged) {
          state = {
            ...state,
            isApplyingUpdate: false
          };
          updateView();
          return;
        }

        if (reloading) return;
        reloading = true;
        window.location.reload();
      }
    });
  };

  window.addEventListener('online', updateView);
  window.addEventListener('offline', updateView);

  updateView();

  registerServiceWorker((activateFn) => {
    pendingUpdateActivator = activateFn;
    state = {
      ...state,
      updateAvailable: true,
      isApplyingUpdate: false
    };
    updateView();
  });
}

initApp();
