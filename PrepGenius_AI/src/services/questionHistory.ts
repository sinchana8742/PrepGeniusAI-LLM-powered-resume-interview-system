/**
 * INTERVIEW-LEVEL QUESTION HISTORY
 *
 * The application (not the LLM) guarantees that a question is never asked twice
 * in one interview. Every candidate question, whether it comes from the database,
 * an AI generation or a local template, must pass check() BEFORE it is shown,
 * and is register()ed when it is shown.
 *
 * Checks, in order:
 *   1. same question id already used
 *   2. same text already used (after normalisation)
 *   3. semantically too similar to an earlier question (content-word overlap)
 *   4. the intended topic was already covered
 */

export interface QuestionCandidate {
  /** Stable id (database id for bank questions). Optional for generated ones. */
  id?: string;
  text: string;
  /** Coverage key, for example "project.technologies#0" or "hr.teamwork" */
  topicKey?: string;
}

export type RejectReason = 'duplicate_id' | 'duplicate_text' | 'too_similar' | 'topic_covered';

export type CheckResult = { ok: true } | { ok: false; reason: RejectReason; matched?: string };

export interface QuestionHistorySnapshot {
  asked_question_ids: string[];
  asked_questions: string[];
  asked_topics: string[];
}

// Words that carry no topical meaning in interview questions.
const NOISE = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'is', 'are', 'was', 'were', 'be', 'been', 'it', 'its',
  'that', 'this', 'these', 'those', 'as', 'at', 'by', 'from', 'about', 'into', 'than', 'then', 'so', 'if', 'but', 'any',
  'you', 'your', 'yours', 'me', 'my', 'we', 'our', 'i', 'they', 'their', 'them', 'he', 'she', 'his', 'her',
  'could', 'can', 'would', 'should', 'will', 'did', 'do', 'does', 'have', 'has', 'had', 'please', 'tell', 'explain', 'describe',
  'walk', 'through', 'little', 'bit', 'briefly', 'kindly', 'share', 'give', 'let', 'us', 'now', 'also', 'just', 'what', 'which',
  'how', 'why', 'when', 'where', 'who', 'whom', 'one', 'some', 'there', 'here', 'more', 'most', 'much', 'many', 'very', 'really',
  'made', 'make', 'get', 'got', 'like', 'know', 'think', 'say', 'said', 'mentioned', 'earlier', 'start', 'started', 'begin',
]);

function stem(w: string): string {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('es')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s')) return w.slice(0, -1);
  return w;
}

export function normalizeText(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9+#.\s]/g, ' ').replace(/\.(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
}

export function contentTokens(s: string): Set<string> {
  return new Set(
    normalizeText(s)
      .split(' ')
      .filter((w) => w.length > 1 && !NOISE.has(w))
      .map(stem)
  );
}

/** Jaccard and overlap coefficient over content words. */
export function similarityScores(a: string, b: string): { jaccard: number; overlap: number; minSize: number } {
  const A = contentTokens(a);
  const B = contentTokens(b);
  if (!A.size || !B.size) return { jaccard: 0, overlap: 0, minSize: Math.min(A.size, B.size) };
  let inter = 0;
  A.forEach((w) => B.has(w) && inter++);
  const union = A.size + B.size - inter;
  return { jaccard: inter / union, overlap: inter / Math.min(A.size, B.size), minSize: Math.min(A.size, B.size) };
}

/**
 * True when two questions are effectively the same question, even with
 * different wording. Tuned so that "Why did you choose Flask?" and
 * "What made you choose Flask for the backend?" collide, while
 * "Why did you choose Flask?" and "Why did you choose SQLite?" do not.
 */
export function isSemanticallySimilar(a: string, b: string): boolean {
  const { jaccard, overlap, minSize } = similarityScores(a, b);
  if (minSize === 0) return false;
  if (jaccard >= 0.6) return true;
  if (minSize >= 3 && overlap >= 0.8) return true;
  if (minSize < 3 && jaccard >= 0.5) return true;
  return false;
}

export class QuestionHistory {
  private ids: string[] = [];
  private questions: string[] = [];
  private topics: string[] = [];

  /** Validates a candidate without recording it. */
  check(c: QuestionCandidate): CheckResult {
    if (c.id && this.ids.includes(c.id)) return { ok: false, reason: 'duplicate_id' };

    const norm = normalizeText(c.text);
    const exact = this.questions.find((q) => normalizeText(q) === norm);
    if (exact) return { ok: false, reason: 'duplicate_text', matched: exact };

    const similar = this.questions.find((q) => isSemanticallySimilar(q, c.text));
    if (similar) return { ok: false, reason: 'too_similar', matched: similar };

    if (c.topicKey && this.topics.includes(c.topicKey)) return { ok: false, reason: 'topic_covered' };

    return { ok: true };
  }

  /** Records a question that is being shown to the candidate. */
  register(c: QuestionCandidate): void {
    if (c.id) this.ids.push(c.id);
    this.questions.push(c.text);
    if (c.topicKey) this.topics.push(c.topicKey);
  }

  get count(): number {
    return this.questions.length;
  }

  hasId(id: string): boolean {
    return this.ids.includes(id);
  }

  isTopicCovered(topicKey: string): boolean {
    return this.topics.includes(topicKey);
  }

  askedQuestions(): string[] {
    return [...this.questions];
  }

  /** Shape described in the product spec. */
  toJSON(): QuestionHistorySnapshot {
    return { asked_question_ids: [...this.ids], asked_questions: [...this.questions], asked_topics: [...this.topics] };
  }
}
