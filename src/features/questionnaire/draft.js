/**
 * The unfinished answers of a service, kept in this tab: a reload, or signing in to book, continues
 * where the visitor stopped. Only question / answer ids are kept, never personal details.
 */
const keyOf = (serviceId) => `dqa-questions:${serviceId}`;

/** @returns {{ answers: { questionId: string, optionId: string }[], index: number, done: boolean, book?: boolean } | null} */
export function readDraft(serviceId) {
  try {
    const draft = JSON.parse(window.sessionStorage.getItem(keyOf(serviceId)) ?? 'null');
    return draft && typeof draft === 'object' ? draft : null;
  } catch {
    return null;
  }
}

export function saveDraft(serviceId, draft) {
  try {
    window.sessionStorage.setItem(keyOf(serviceId), JSON.stringify(draft));
  } catch {
    /* storage blocked: the answers live only on the page */
  }
}

export function clearDraft(serviceId) {
  try {
    window.sessionStorage.removeItem(keyOf(serviceId));
  } catch {
    /* nothing was stored */
  }
}
