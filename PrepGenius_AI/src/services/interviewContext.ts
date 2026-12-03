import type { ExperienceLevel, InterviewQuestion } from '../types';
import { extractTechnologies, type ResumeContext } from './resumeContext';

/**
 * Conversation memory for one interview.
 *
 * Only compact, relevant facts are kept (and sent to the AI) rather than the
 * entire transcript on every call.
 *
 * A SKIPPED question is not an answer. It is stored only as
 * { status: 'skipped', question, score: 0 } in `skipped` and never touches claims,
 * technologies, topics, strengths, weaknesses, answered points or follow-up candidates.
 */

export interface AnswerAnalysis {
  wordCount: number;
  technologiesMentioned: string[];
  /** Statements about unfinished / dropped work, e.g. "SMS notifications were not completed" */
  incompleteItems: string[];
  /** Short reasons the candidate gave ("because it was lightweight") */
  reasonsGiven: string[];
  /** Result / outcome statements that contain numbers */
  quantifiedClaims: string[];
  /** Short sentences worth following up on */
  followUpCandidates: string[];
  /** Points the question expected that the answer does not seem to touch (keyword overlap only) */
  possiblyMissing: string[];
  /** Things the candidate said they are interested in ("AI", "cybersecurity") */
  interests: string[];
  /** Technical domains the candidate referred to ("machine learning", "networking") */
  domains: string[];
  /** Education / stage statements ("final-year computer science student") */
  education: string[];
  /** Resume projects the candidate referred to by name */
  projectMentions: string[];
  isShort: boolean;
}

export interface QAEntry {
  questionNumber: number;
  treeNode: string;
  question: string;
  answer: string;
  analysis: AnswerAnalysis;
}

export interface SkippedRecord {
  status: 'skipped';
  question: string;
  score: 0;
  questionNumber: number;
}

export interface InterviewContext {
  experienceLevel: ExperienceLevel;
  currentStage: string;
  currentTopic: string;
  knownProjects: string[];
  topicsDiscussed: string[];
  technologiesMentioned: string[];
  projectsDiscussed: string[];
  claims: string[];
  answeredPoints: string[];
  missingPoints: string[];
  followUpCandidates: string[];
  interestingPoints: string[];
  followUpsUsed: string[];
  strengthsObserved: string[];
  weaknessesObserved: string[];
  /** Answered questions only */
  history: QAEntry[];
  /** Skipped questions: no evidence about the candidate */
  skipped: SkippedRecord[];
}

export function createInterviewContext(resume: ResumeContext): InterviewContext {
  return {
    experienceLevel: resume.experienceLevel,
    currentStage: 'opening',
    currentTopic: '',
    knownProjects: resume.projects.map((p) => p.name),
    topicsDiscussed: [],
    technologiesMentioned: [],
    projectsDiscussed: [],
    claims: [],
    answeredPoints: [],
    missingPoints: [],
    followUpCandidates: [],
    interestingPoints: [],
    followUpsUsed: [],
    strengthsObserved: [],
    weaknessesObserved: [],
    history: [],
    skipped: [],
  };
}

// ---------------------------------------------------------------------------
// Local answer analysis (instant, deterministic, no network)
// ---------------------------------------------------------------------------

const INCOMPLETE_RE =
  /(didn['’]?t|did not|could not|couldn['’]?t|wasn['’]?t able|was not able|not (?:able|completed|implemented|finished|done)|never (?:finished|completed|implemented)|planned (?:to|but)|wanted to|ran out of|lack of time|due to time|because of time|no time|left (?:it|that) out|future scope|in the future)/i;

const REASON_RE = /(because|since|as it was|so that|that is why|that's why|reason (?:was|is)|due to|in order to)\s+([^.;\n]{6,110})/gi;

const INTEREST_RE =
  /(?:interested in|passionate about|(?:i|we) (?:love|enjoy|like)|fascinated by|curious about|focus(?:ed|ing)? on|specializ(?:e|ed|ing) in|keen on)\s+([^.,;\n]{2,60})/gi;

const EDUCATION_RE =
  /\b((?:final|pre-final|third|second|first)[- ]year(?:\s+[a-z.]+){0,3}\s+student|(?:b\.?\s?tech|m\.?\s?tech|b\.?\s?e|b\.?\s?sc|m\.?\s?sc|bca|mca|mba)\b[^.,;\n]{0,40}|(?:computer science|information technology|electronics|cse|ece)[^.,;\n]{0,30}|(?:recent\s+)?graduate|student)/gi;

const DOMAINS: [string, RegExp][] = [
  ['machine learning', /\b(machine learning|\bml\b)/i],
  ['artificial intelligence', /\b(artificial intelligence|\bai\b)/i],
  ['deep learning', /\bdeep learning\b/i],
  ['data science', /\bdata (science|analysis|analytics)\b/i],
  ['cybersecurity', /\b(cyber ?security|information security|ethical hacking|penetration testing)\b/i],
  ['networking', /\bnetwork(ing|s)?\b/i],
  ['web development', /\b(web development|web dev|full[- ]?stack|front[- ]?end|back[- ]?end)\b/i],
  ['mobile development', /\b(android|ios|mobile app|flutter|react native)\b/i],
  ['cloud', /\b(cloud|aws|azure|gcp|devops)\b/i],
  ['IoT / embedded', /\b(iot|embedded|arduino|raspberry pi)\b/i],
  ['computer vision', /\b(computer vision|opencv|image processing)\b/i],
  ['NLP', /\b(nlp|natural language)\b/i],
  ['databases', /\b(database|sql|dbms)\b/i],
];

function sentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);
}

const STOP = new Set([
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'is', 'are', 'was', 'were', 'be', 'it', 'that', 'this',
  'how', 'what', 'why', 'your', 'you', 'their', 'from', 'at', 'as', 'by', 'about', 'would', 'could', 'should', 'did', 'do',
]);

function keywords(text: string): string[] {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9+#.\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 3 && !STOP.has(w))
    )
  );
}

const cleanPhrase = (s: string) => s.replace(/\b(and|or|the|a|an)\s*$/i, '').replace(/\s+/g, ' ').trim();

export function analyzeAnswerLocally(answer: string, question: InterviewQuestion, knownProjects: string[] = []): AnswerAnalysis {
  const clean = (answer || '').trim();
  const wordCount = clean.split(/\s+/).filter(Boolean).length;
  const sents = sentences(clean);

  const incompleteItems = sents.filter((s) => INCOMPLETE_RE.test(s)).slice(0, 3);

  const reasonsGiven: string[] = [];
  let m: RegExpExecArray | null;
  const re = new RegExp(REASON_RE.source, 'gi');
  while ((m = re.exec(clean)) && reasonsGiven.length < 3) {
    reasonsGiven.push(`${m[1]} ${m[2]}`.trim());
  }

  const quantifiedClaims = sents
    .filter((s) => /\d/.test(s) && /(%|percent|users|ms|seconds|requests|reduced|improved|increased|faster|records|queries)/i.test(s))
    .slice(0, 3);

  const technologiesMentioned = extractTechnologies(clean);

  const interests: string[] = [];
  const ire = new RegExp(INTEREST_RE.source, 'gi');
  while ((m = ire.exec(clean)) && interests.length < 3) {
    // "Python and AI" -> two interests; stop at clause words such as "but" / "where" / "which"
    const clause = m[1].split(/\bbut\b|\bwhere\b|\bwhich\b|\bso\b/i)[0];
    for (const part of clause.split(/\s*,\s*|\s+and\s+/i)) {
      const phrase = cleanPhrase(part);
      if (phrase.length > 1 && interests.length < 3 && !interests.includes(phrase)) interests.push(phrase);
    }
  }

  const education: string[] = [];
  const ere = new RegExp(EDUCATION_RE.source, 'gi');
  while ((m = ere.exec(clean)) && education.length < 2) {
    const e = m[1].trim();
    if (e.length > 3 && !education.some((x) => x.toLowerCase() === e.toLowerCase())) education.push(e);
  }

  const domains = DOMAINS.filter(([, rx]) => rx.test(clean)).map(([name]) => name).slice(0, 4);

  const lower = clean.toLowerCase();
  const projectMentions = knownProjects.filter((p) => p && lower.includes(p.toLowerCase()));

  const possiblyMissing = (question.expectedKeyPoints || [])
    .filter((point) => {
      const kws = keywords(point);
      if (!kws.length) return false;
      const hits = kws.filter((k) => lower.includes(k)).length;
      return hits / kws.length < 0.25;
    })
    .slice(0, 4);

  const followUpCandidates = [
    ...incompleteItems.map((s) => `Unfinished: ${s}`),
    ...interests.map((i) => `Interest to explore: ${i}`),
    ...reasonsGiven.map((r) => `Reason to probe: ${r}`),
    ...technologiesMentioned.slice(0, 3).map((t) => `Technology to probe: ${t}`),
  ].slice(0, 6);

  return {
    wordCount,
    technologiesMentioned,
    incompleteItems,
    reasonsGiven,
    quantifiedClaims,
    followUpCandidates,
    possiblyMissing,
    interests,
    domains,
    education,
    projectMentions,
    isShort: wordCount < 25,
  };
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function pushUnique(list: string[], items: (string | undefined)[], max = 12) {
  for (const it of items) {
    const v = (it ?? '').trim();
    if (v && !list.some((x) => x.toLowerCase() === v.toLowerCase())) list.push(v);
  }
  while (list.length > max) list.shift();
}

/** Marks which question the conversation is currently on (does not record any answer). */
export function setCurrentQuestion(ctx: InterviewContext, q: InterviewQuestion, stage: string): void {
  ctx.currentTopic = q.treeNode || q.category;
  ctx.currentStage = stage;
  if (q.isFollowUp) pushUnique(ctx.followUpsUsed, [clip(q.questionText, 160)], 12);
}

/**
 * Records an ANSWERED question and returns its analysis.
 * Only call this when the candidate actually answered.
 */
export function recordAnswer(
  ctx: InterviewContext,
  question: InterviewQuestion,
  answer: string,
  questionNumber: number,
  projectName?: string
): AnswerAnalysis {
  const analysis = analyzeAnswerLocally(answer, question, ctx.knownProjects);

  ctx.history.push({
    questionNumber,
    treeNode: question.treeNode || question.category,
    question: question.questionText,
    answer: answer.trim(),
    analysis,
  });

  pushUnique(ctx.topicsDiscussed, [question.treeNode || question.category], 20);
  pushUnique(ctx.projectsDiscussed, [projectName, ...analysis.projectMentions], 6);
  pushUnique(ctx.technologiesMentioned, analysis.technologiesMentioned, 25);
  pushUnique(ctx.claims, analysis.quantifiedClaims.map((c) => clip(c, 140)), 8);
  pushUnique(ctx.missingPoints, analysis.possiblyMissing.map((p) => clip(p, 100)), 8);
  pushUnique(
    ctx.interestingPoints,
    [
      ...analysis.interests.map((i) => `interest: ${i}`),
      ...analysis.domains.map((d) => `domain: ${d}`),
      ...analysis.education.map((e) => `background: ${e}`),
      ...analysis.incompleteItems.map((i) => `unfinished: ${clip(i, 120)}`),
    ],
    14
  );
  // The freshest answer replaces older follow-up candidates, which go stale.
  ctx.followUpCandidates = analysis.followUpCandidates.map((c) => clip(c, 160));
  if (analysis.wordCount >= 60 && !analysis.possiblyMissing.length) {
    pushUnique(ctx.answeredPoints, [clip(question.targetFocus || question.questionText, 90)], 10);
  }
  return analysis;
}

/**
 * Records a SKIPPED question. Adds no evidence about the candidate: no claims,
 * technologies, topics, strengths, weaknesses, answered points or follow-up candidates.
 * Stale follow-up candidates from the previous answer are dropped so the next
 * question can not build on an answer that does not exist for this question.
 */
export function recordSkip(ctx: InterviewContext, question: InterviewQuestion, questionNumber: number): void {
  ctx.skipped.push({ status: 'skipped', question: question.questionText, score: 0, questionNumber });
  ctx.followUpCandidates = [];
}

/** Compact JSON-ready view of the context for prompts (last 3 answered exchanges only). */
export function contextForPrompt(ctx: InterviewContext) {
  return {
    experienceLevel: ctx.experienceLevel,
    currentStage: ctx.currentStage,
    currentTopic: ctx.currentTopic,
    topicsAlreadyCovered: ctx.topicsDiscussed.slice(-10),
    technologiesCandidateMentioned: ctx.technologiesMentioned.slice(-15),
    projectsDiscussed: ctx.projectsDiscussed,
    claimsMade: ctx.claims.slice(-5),
    interestingPoints: ctx.interestingPoints.slice(-8),
    possiblyMissingFromAnswers: ctx.missingPoints.slice(-5),
    followUpCandidates: ctx.followUpCandidates,
    followUpsAlreadyUsed: ctx.followUpsUsed.slice(-4),
    skippedQuestionsNotAnswers: ctx.skipped.map((s) => clip(s.question, 120)),
    lastAnsweredExchanges: ctx.history.slice(-3).map((h) => ({
      question: clip(h.question, 220),
      answer: clip(h.answer, 700),
    })),
  };
}
