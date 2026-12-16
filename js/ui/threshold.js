import { MODES } from '../domain/state.js';

export function renderThreshold(root, state, handlers) {
  const { onSelectMode, onResetMode, onApplyUpdate } = handlers;
  const activeMode = state.selectedMode ? MODES[state.selectedMode] : null;
  const hasWarning = Boolean(state.storageWarning);
  const statusMessage = hasWarning
    ? state.storageWarning
    : activeMode
      ? activeMode.statusText
      : 'Выберите режим работы с состоянием.';

  root.innerHTML = `
    <main class="threshold-shell" data-selected-mode="${activeMode ? activeMode.id : ''}">
      <header class="top-bar">
        <h1 class="brand-title">NULLED</h1>
        <span class="screen-tag">THRESHOLD</span>
      </header>

      <section class="center-stage" aria-label="Состояние порога">
        <svg class="sigil-svg" viewBox="0 0 156 156" role="img" aria-label="Геометрический знак NULLED">
          <circle class="sigil-stroke" cx="78" cy="78" r="64" />
          <rect class="sigil-inner" x="44" y="44" width="68" height="68" />
          <line class="sigil-inner" x1="14" y1="78" x2="142" y2="78" />
          <line class="sigil-inner" x1="78" y1="14" x2="78" y2="142" />
        </svg>
        <p class="axiom-line">Ничто не должно обладать тобой</p>
        <p class="status-note" id="threshold-status" data-warning="${hasWarning}">
          ${statusMessage}
        </p>
      </section>

      <section class="modes-group" aria-label="Режимы">
        ${Object.values(MODES)
          .map(
            (mode) => `
          <button
            type="button"
            class="mode-btn"
            data-mode="${mode.id}"
            aria-pressed="${state.selectedMode === mode.id}"
          >
            <span class="mode-name">${mode.title}</span>
            <span class="mode-meta">${mode.meta}</span>
          </button>
        `
          )
          .join('')}
      </section>

      <footer class="footer-bar">
        <span id="offline-indicator">${navigator.onLine ? 'ONLINE · LOCAL' : 'OFFLINE · LOCAL'}</span>
        <div class="footer-actions">
          ${
            state.updateAvailable
              ? `<button type="button" class="action-btn action-btn--ready" id="apply-update-btn" ${state.isApplyingUpdate ? 'disabled' : ''}>${state.isApplyingUpdate ? 'ОБНОВЛЕНИЕ...' : 'ОБНОВИТЬ'}</button>`
              : ''
          }
          <button type="button" class="action-btn" id="reset-mode-btn">СБРОС</button>
        </div>
      </footer>
    </main>
  `;

  root.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const modeId = btn.getAttribute('data-mode');
      onSelectMode(modeId);
    });
  });

  const resetBtn = root.querySelector('#reset-mode-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => onResetMode());
  }

  const updateBtn = root.querySelector('#apply-update-btn');
  if (updateBtn && onApplyUpdate) {
    updateBtn.addEventListener('click', () => onApplyUpdate());
  }
}
