/**
 * Walking through a service's questions. The questions, answers and paths all come from
 * GET /api/services/<id>/questionnaire; these helpers only follow them, with the backend's rule: an
 * answer that leads to a question already answered ends the flow.
 *
 * `answers` is the path so far: [{ questionId, optionId }], first question first.
 * Keep in sync with DQA mobile: src/features/questionnaire/flow.ts.
 */

export const questionOf = (flow, id) => flow.questions.find((question) => question.id === id) ?? null;

const optionOf = (flow, answer) => questionOf(flow, answer.questionId)?.options.find((option) => option.id === answer.optionId) ?? null;

/** Id of the question asked after `answers`; null when the path ended. */
export function nextQuestionId(flow, answers) {
  if (!answers.length) return flow.startQuestionId;
  const { action } = optionOf(flow, answers.at(-1)) ?? { action: { type: 'finish' } };
  if (action.type !== 'question') return null;
  return answers.some((answer) => answer.questionId === action.questionId) ? null : action.questionId;
}

/** The longest start of a saved path that still exists in the flow (an admin may have changed it). */
export function validPath(flow, answers) {
  const path = [];
  for (const answer of Array.isArray(answers) ? answers : []) {
    if (nextQuestionId(flow, path) !== answer?.questionId || !optionOf(flow, answer)) break;
    path.push({ questionId: answer.questionId, optionId: answer.optionId });
  }
  return path;
}

/** Questions answered with their texts and messages, for the result page. */
export const answered = (flow, answers) => answers.map((answer) => ({ question: questionOf(flow, answer.questionId), option: optionOf(flow, answer) }));

/** Most questions that can still follow `questionId`, itself included (progress bar). */
export function longestPath(flow, questionId, known = new Map()) {
  if (!questionId) return 0;
  if (known.has(questionId)) return known.get(questionId);
  known.set(questionId, 0); // a question that leads back to itself adds nothing
  const targets = (questionOf(flow, questionId)?.options ?? []).filter((option) => option.action.type === 'question').map((option) => option.action.questionId);
  const length = 1 + Math.max(0, ...targets.map((target) => longestPath(flow, target, known)));
  known.set(questionId, length);
  return length;
}

/** The messages of the given answers, each shown once. */
export function messagesOf(flow, answers) {
  const seen = new Set();
  return answered(flow, answers)
    .flatMap(({ option }) => option.blocks)
    .filter((block) => {
      const key = JSON.stringify(block);
      return seen.has(key) ? false : seen.add(key);
    });
}

/** A price the backend returned for an answer (read live from "أسعارنا"); null when there is none. */
export const answerPrice = (option) => (option?.price && Number(option.price.amount) > 0 ? option.price : null);

/**
 * The chosen answers that carry a price, in path order, for the result page. One entry per answer:
 * prices are never added up (an answer's price is not the service's total).
 */
export const pricedAnswers = (flow, answers) =>
  answered(flow, answers)
    .filter(({ option }) => answerPrice(option))
    .map(({ question, option }) => ({ question, option, price: answerPrice(option) }));
