export const CUT_MAX_SITUATION_CHARS = 180;
export const CUT_MAX_ACTION_CHARS = 140;

export const CUT_REASONS = Object.freeze([
  {
    id: 'tooManyTasks',
    label: 'Слишком много задач',
    questions: [
      'Какая из этих задач имеет реальный срок сегодня, а не просто «кажется важной»?',
      'Что произойдёт, если остальные задачи останутся нетронутыми ближайшие 2 часа?'
    ]
  },
  {
    id: 'unclearStart',
    label: 'Непонятно, с чего начать',
    questions: [
      'Какой самый маленький физический или технический шаг займёт не больше 5–10 минут?',
      'Какой первый фрагмент можно сделать черново, без попытки сделать сразу идеально?'
    ]
  },
  {
    id: 'tooMuchInfo',
    label: 'Слишком много информации',
    questions: [
      'Какой один источник или факт прямо сейчас нужен для движения дальше?',
      'Что можно закрыть или отложить, чтобы не держать в поле внимания?'
    ]
  },
  {
    id: 'decisionNeeded',
    label: 'Необходимо принять решение',
    questions: [
      'Какой выбор прямо сейчас обрати́м или несёт минимальную цену ошибки?',
      'Какое одно действие проверит гипотезу на практике вместо долгих раздумий?'
    ]
  },
  {
    id: 'other',
    label: 'Другое',
    questions: [
      'Что в этой ситуации действительно под твоим контролем прямо сейчас?',
      'Какое одно конкретное действие снимет напряжение в ближайшие 15 минут?'
    ]
  }
]);

const REASON_MAP = Object.freeze(
  Object.fromEntries(CUT_REASONS.map((item) => [item.id, item]))
);

export function getCutReasonById(reasonId) {
  return reasonId && REASON_MAP[reasonId] ? REASON_MAP[reasonId] : null;
}

export function getCutQuestions(reasonId) {
  const reason = getCutReasonById(reasonId);
  return reason ? reason.questions : [];
}

export function createInitialCutSession() {
  return {
    step: 1, // 1: ситуация, 2: причина, 3: вопросы и шаг, 4: карточка итога
    situation: '',
    reasonId: null,
    nextAction: '',
    completedAt: null
  };
}

export function normalizeCutSession(raw) {
  const base = createInitialCutSession();
  if (!raw || typeof raw !== 'object') return base;

  const situation =
    typeof raw.situation === 'string'
      ? raw.situation.slice(0, CUT_MAX_SITUATION_CHARS)
      : '';
  const reasonId = getCutReasonById(raw.reasonId) ? raw.reasonId : null;
  const nextAction =
    typeof raw.nextAction === 'string'
      ? raw.nextAction.slice(0, CUT_MAX_ACTION_CHARS)
      : '';

  let step = Number.isInteger(raw.step) ? raw.step : 1;
  if (step < 1 || step > 4) step = 1;
  if (step >= 2 && !situation.trim()) step = 1;
  if (step >= 3 && !reasonId) step = 2;
  if (step === 4 && (!situation.trim() || !reasonId || !nextAction.trim())) {
    step = 3;
  }

  return {
    step,
    situation,
    reasonId,
    nextAction,
    completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : null
  };
}

export function canAdvanceCutStep(session) {
  const normalized = normalizeCutSession(session);
  if (normalized.step === 1) {
    return normalized.situation.trim().length > 0;
  }
  if (normalized.step === 2) {
    return Boolean(normalized.reasonId);
  }
  if (normalized.step === 3) {
    return normalized.nextAction.trim().length > 0;
  }
  return true;
}
