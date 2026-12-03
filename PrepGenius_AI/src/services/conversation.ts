import type { AnswerAnalysis } from './interviewContext';

/**
 * Spoken-interviewer helpers: greeting, skip transitions and acknowledgements.
 *
 * Rules enforced here in code (not only in prompts):
 *  - a skipped question is never acknowledged like an answer and never praised;
 *  - praise ("great", "excellent", "good answer"...) is only allowed after a
 *    substantive answer;
 *  - an acknowledgement is never a question and never the same as the previous one;
 *  - spoken responses stay short; detailed feedback belongs in the final report.
 */

/** What happened on the previous question. */
export interface LastTurn {
  skipped: boolean;
  answer?: string;
  analysis?: AnswerAnalysis;
}

let lastSpoken = '';

function pick(options: string[]): string {
  const pool = options.filter((o) => o !== lastSpoken);
  const choice = pool[Math.floor(Math.random() * pool.length)] ?? options[0];
  lastSpoken = choice;
  return choice;
}

export const SKIP_TRANSITIONS = [
  "Alright, let's move on.",
  "Okay, let's move on to the next one.",
  "That's fine, let's move on.",
  "Alright, we'll move on.",
];

export function skipTransition(): string {
  return pick(SKIP_TRANSITIONS);
}

const PRAISE_RE = /\b(great|excellent|fantastic|perfect|well done|good answer|amazing|brilliant|impressive|awesome|wonderful|outstanding)\b/i;

export const isPraise = (s: string) => PRAISE_RE.test(s);

export const isSubstantive = (a?: AnswerAnalysis) => !!a && a.wordCount >= 35;

export const isStrong = (a?: AnswerAnalysis) =>
  !!a && a.wordCount >= 70 && (a.reasonsGiven.length > 0 || a.quantifiedClaims.length > 0 || a.technologiesMentioned.length >= 2);

function listPhrase(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * Grounded, non-judgemental acknowledgement used for database questions and
 * whenever the AI is unavailable. Returns '' when there is no previous turn.
 */
export function buildLocalAcknowledgement(turn?: LastTurn, opts: { withHook?: boolean } = {}): string {
  if (!turn) return '';
  if (turn.skipped) return skipTransition();

  const a = turn.analysis;
  if (!a || a.wordCount < 8) return pick(['Okay, thank you.', 'Alright, thanks.']);

  // When the next question itself starts from the candidate's words, repeating them here sounds robotic.
  const hook = opts.withHook === false
    ? ''
    : a.interests.length
    ? `You mentioned your interest in ${a.interests[0]}.`
    : a.technologiesMentioned.length
    ? `You mentioned ${listPhrase(a.technologiesMentioned.slice(0, 2))}.`
    : a.domains.length
    ? `You touched on ${a.domains[0]}.`
    : '';

  const lead = isStrong(a)
    ? pick(["That's a useful explanation.", "That's a helpful, concrete answer."])
    : isSubstantive(a)
    ? pick(['Thanks for explaining that.', 'I see, that helps me understand your experience.', 'Thanks, that gives me some context.'])
    : pick(['Okay, thanks.', 'I see.', 'Alright.']);

  return hook ? `${lead} ${hook}` : lead;
}

/**
 * Validates an acknowledgement produced by the AI. Returns the cleaned text,
 * or null when it must be replaced by the local one.
 */
export function sanitizeAcknowledgement(raw: string | undefined, turn?: LastTurn): string | null {
  if (!turn) return null; // nothing to acknowledge (first question)
  if (turn.skipped) return skipTransition(); // never trust the AI to word a skip
  let text = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return null;

  // an acknowledgement must not hide an extra question
  text = text
    .split(/(?<=[.!])\s+/)
    .filter((s) => !s.includes('?'))
    .join(' ')
    .trim();
  if (!text) return null;
  if (text.length > 220) text = text.slice(0, 220).replace(/\s+\S*$/, '').trim();

  if (isPraise(text) && !isSubstantive(turn.analysis)) return null; // praise needs evidence
  if (text === lastSpoken) return null;
  lastSpoken = text;
  return text;
}

export function buildGreeting(candidateName?: string): string {
  const name = (candidateName || '').trim().split(/\s+/)[0];
  const hello = name && name.toLowerCase() !== 'candidate' ? `Hello ${name}!` : 'Hello!';
  return `${hello} Welcome to PrepGenius AI. It's nice to meet you. I'll be conducting your interview today, with questions based on your background, projects and skills. Take your time with your answers, and let's have a conversation. Let's get started.`;
}

export const CLOSING_LINE = "Thank you, that brings us to the end of the interview. I'm preparing your report now.";
