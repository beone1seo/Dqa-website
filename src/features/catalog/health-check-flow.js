/**
 * Navigation helpers of the quick health check. The flow is a graph of questions (answers can
 * lead to another question); the progress bar shows how far the visitor is along the longest
 * remaining path, so it reaches 100% on the last question of any branch.
 */

/** Longest number of questions still ahead of `questionId` (itself included), cycles ignored. */
export function remainingDepth(flow, questionId, seen = new Set()) {
  if (!questionId || seen.has(questionId)) return 0;
  const question = flow.questions.find((q) => q.id === questionId);
  if (!question) return 0;
  const next = new Set(seen).add(questionId);
  let deepest = 0;
  for (const option of question.options) {
    if (option.action.type === 'question') deepest = Math.max(deepest, remainingDepth(flow, option.action.questionId, next));
  }
  return 1 + deepest;
}

/** Progress 0..1 for the current position (`history` = ids of the questions answered so far). */
export function progressOf(flow, history, currentId, emergency) {
  if (emergency) return 1;
  const done = history.length;
  const total = done + remainingDepth(flow, currentId, new Set(history));
  return total > 0 ? (done + 1) / (total + 1) : 0;
}
