import type {
  AnswerClass,
  CandidateAnswer,
  DimensionScores,
  ExperienceLevel,
  InterviewQuestion,
  QuestionDifficulty,
  QuestionEvaluation,
  UserProfile,
} from '../types';
import { callAI } from './geminiService';
import {
  QUESTION_TREE,
  difficultyFor,
  fallbackVariantsFor,
  reserveQuestions,
  type FallbackContext,
  type FallbackQuestion,
  type InterviewSlot,
} from '../data/questionTree';
import { pickReplacementGeneralQuestion } from '../data/generalQuestionsDb';
import {
  analyzeAnswerLocally,
  contextForPrompt,
  type AnswerAnalysis,
  type InterviewContext,
} from './interviewContext';
import { QuestionHistory } from './questionHistory';
import { buildLocalAcknowledgement, sanitizeAcknowledgement, type LastTurn } from './conversation';
import { EXPERIENCE_EXPECTATIONS, type ResumeContext } from './resumeContext';
import {
  CLASS_CAP,
  computeQuestionScore,
  isAnswerClass,
  relevantDimensions,
  validateDimensionScores,
} from './scoringEngine';

/**
 * INTERVIEW AI SERVICE LAYER
 *
 * The interview engine (InterviewChamber) only calls the functions exported here:
 *
 *   generateQuestion(...)          fresh question for a question-tree node
 *   generateFollowUp(...)          same, but explicitly built on the previous answer
 *   analyzeAnswer(...)             instant local analysis of an answer (no network)
 *   evaluateAnswer(...)            structured 0-10 evaluation of one answer
 *   generateInterviewSummary(...)  narrative for the final report
 *
 * Provider details (Gemini / OpenAI-compatible HTTP, keys, models) stay in
 * geminiService.callAI(). Every function degrades to a local fallback, so a
 * failed or missing AI call can never crash the interview.
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractJson<T = any>(text: string): T | null {
  if (!text) return null;
  const cleaned = text.replace(/```json|```/gi, '').trim();
  const start = cleaned.search(/[\[{]/);
  if (start === -1) return null;
  const open = cleaned[start];
  const close = open === '{' ? '}' : ']';
  const end = cleaned.lastIndexOf(close);
  if (end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}

/** One call, and a single retry only if the reply was not valid JSON. */
async function callJson<T>(prompt: string, temperature: number): Promise<{ data: T; model: string } | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await callAI(attempt === 0 ? prompt : `${prompt}\n\nReturn ONLY the JSON object. No prose, no markdown.`, {
      temperature,
      json: true,
    });
    const data = extractJson<T>(res.text);
    if (data) return { data, model: res.model };
  }
  return null;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const asStringArray = (v: unknown, max: number, maxLen = 220): string[] =>
  Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => clip(String(x).trim(), maxLen)).slice(0, max) : [];

function wordsOf(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// ---------------------------------------------------------------------------
// 1. QUESTION GENERATION (always validated by the application before it is shown)
// ---------------------------------------------------------------------------

export interface QuestionRequest {
  slot: InterviewSlot;
  resume: ResumeContext;
  profile: UserProfile;
  ctx: InterviewContext;
  /** Interview-level history used by the duplicate guard */
  history: QuestionHistory;
  /** 1-based number of the question being created */
  questionNumber: number;
  /**
   * What happened on the previous question. undefined for the first question.
   * A skipped turn carries no answer: it never produces a follow-up or praise.
   */
  lastTurn?: LastTurn;
}

const SENIOR_ONLY = /(production|on-?call|your team of|years of professional|managed a team|incident|post-?mortem|stakeholder)/i;

const TECH_NODES = ['project.technologies', 'project.architecture', 'project.implementation', 'skills.programming', 'skills.frameworks', 'skills.databases'];

/** Fallback context built from the resume and what the candidate already said. */
function fallbackContext(req: QuestionRequest, slot: InterviewSlot): FallbackContext {
  const project = slot.projectIndex !== undefined ? req.resume.projects[slot.projectIndex] : undefined;
  return {
    level: req.resume.experienceLevel,
    projectName: project?.name ?? req.ctx.projectsDiscussed[0] ?? '',
    projectTech: project?.technologies ?? [],
    skills: req.resume.skills,
    mentionedTech: req.ctx.technologiesMentioned,
    roleHint: req.resume.hasWorkExperience ? 'role' : 'internship',
  };
}

/**
 * If the slot's topic was already covered (for example a resume with a single
 * project), switches to another uncovered node of the same branch, then of the
 * other technical branches. Returns the slot unchanged when it is still free.
 */
function resolveSlot(req: QuestionRequest): InterviewSlot {
  const { slot, history } = req;
  if (slot.hrQuestion || !history.isTopicCovered(slot.topicKey)) return slot;

  const pi = slot.projectIndex ?? 0;
  const nodes = Object.values(QUESTION_TREE);
  const order = [...nodes.filter((n) => n.branch === slot.branch), ...nodes.filter((n) => n.branch !== slot.branch)];
  for (const n of order) {
    const projectIndex = n.branch === 'project' ? pi : undefined;
    const topicKey = projectIndex !== undefined ? `${n.id}#${projectIndex}` : n.id;
    if (!history.isTopicCovered(topicKey)) {
      return { ...slot, branch: n.branch, node: n.id, kind: n.kind, projectIndex, topicKey };
    }
  }
  return slot;
}

/** Contextual follow-up built only from what the candidate actually said (no AI needed). */
function localFollowUp(req: QuestionRequest, slot: InterviewSlot): (FallbackQuestion & { buildsOn: string }) | null {
  const turn = req.lastTurn;
  const a = turn?.analysis;
  if (!turn || turn.skipped || !a || a.wordCount < 6) return null;
  const project = slot.projectIndex !== undefined ? req.resume.projects[slot.projectIndex] : undefined;
  const projectName = a.projectMentions[0] || project?.name || '';

  if ((slot.node === 'project.overview' || slot.node === 'experience.role') && (a.interests.length || a.domains.length)) {
    // Prefer a subject over a bare language name ("AI" is more telling than "Python").
    const LANG = /^(python|java|javascript|typescript|c\+\+|c#|c|html|css|go|php|ruby|sql)$/i;
    const topic = a.interests.find((i) => !LANG.test(i)) || a.domains[0] || a.interests[0];
    return {
      text: projectName
        ? `You mentioned your interest in ${topic}. Could you tell me about ${projectName} and what your role was in it?`
        : `You mentioned your interest in ${topic}. Could you tell me about a project where you applied that, and what your role was?`,
      expectedKeyPoints: ['Project purpose', 'Own role', 'How it relates to the stated interest'],
      buildsOn: topic,
    };
  }
  if (TECH_NODES.includes(slot.node) && a.technologiesMentioned.length) {
    const tech = a.technologiesMentioned.find((t) => !['Python', 'Java', 'JavaScript', 'HTML', 'CSS'].includes(t)) || a.technologiesMentioned[0];
    return {
      text: `You mentioned ${tech}. Why did you choose it over the alternatives, and what limitations did you notice?`,
      expectedKeyPoints: ['Reason tied to requirements', 'Alternative considered', 'Limitation or trade-off'],
      buildsOn: tech,
    };
  }
  if (slot.branch === 'project' && a.incompleteItems.length) {
    const item = a.incompleteItems[0].replace(/^["']|["']$/g, '');
    return {
      text: `Earlier you said: "${item.length > 110 ? `${item.slice(0, 107)}...` : item}" If you had more time, how would you approach finishing that?`,
      expectedKeyPoints: ['Concrete approach', 'Technical steps', 'Priority and effort'],
      buildsOn: item,
    };
  }
  return null;
}

function buildQuestion(
  req: QuestionRequest,
  slot: InterviewSlot,
  fields: {
    text: string;
    expectedKeyPoints: string[];
    acknowledgement?: string;
    isFollowUp?: boolean;
    buildsOn?: string;
    targetFocus?: string;
    engineSource: 'LIVE_AI' | 'LOCAL_ADAPTIVE';
    modelUsed: string;
  }
): InterviewQuestion {
  const node = QUESTION_TREE[slot.node];
  return {
    id: `q${req.questionNumber}_${slot.node}`,
    index: req.questionNumber,
    questionText: fields.text,
    category: node.branch === 'project' ? 'project_deepdive' : node.branch === 'experience' ? 'resume_deepdive' : 'technical',
    kind: node.kind,
    difficulty: difficultyFor(req.resume.experienceLevel, slot.node),
    treeNode: slot.node,
    topicKey: slot.topicKey,
    targetFocus: `[${node.branch.toUpperCase()} // ${fields.targetFocus ? clip(fields.targetFocus, 40) : node.label}]`,
    expectedKeyPoints: fields.expectedKeyPoints,
    estimatedTimeSec: 120,
    phase: 'technical_resume',
    acknowledgement: fields.acknowledgement || undefined,
    buildsOn: fields.buildsOn ? clip(fields.buildsOn, 160) : undefined,
    isFollowUp: fields.isFollowUp || undefined,
    engineSource: fields.engineSource,
    modelUsed: fields.modelUsed,
  };
}

/** Application-level validation: id, text, semantic similarity and topic coverage. */
const acceptable = (req: QuestionRequest, slot: InterviewSlot, text: string) =>
  text.trim().length >= 12 && req.history.check({ text, topicKey: slot.topicKey }).ok;

/**
 * Local (no network) production of a valid question for a slot. Tries a
 * contextual follow-up first, then every wording of the node, then generic
 * reserve questions, then a database question. Returns the first one that passes
 * the duplicate guard.
 */
function buildLocalQuestion(req: QuestionRequest, slot: InterviewSlot, allowFollowUp = true): InterviewQuestion {
  const ack = buildLocalAcknowledgement(req.lastTurn);
  const ackNoHook = buildLocalAcknowledgement(req.lastTurn, { withHook: false });
  const fbc = fallbackContext(req, slot);
  const base = { acknowledgement: ack, engineSource: 'LOCAL_ADAPTIVE' as const, modelUsed: 'Resume-grounded local templates' };

  if (allowFollowUp) {
    const fu = localFollowUp(req, slot);
    if (fu && acceptable(req, slot, fu.text)) {
      return buildQuestion(req, slot, { ...base, acknowledgement: ackNoHook, text: fu.text, expectedKeyPoints: fu.expectedKeyPoints, isFollowUp: true, buildsOn: fu.buildsOn });
    }
  }
  for (const v of fallbackVariantsFor(slot.node, fbc)) {
    if (acceptable(req, slot, v.text)) return buildQuestion(req, slot, { ...base, text: v.text, expectedKeyPoints: v.expectedKeyPoints });
  }
  for (const v of reserveQuestions(fbc)) {
    if (acceptable(req, slot, v.text)) return buildQuestion(req, slot, { ...base, text: v.text, expectedKeyPoints: v.expectedKeyPoints });
  }

  // Every technical wording is used: fall back to an unused database question.
  const db = pickReplacementGeneralQuestion(req.questionNumber, {
    experienceLevel: req.resume.experienceLevel,
    isAcceptable: (c) => req.history.check({ id: c.id, text: c.text, topicKey: c.topicKey }).ok,
  });
  if (db) return { ...db, acknowledgement: ack || undefined };

  return buildQuestion(req, slot, {
    ...base,
    text: `Is there anything else about your experience that you would like to add? (${req.questionNumber})`,
    expectedKeyPoints: ['Relevant additional experience'],
  });
}

function answerBrief(a?: AnswerAnalysis) {
  if (!a) return {};
  return {
    technologies: a.technologiesMentioned,
    interests: a.interests,
    domains: a.domains,
    education: a.education,
    projectsReferred: a.projectMentions,
    unfinishedStatements: a.incompleteItems,
    reasonsGiven: a.reasonsGiven,
    wordCount: a.wordCount,
  };
}

async function generateViaAI(req: QuestionRequest, slot: InterviewSlot, forceFollowUp: boolean, rejected: string[]): Promise<InterviewQuestion | null> {
  const { resume, profile, ctx, lastTurn } = req;
  const node = QUESTION_TREE[slot.node];
  const level: ExperienceLevel = resume.experienceLevel;
  const project = slot.projectIndex !== undefined ? resume.projects[slot.projectIndex] : undefined;
  const difficulty = difficultyFor(level, slot.node);
  const answered = !!lastTurn && !lastTurn.skipped && !!lastTurn.answer;

  const prompt = `
You are a warm, professional human interviewer in a SPOKEN interview with ${profile.name || 'the candidate'} for "${profile.targetRole}". You listen and respond to what they actually say.

CANDIDATE LEVEL: ${EXPERIENCE_EXPECTATIONS[level]}

RESUME (the ONLY source of facts about the candidate):
"""
${resume.resumeSnippet || '(no resume text provided)'}
"""
Skills listed: ${resume.skills.join(', ') || '(none listed)'}
${project ? `Focus project for this slot: "${project.name}" (technologies in it: ${project.technologies.join(', ') || 'not listed'})` : 'No project section could be parsed. Use only what the resume text says.'}

INTERVIEW MEMORY:
${JSON.stringify(contextForPrompt(ctx))}

PREVIOUS QUESTION AND ANSWER:
${
  answered
    ? `Answer given: """${clip(lastTurn!.answer!, 900)}"""\nWhat was detected in it: ${JSON.stringify(answerBrief(lastTurn!.analysis))}`
    : 'There is no previous answer to react to. Do not refer to one.'
}

QUESTIONS ALREADY ASKED (never repeat or reword these, even partly):
${JSON.stringify(req.history.askedQuestions().map((q) => clip(q, 160)))}
${rejected.length ? `\nREJECTED just now for being a duplicate. Do not produce anything similar: ${JSON.stringify(rejected)}` : ''}

COVERAGE AREA THIS QUESTION MUST SERVE: "${node.label}" (${node.branch}).
Intent: ${node.intent}
Target difficulty: ${difficulty}.

DECIDE THE MODE
- "followup": the previous answer contains something genuinely worth exploring (a technology choice, a stated reason, an unfinished feature, a claim, a stated interest or project) AND exploring it serves the coverage area above. Build the question directly on the candidate's own words.${forceFollowUp ? ' You MUST use this mode.' : ''}
- "next": there is nothing useful to explore, or the previous answer was already complete. Acknowledge briefly and open the coverage area naturally. Do NOT force a follow-up just because you can.
A follow-up counts as one of a fixed number of questions, so keep it inside the coverage area.

RULES
- Exactly ONE question, max 45 words, natural spoken English.
- Never invent projects, companies, technologies, certifications, roles or results. Only use the resume and what the candidate said.
- Do not ask for a plain list of things already mentioned (for example "what technologies did you use" when they are known). Ask why, alternatives, limitations, trade-offs, debugging, improvements.
- Level: ${level === 'fresher' ? 'this is a fresher. Do NOT assume production systems, on-call duty, leading people or professional deadlines.' : 'match the depth expected for this experience.'}
- "acknowledgement": max 25 words, spoken before the question, grounded in something the candidate really said (for example "You mentioned your interest in AI."). Not a question. Vary the wording; do not start every time with the same phrase.
  Praise ONLY when the answer was substantive and relevant. If it was thin or incomplete stay neutral ("Thanks for that.") or make the question ask them to elaborate. If part of it was wrong, say "Let's clarify that part." Never say "Good answer" or "Excellent" by habit.
  If there is no previous answer, return an empty string.

Return ONLY JSON:
{"mode":"followup"|"next","acknowledgement":"...","question":"...","targetFocus":"short topic","expectedKeyPoints":["3 specific points a good answer covers"],"buildsOn":"what the candidate said that this builds on, or empty string"}
`;

  const result = await callJson<{
    mode?: string;
    acknowledgement?: string;
    question?: string;
    targetFocus?: string;
    expectedKeyPoints?: string[];
    buildsOn?: string;
  }>(prompt, 0.6);
  const text = result?.data?.question?.trim();
  if (!result || !text || text.length < 15 || text.length > 420) return null;
  if (level === 'fresher' && SENIOR_ONLY.test(text)) return null;

  const wantsFollowUp = result.data.mode === 'followup' && answered && (lastTurn!.analysis?.wordCount ?? 0) >= 6;
  const points = asStringArray(result.data.expectedKeyPoints, 4);
  const ack = sanitizeAcknowledgement(result.data.acknowledgement, lastTurn) ?? buildLocalAcknowledgement(lastTurn);

  return buildQuestion(req, slot, {
    text,
    expectedKeyPoints: points.length ? points : fallbackVariantsFor(slot.node, fallbackContext(req, slot))[0].expectedKeyPoints,
    acknowledgement: ack,
    isFollowUp: wantsFollowUp,
    buildsOn: result.data.buildsOn,
    targetFocus: result.data.targetFocus,
    engineSource: 'LIVE_AI',
    modelUsed: result.model,
  });
}

async function produceQuestion(req: QuestionRequest, forceFollowUp: boolean): Promise<InterviewQuestion> {
  const slot = resolveSlot(req);

  // After a skip there is no answer: stay local so the skip is instant and nothing is built on a missing answer.
  if (req.lastTurn?.skipped) return buildLocalQuestion(req, slot, false);

  const rejected: string[] = [];
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const q = await generateViaAI(req, slot, forceFollowUp, rejected);
      if (!q) break; // invalid reply: local fallback
      const verdict = req.history.check({ text: q.questionText, topicKey: slot.topicKey });
      if (verdict.ok) return q;
      rejected.push(clip(q.questionText, 160)); // duplicate / too similar: retry once with the rejected text listed
    }
  } catch (err: any) {
    console.warn(`question generation fallback (${err?.message || 'AI unavailable'})`);
  }
  return buildLocalQuestion(req, slot, true);
}

/**
 * Next question for a tree slot. The AI decides whether to build on the
 * candidate's last answer or open the slot's topic directly. The result has
 * ALWAYS passed the duplicate guard. Never throws.
 */
export async function generateQuestion(req: QuestionRequest): Promise<InterviewQuestion> {
  return produceQuestion(req, false);
}

/** Same as generateQuestion but requires the question to build on the previous answer. Never throws. */
export async function generateFollowUp(req: QuestionRequest): Promise<InterviewQuestion> {
  return produceQuestion(req, true);
}

// ---------------------------------------------------------------------------
// 2. ANSWER ANALYSIS (local, instant)
// ---------------------------------------------------------------------------

export function analyzeAnswer(question: InterviewQuestion, answer: string, knownProjects: string[] = []): AnswerAnalysis {
  return analyzeAnswerLocally(answer, question, knownProjects);
}

// ---------------------------------------------------------------------------
// 3. ANSWER EVALUATION
// ---------------------------------------------------------------------------

export interface EvaluateRequest {
  question: InterviewQuestion;
  answer: CandidateAnswer;
  questionNumber: number;
  profile: UserProfile;
  resume: ResumeContext;
}

const DIM_RUBRIC: Record<keyof DimensionScores, string> = {
  hr_soft_skill: 'HR / soft skills: self-awareness, relevance to the question, maturity, professionalism',
  technical_depth: 'technical depth AND accuracy: correct concepts, completeness, practical reasoning',
  project_understanding: 'project understanding: implementation knowledge, decisions made and why, own contribution',
  behavioral_fit: 'behavioral fit: ownership, problem solving, adaptability, structure (situation, action, result)',
  communication: 'communication: clarity, structure, directly answers the question',
  confidence: 'confidence: decisiveness and ownership of statements, without bluffing',
};

function buildEvalPrompt(req: EvaluateRequest): string {
  const { question, answer, resume } = req;
  const kind = question.kind ?? 'technical';
  const dims = relevantDimensions(kind);
  return `
You are a fair, consistent interview evaluator. Evaluate ONE answer.

CANDIDATE LEVEL / EXPECTATIONS: ${EXPERIENCE_EXPECTATIONS[resume.experienceLevel]}
QUESTION TYPE: ${kind} | DIFFICULTY: ${question.difficulty ?? 'medium'} | TOPIC: ${question.targetFocus}
RESUME FACTS (do not assume anything beyond them): ${resume.skills.join(', ') || 'n/a'}; projects: ${resume.projects.map((p) => p.name).join(', ') || 'n/a'}

QUESTION: "${question.questionText}"
POINTS A GOOD ANSWER CAN COVER (guide, not a checklist): ${question.expectedKeyPoints.join('; ')}
CANDIDATE ANSWER (speech-to-text, may contain recognition errors): "${answer.transcript}"

STEP 1 - classify the answer as exactly one of:
irrelevant | incorrect | incomplete | partially_correct | correct_shallow | correct_detailed | excellent
(irrelevant = does not address the question; incorrect = main claims are wrong; incomplete = cut off / mostly missing;
partially_correct = some right, important parts wrong or missing; correct_shallow = right but no depth or example;
correct_detailed = right with reasoning/examples; excellent = right, deep, practical, well structured.)

STEP 2 - rate ONLY these dimensions from 0 to 10 (${dims.join(', ')}):
${dims.map((d) => `- ${d}: ${DIM_RUBRIC[d]}`).join('\n')}
Scale: 1-2 very poor, 3-4 below expectations, 5-6 basic/acceptable, 7-8 good, 9 excellent, 10 exceptional.

RELIABILITY RULES
- Judge substance, not length or buzzwords. A short correct answer is not penalised; a long confident but wrong answer is not rewarded.
- Never credit things the candidate did not say. Never invent experience.
- Calibrate to the candidate's level (a fresher with a correct fundamental explanation can score 7-8).
- Every score must be justified by something in the answer.

STEP 3 - write feedback grounded in the answer. "missedTechnicalPoints": important points expected for THIS question that the answer lacks (empty array if none; do not invent irrelevant points).
"modelAnswer": a direct, accurate, realistic answer (max 110 words) suited to the level. If the question refers to the candidate's own project/experience, describe how a strong answer would be structured and use only resume facts. It is a reference, not the only valid answer.
"improvementPlan": 1-2 sentences, specific and actionable, based on this answer's actual weaknesses.

Return ONLY JSON:
{"answerClass":"...","dimensions":{${dims.map((d) => `"${d}":0`).join(',')}},"feedback":"2-3 sentences","strengths":["..."],"weaknesses":["..."],"missedTechnicalPoints":["..."],"modelAnswer":"...","improvementPlan":"..."}
`;
}

/** Local estimate used only when the AI evaluation is unavailable. Deliberately conservative. */
function evaluateLocally(req: EvaluateRequest): QuestionEvaluation {
  const { question, answer, questionNumber } = req;
  const kind = question.kind ?? 'technical';
  const text = answer.transcript.trim();
  const words = wordsOf(text);
  const analysis = analyzeAnswerLocally(text, question);
  const missing = analysis.possiblyMissing;
  const total = Math.max(1, question.expectedKeyPoints.length);
  const coverage = (total - missing.length) / total;

  let answerClass: AnswerClass = 'incomplete';
  if (words >= 12) answerClass = coverage < 0.34 ? 'partially_correct' : 'correct_shallow';
  if (words < 8) answerClass = 'incomplete';

  const base = Math.min(CLASS_CAP[answerClass], 2 + coverage * 4 + Math.min(words, 80) / 40);
  const raw: Partial<DimensionScores> = {};
  for (const d of relevantDimensions(kind)) raw[d] = base;
  const scores = validateDimensionScores(raw, kind, answerClass, words);

  return {
    questionId: question.id,
    questionNumber,
    questionText: question.questionText,
    candidateTranscript: text,
    questionKind: kind,
    difficulty: (question.difficulty ?? 'medium') as QuestionDifficulty,
    skipped: false,
    answerClass,
    scores,
    score: computeQuestionScore(scores, kind),
    feedback:
      'Estimated locally from answer length and coverage of expected points, because the AI evaluator was unavailable. Connect a working API key for a full, content-aware evaluation.',
    strengths: words >= 40 ? ['Gave a reasonably developed answer.'] : [],
    weaknesses: missing.length ? ['Several expected points were not mentioned.'] : [],
    missedTechnicalPoints: missing,
    modelAnswer: `A strong answer would cover: ${question.expectedKeyPoints.join('; ')}.`,
    improvementPlan: missing.length
      ? `Practise answering this type of question while explicitly covering: ${missing.slice(0, 3).join('; ')}.`
      : 'Add a concrete example and a reason behind each decision you mention.',
    engineSource: 'LOCAL_ADAPTIVE',
  };
}

// Evaluations run one at a time in the background while the interview continues.
// This keeps free-tier rate limits happy and never blocks the next question.
let evalQueue: Promise<unknown> = Promise.resolve();

/** Evaluates one answer exactly once (plus one JSON-format retry). Never throws. */
export function evaluateAnswer(req: EvaluateRequest): Promise<QuestionEvaluation> {
  const run = async (): Promise<QuestionEvaluation> => {
    const text = req.answer.transcript.trim();
    if (!text) return evaluateLocally(req);
    try {
      const result = await callJson<{
        answerClass?: string;
        dimensions?: Record<string, unknown>;
        feedback?: string;
        strengths?: unknown;
        weaknesses?: unknown;
        missedTechnicalPoints?: unknown;
        modelAnswer?: string;
        improvementPlan?: string;
      }>(buildEvalPrompt(req), 0.2);

      if (!result || !isAnswerClass(result.data.answerClass) || result.data.answerClass === 'skipped') {
        return evaluateLocally(req);
      }
      const d = result.data;
      const kind = req.question.kind ?? 'technical';
      const answerClass = d.answerClass as AnswerClass;
      const scores = validateDimensionScores(d.dimensions, kind, answerClass, wordsOf(text));

      return {
        questionId: req.question.id,
        questionNumber: req.questionNumber,
        questionText: req.question.questionText,
        candidateTranscript: text,
        questionKind: kind,
        difficulty: (req.question.difficulty ?? 'medium') as QuestionDifficulty,
        skipped: false,
        answerClass,
        scores,
        score: computeQuestionScore(scores, kind),
        feedback: clip(String(d.feedback || '').trim() || 'No feedback returned.', 700),
        strengths: asStringArray(d.strengths, 4),
        weaknesses: asStringArray(d.weaknesses, 4),
        missedTechnicalPoints: asStringArray(d.missedTechnicalPoints, 5),
        modelAnswer: clip(String(d.modelAnswer || '').trim(), 900),
        improvementPlan: clip(String(d.improvementPlan || '').trim(), 400),
        engineSource: 'LIVE_AI',
      };
    } catch (err: any) {
      console.warn(`evaluateAnswer fallback (${err?.message || 'AI unavailable'})`);
      return evaluateLocally(req);
    }
  };

  const next = evalQueue.then(run, run);
  evalQueue = next.catch(() => undefined);
  return next;
}

// ---------------------------------------------------------------------------
// 4. FINAL SUMMARY (narrative only: numbers come from the scoring engine)
// ---------------------------------------------------------------------------

export interface SummaryRequest {
  profile: UserProfile;
  resume: ResumeContext;
  evaluations: QuestionEvaluation[];
  overallScore: number;
  verdict: string;
  terminated: boolean;
  terminationReason?: string;
}

export interface InterviewSummary {
  verdictSummary: string;
  topStrengths: string[];
  criticalWeaknesses: string[];
  fourteenDayPlan: { day: string; task: string; focus: string }[];
  modelUsed?: string;
  engineSource: 'LIVE_AI' | 'LOCAL_ADAPTIVE';
}

function topByFrequency(lists: string[][], max: number): string[] {
  const seen = new Map<string, number>();
  lists.flat().forEach((s) => seen.set(s, (seen.get(s) ?? 0) + 1));
  return [...seen.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([s]) => s);
}

function summarizeLocally(req: SummaryRequest): InterviewSummary {
  const answered = req.evaluations.filter((e) => !e.skipped);
  const strengths = topByFrequency(answered.map((e) => e.strengths), 3);
  const weaknesses = topByFrequency(req.evaluations.map((e) => e.weaknesses), 3);
  const weakest = [...answered].sort((a, b) => a.score - b.score)[0];
  const missed = topByFrequency(answered.map((e) => e.missedTechnicalPoints), 4);

  return {
    verdictSummary: req.terminated
      ? `The interview ended early (${req.terminationReason ?? 'integrity violations'}). Based on the ${answered.length} answered question(s), the overall score is ${req.overallScore}/10 (${req.verdict}).`
      : `Overall score ${req.overallScore}/10 (${req.verdict}) across ${req.evaluations.length} questions, calculated from per-question scores. See the question breakdown for specifics.`,
    topStrengths: strengths.length ? strengths : ['No standout strengths could be identified from the available evaluations.'],
    criticalWeaknesses: weaknesses.length ? weaknesses : ['No consistent weakness pattern was identified.'],
    fourteenDayPlan: [
      { day: 'Day 1-4', task: weakest ? `Re-answer "${clip(weakest.questionText, 90)}" out loud, covering: ${weakest.missedTechnicalPoints.slice(0, 3).join('; ') || 'a concrete example and reasoning'}.` : 'Record yourself answering common interview questions and review clarity.', focus: 'Weakest Answer' },
      { day: 'Day 5-8', task: missed.length ? `Study and practise explaining: ${missed.join('; ')}.` : 'Revise the fundamentals of the technologies on your resume.', focus: 'Missed Technical Points' },
      { day: 'Day 9-11', task: 'Practise explaining each project as: problem, your contribution, technology choices with alternatives, challenges, improvements.', focus: 'Project Storytelling' },
      { day: 'Day 12-14', task: 'Do two full timed mock interviews and compare scores with this report.', focus: 'Mock Practice' },
    ],
    engineSource: 'LOCAL_ADAPTIVE',
  };
}

export async function generateInterviewSummary(req: SummaryRequest): Promise<InterviewSummary> {
  const answered = req.evaluations.filter((e) => !e.skipped);
  if (!answered.length) return summarizeLocally(req);

  const lines = req.evaluations
    .map(
      (e) =>
        `Q${e.questionNumber} [${e.questionKind}] score ${e.score}/10, ${e.answerClass}${e.skipped ? ' (skipped)' : ''}: weaknesses=${JSON.stringify(e.weaknesses.slice(0, 2))}; missed=${JSON.stringify(e.missedTechnicalPoints.slice(0, 2))}; strengths=${JSON.stringify(e.strengths.slice(0, 2))}`
    )
    .join('\n');

  const prompt = `
You are writing the closing summary of an interview report for ${req.profile.name || 'the candidate'} (${EXPERIENCE_EXPECTATIONS[req.resume.experienceLevel].split('.')[0]}).
The scores below were already calculated by the application. Do NOT change, recompute or contradict them.
Overall score: ${req.overallScore}/10. Verdict: ${req.verdict}. ${req.terminated ? `The interview was TERMINATED: ${req.terminationReason}.` : 'The interview was completed.'}

Per-question results:
${lines}

Write only from this evidence. Do not invent experience or facts. Professional, specific, constructive.
Return ONLY JSON:
{"verdictSummary":"2-3 sentences","topStrengths":["up to 3"],"criticalWeaknesses":["up to 3"],"fourteenDayPlan":[{"day":"Day 1-4","task":"specific actionable task based on the weaknesses above","focus":"short label"},{"day":"Day 5-8","task":"...","focus":"..."},{"day":"Day 9-11","task":"...","focus":"..."},{"day":"Day 12-14","task":"...","focus":"..."}]}
`;
  try {
    const result = await callJson<{
      verdictSummary?: string;
      topStrengths?: unknown;
      criticalWeaknesses?: unknown;
      fourteenDayPlan?: { day?: string; task?: string; focus?: string }[];
    }>(prompt, 0.3);
    if (!result) return summarizeLocally(req);

    const plan = (result.data.fourteenDayPlan || [])
      .filter((p) => p && p.task)
      .slice(0, 4)
      .map((p, i) => ({
        day: clip(String(p.day || ['Day 1-4', 'Day 5-8', 'Day 9-11', 'Day 12-14'][i]), 20),
        task: clip(String(p.task), 320),
        focus: clip(String(p.focus || 'Practice'), 40),
      }));
    const fallback = summarizeLocally(req);
    return {
      verdictSummary: clip(String(result.data.verdictSummary || fallback.verdictSummary), 700),
      topStrengths: asStringArray(result.data.topStrengths, 3).length ? asStringArray(result.data.topStrengths, 3) : fallback.topStrengths,
      criticalWeaknesses: asStringArray(result.data.criticalWeaknesses, 3).length ? asStringArray(result.data.criticalWeaknesses, 3) : fallback.criticalWeaknesses,
      fourteenDayPlan: plan.length >= 2 ? plan : fallback.fourteenDayPlan,
      modelUsed: result.model,
      engineSource: 'LIVE_AI',
    };
  } catch (err: any) {
    console.warn(`generateInterviewSummary fallback (${err?.message || 'AI unavailable'})`);
    return summarizeLocally(req);
  }
}
