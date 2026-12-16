import {
  CUT_MAX_SITUATION_CHARS,
  CUT_MAX_ACTION_CHARS,
  CUT_REASONS,
  getCutReasonById,
  getCutQuestions,
  canAdvanceCutStep
} from '../domain/cut.js';

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderCut(root, state, handlers) {
  const {
    onBackToThreshold,
    onChangeSituation,
    onSelectReason,
    onChangeNextAction,
    onNextStep,
    onPrevStep,
    onCompleteCut,
    onRestartCut
  } = handlers;

  const session = state.cutSession;
  const step = session.step;
  const canContinue = canAdvanceCutStep(session);
  const selectedReason = getCutReasonById(session.reasonId);
  const questions = getCutQuestions(session.reasonId);

  let stepBodyHtml = '';

  if (step === 1) {
    stepBodyHtml = `
      <div class="cut-step-block">
        <p class="cut-prompt">Опишите ситуацию одним предложением.</p>
        <p class="cut-hint">Без предыстории — только что сейчас сбивает фокус.</p>
        <textarea
          id="cut-situation-input"
          class="cut-textarea"
          rows="3"
          maxlength="${CUT_MAX_SITUATION_CHARS}"
          placeholder="Например: нужно сдать отчёт, но открыто слишком много задач..."
        >${escapeHtml(session.situation)}</textarea>
        <div class="cut-meta-row">
          <span class="cut-counter">${session.situation.length} / ${CUT_MAX_SITUATION_CHARS}</span>
        </div>
      </div>
    `;
  } else if (step === 2) {
    stepBodyHtml = `
      <div class="cut-step-block">
        <p class="cut-prompt">Что именно мешает прямо сейчас?</p>
        <div class="cut-reasons-list" role="radiogroup" aria-label="Причина перегруза">
          ${CUT_REASONS.map((reason) => {
            const checked = session.reasonId === reason.id;
            return `
              <button
                type="button"
                class="cut-reason-btn"
                data-reason-id="${reason.id}"
                aria-pressed="${checked}"
              >
                <span>${escapeHtml(reason.label)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (step === 3) {
    stepBodyHtml = `
      <div class="cut-step-block">
        <div class="cut-context-chip">
          <span>ПРИЧИНА:</span>
          <strong>${escapeHtml(selectedReason ? selectedReason.label : '')}</strong>
        </div>

        <div class="cut-questions-box">
          ${questions
            .map(
              (q, idx) => `
            <p class="cut-question-item">0${idx + 1}.${escapeHtml(q)}</p>
          `
            )
            .join('')}
        </div>

        <label class="cut-prompt" for="cut-action-input">
          Определите одно ближайшее действие.
        </label>
        <input
          id="cut-action-input"
          class="cut-input"
          type="text"
          maxlength="${CUT_MAX_ACTION_CHARS}"
          value="${escapeHtml(session.nextAction)}"
          placeholder="Один конкретный шаг на ближайшие 10–15 минут"
        />
        <div class="cut-meta-row">
          <span class="cut-counter">${session.nextAction.length} / ${CUT_MAX_ACTION_CHARS}</span>
        </div>
      </div>
    `;
  } else if (step === 4) {
    stepBodyHtml = `
      <div class="cut-step-block">
        <p class="cut-prompt">Карточка следующего шага</p>
        <div class="cut-summary-card">
          <div class="cut-summary-row">
            <span class="cut-summary-label">СИТУАЦИЯ</span>
            <p class="cut-summary-value">${escapeHtml(session.situation.trim())}</p>
          </div>
          <div class="cut-summary-row">
            <span class="cut-summary-label">ПРИЧИНА</span>
            <p class="cut-summary-value">${escapeHtml(selectedReason ? selectedReason.label : '')}</p>
          </div>
          <div class="cut-summary-row cut-summary-row--focus">
            <span class="cut-summary-label">БЛИЖАЙШЕЕ ДЕЙСТВИЕ</span>
            <p class="cut-summary-value cut-summary-action">${escapeHtml(session.nextAction.trim())}</p>
          </div>
        </div>
      </div>
    `;
  }

  root.innerHTML = `
    <main class="threshold-shell" data-selected-mode="CUT">
      <header class="top-bar">
        <button type="button" class="action-btn" id="cut-back-btn">ПОРОГ</button>
        <span class="screen-tag">CUT · ШАГ ${step}/4</span>
      </header>

      <section class="cut-stage" aria-label="Быстрый разбор CUT">
        ${stepBodyHtml}
      </section>

      <footer class="cut-footer">
        <div class="cut-nav-row">
          ${
            step > 1 && step < 4
              ? '<button type="button" class="action-btn" id="cut-prev-btn">НАЗАД</button>'
              : '<span></span>'
          }

          ${
            step < 3
              ? `<button type="button" class="action-btn action-btn--ready" id="cut-next-btn" ${canContinue ? '' : 'disabled'}>ДАЛЕЕ</button>`
              : step === 3
                ? `<button type="button" class="action-btn action-btn--ready" id="cut-finish-step-btn" ${canContinue ? '' : 'disabled'}>СФОРМИРОВАТЬ ШАГ</button>`
                : `<button type="button" class="action-btn action-btn--ready" id="cut-done-btn">ВЕРНУТЬСЯ К ДЕЛУ</button>`
          }
        </div>

        <div class="footer-bar">
          <span>${state.storageWarning ? 'TEMP MEMORY' : 'LOCAL STATE'}</span>
          <button type="button" class="action-btn" id="cut-restart-btn">НОВЫЙ CUT</button>
        </div>
      </footer>
    </main>
  `;

  root.querySelector('#cut-back-btn')?.addEventListener('click', () => {
    onBackToThreshold();
  });

  root.querySelector('#cut-prev-btn')?.addEventListener('click', () => {
    onPrevStep();
  });

  root.querySelector('#cut-next-btn')?.addEventListener('click', () => {
    if (canContinue) onNextStep();
  });

  root.querySelector('#cut-finish-step-btn')?.addEventListener('click', () => {
    if (canContinue) onCompleteCut();
  });

  root.querySelector('#cut-done-btn')?.addEventListener('click', () => {
    onBackToThreshold();
  });

  root.querySelector('#cut-restart-btn')?.addEventListener('click', () => {
    onRestartCut();
  });

  const situationEl = root.querySelector('#cut-situation-input');
  if (situationEl) {
    situationEl.addEventListener('input', (e) => {
      onChangeSituation(e.target.value);
