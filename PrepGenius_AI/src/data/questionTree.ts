import type { ExperienceLevel, InterviewQuestion, QuestionDifficulty, QuestionKind } from '../types';
import type { ResumeContext } from '../services/resumeContext';

/**
 * QUESTION TREE
 *
 * The tree decides WHAT area of the interview is covered next.
 * The AI (interviewAI.ts) decides HOW the question is phrased, using the
 * resume and everything the candidate has already said.
 *
 *   HR          -> drawn from the generic question bank (generalQuestionsDb.ts)
 *   PROJECT     -> overview, technologies, implementation, architecture, challenges, improvements
 *   EXPERIENCE  -> role, responsibilities, technical work, challenges, learning
 *   SKILLS      -> programming, frameworks, databases, resume specific
 *   SUMMARY     -> final interview report (no question is asked)
 */

export const INTERVIEW_STRUCTURE = {
  totalQuestions: 11,
  hrQuestions: 3,
  technicalQuestions: 8,
} as const;

export type TreeBranch = 'hr' | 'project' | 'experience' | 'skills';

export interface TreeNode {
  id: string;
  branch: TreeBranch;
  label: string;
  /** What the interviewer wants to learn at this node */
  intent: string;
  kind: QuestionKind;
}

export const QUESTION_TREE: Record<string, TreeNode> = {
  // PROJECT
  'project.overview': {
    id: 'project.overview', branch: 'project', label: 'Project Overview', kind: 'project',
    intent: 'Have the candidate explain what the project does, the problem it solves, who uses it and what their own contribution was.',
  },
  'project.technologies': {
    id: 'project.technologies', branch: 'project', label: 'Technologies', kind: 'project',
    intent: 'Probe WHY specific technologies from the resume/previous answers were chosen, which alternatives existed and what trade-offs resulted. Do not ask for a plain list of technologies.',
  },
  'project.implementation': {
    id: 'project.implementation', branch: 'project', label: 'Implementation', kind: 'project',
    intent: 'Ask how one concrete feature or module was actually built: data flow, key logic, libraries/APIs used and how it was tested.',
  },
  'project.architecture': {
    id: 'project.architecture', branch: 'project', label: 'Architecture', kind: 'project',
    intent: 'Explore the structure of the system: components, how they communicate, where data lives, and how it would behave as users/data grow.',
  },
  'project.challenges': {
    id: 'project.challenges', branch: 'project', label: 'Challenges', kind: 'project',
    intent: 'Ask about a real difficulty, bug or incomplete feature (use anything the candidate mentioned) and how it was diagnosed and handled.',
  },
  'project.improvements': {
    id: 'project.improvements', branch: 'project', label: 'Improvements', kind: 'project',
    intent: 'Ask what the candidate would improve or finish with more time (use features they said were incomplete) and how they would approach it.',
  },
  // EXPERIENCE / INTERNSHIP
  'experience.role': {
    id: 'experience.role', branch: 'experience', label: 'Role', kind: 'project',
    intent: 'Understand the internship/job role listed on the resume: team, purpose of the work and where the candidate fitted in.',
  },
  'experience.responsibilities': {
    id: 'experience.responsibilities', branch: 'experience', label: 'Responsibilities', kind: 'project',
    intent: 'Ask which responsibilities the candidate personally owned in the listed role and how they were measured or reviewed.',
  },
  'experience.technical_work': {
    id: 'experience.technical_work', branch: 'experience', label: 'Technical Work', kind: 'technical',
    intent: 'Ask for a specific technical task from the listed role: approach, tools, decisions and result.',
  },
  'experience.challenges': {
    id: 'experience.challenges', branch: 'experience', label: 'Challenges', kind: 'technical',
    intent: 'Ask about a real problem faced in the listed role (bug, performance, requirement change, incident) and how it was resolved.',
  },
  'experience.learning': {
    id: 'experience.learning', branch: 'experience', label: 'Learning', kind: 'behavioral',
    intent: 'Ask what the candidate learned or would do differently from the listed role, including ownership, collaboration or mentoring where relevant.',
  },
  // SKILLS
  'skills.programming': {
    id: 'skills.programming', branch: 'skills', label: 'Programming', kind: 'technical',
    intent: 'Test a core concept of a programming language listed on the resume, at a depth suitable for the experience level.',
  },
  'skills.frameworks': {
    id: 'skills.frameworks', branch: 'skills', label: 'Frameworks', kind: 'technical',
    intent: 'Test understanding of a framework/library listed on the resume: how it works internally or how a typical task is done with it.',
  },
  'skills.databases': {
    id: 'skills.databases', branch: 'skills', label: 'Databases', kind: 'technical',
    intent: 'Test database knowledge for a database listed on the resume: modelling, queries, indexing, transactions or limits.',
  },
  'skills.resume_specific': {
    id: 'skills.resume_specific', branch: 'skills', label: 'Resume-specific Skills', kind: 'technical',
    intent: 'Pick one distinctive skill/tool/certification on the resume that has not been discussed yet and test practical understanding of it.',
  },
};

export interface InterviewSlot {
  /** 0-based position in the interview (0..10) */
  position: number;
  branch: TreeBranch;
  /** Tree node id. HR slots use `hr.<topic>` */
  node: string;
  kind: QuestionKind;
  /** For project nodes: which resume project (index into ResumeContext.projects) */
  projectIndex?: number;
  /** Coverage key used by the duplicate guard, e.g. "project.technologies#0" */
  topicKey: string;
  /** HR slots arrive fully formed from the question bank */
  hrQuestion?: InterviewQuestion;
}

type Plan = { node: string; project?: number }[];

/** Technical plans (always exactly 8 slots), grouped by branch so follow-ups feel continuous. */
function technicalPlan(level: ExperienceLevel, r: ResumeContext): Plan {
  const hasExperience = r.hasWorkExperience || r.hasInternship;
  const multi = r.projects.length > 1;
  // With a single project, a "second project" slot would repeat a topic, so it covers another aspect instead.
  const ALT: Record<string, string> = {
    'project.overview': 'project.architecture',
    'project.technologies': 'project.architecture',
    'project.implementation': 'project.improvements',
    'project.challenges': 'project.improvements',
    'project.improvements': 'project.technologies',
  };
  const second = (node: string): { node: string; project?: number } =>
    multi ? { node, project: 1 } : { node: ALT[node] ?? node, project: 0 };

  if (level === 'fresher') {
    const middle: Plan = r.hasInternship
      ? [{ node: 'experience.role' }, { node: 'experience.learning' }]
      : [second('project.overview'), second('project.technologies')];
    return [
      { node: 'project.overview', project: 0 },
      { node: 'project.technologies', project: 0 },
      { node: 'project.implementation', project: 0 },
      { node: 'project.challenges', project: 0 },
      ...middle,
      { node: 'skills.programming' },
      { node: 'skills.resume_specific' },
    ];
  }

  if (level === 'one_year' || level === 'two_years') {
    const front: Plan = hasExperience
      ? [{ node: 'experience.responsibilities' }, { node: 'experience.technical_work' }, { node: 'experience.challenges' }]
      : [second('project.overview'), second('project.implementation'), second('project.improvements')];
    return [
      ...front,
      { node: 'project.overview', project: 0 },
      { node: 'project.implementation', project: 0 },
      { node: 'project.challenges', project: 0 },
      { node: 'skills.programming' },
      { node: 'skills.databases' },
    ];
  }

  // 3+ years
  const front: Plan = hasExperience
    ? [{ node: 'experience.technical_work' }, { node: 'experience.challenges' }, { node: 'experience.learning' }]
    : [second('project.implementation'), second('project.challenges'), second('project.improvements')];
  return [
    ...front,
    { node: 'project.architecture', project: 0 },
    { node: 'project.challenges', project: 0 },
    { node: 'project.improvements', project: 0 },
    { node: 'skills.databases' },
    { node: 'skills.resume_specific' },
  ];
}

/**
 * Builds the fixed 11-slot interview: 3 HR slots (from the question bank) and
 * 8 technical slots chosen by experience level and resume content. A contextual
 * follow-up fulfils a slot, it never adds one, so the length can not grow.
 *
 * Order (the conversation opens with an introduction and ends on a general question):
 *   1  HR  introduction ("tell me about yourself")
 *   2-5   technical (project / experience first, following on from the introduction)
 *   6  HR  behavioural
 *   7-10  technical
 *   11 HR  closing (motivation / goals / strengths ...)
 */
export function buildInterviewPlan(resume: ResumeContext, hrQuestions: InterviewQuestion[]): InterviewSlot[] {
  const projectCount = Math.max(1, resume.projects.length);
  const hr = hrQuestions.slice(0, INTERVIEW_STRUCTURE.hrQuestions);
  const tech = technicalPlan(resume.experienceLevel, resume).slice(0, INTERVIEW_STRUCTURE.technicalQuestions);

  const techSlot = (p: { node: string; project?: number }): Omit<InterviewSlot, 'position'> => {
    const node = QUESTION_TREE[p.node];
    const projectIndex = node.branch === 'project' ? (p.project ?? 0) % projectCount : undefined;
    return {
      branch: node.branch,
      node: node.id,
      kind: node.kind,
      projectIndex,
      topicKey: projectIndex !== undefined ? `${node.id}#${projectIndex}` : node.id,
    };
  };
  const hrSlot = (q: InterviewQuestion): Omit<InterviewSlot, 'position'> => ({
    branch: 'hr',
    node: q.treeNode || 'hr.general',
    kind: q.kind ?? 'hr',
    topicKey: q.topicKey || q.treeNode || 'hr.general',
    hrQuestion: q,
  });

  const ordered: Omit<InterviewSlot, 'position'>[] = [];
  if (hr[0]) ordered.push(hrSlot(hr[0]));
  tech.slice(0, 4).forEach((p) => ordered.push(techSlot(p)));
  if (hr[1]) ordered.push(hrSlot(hr[1]));
  tech.slice(4).forEach((p) => ordered.push(techSlot(p)));
  if (hr[2]) ordered.push(hrSlot(hr[2]));

  return ordered.slice(0, INTERVIEW_STRUCTURE.totalQuestions).map((s, position) => ({ ...s, position }));
}

/** Difficulty expected at a node for a given level (used as metadata + prompt hint). */
export function difficultyFor(level: ExperienceLevel, node: string): QuestionDifficulty {
  if (level === 'fresher') return node.includes('architecture') ? 'medium' : 'easy';
  if (level === 'one_year') return node.includes('architecture') ? 'hard' : 'medium';
  if (level === 'two_years') return 'medium';
  return 'hard';
}

// ---------------------------------------------------------------------------
// Local (non-AI) question wording. Used when the candidate skips (must be
// instant), when no API key is configured, or when the AI call fails.
// Every template only references things that are literally in the resume.
// ---------------------------------------------------------------------------

export interface FallbackContext {
  level: ExperienceLevel;
  projectName: string;
  projectTech: string[];
  skills: string[];
  /** technologies the candidate has already discussed (to avoid re-asking basics) */
  mentionedTech: string[];
  roleHint: string;
}

export interface FallbackQuestion {
  text: string;
  expectedKeyPoints: string[];
}

/**
 * Several different wordings per tree node. The duplicate guard walks this list
 * until it finds one that has not been asked, so a rejected question always has
 * an alternative. The first entry is the default.
 */
export function fallbackVariantsFor(node: string, c: FallbackContext): FallbackQuestion[] {
  // "Why did you choose X?" is more interesting for a framework/database than a base language.
  const LANGUAGES = ['Python', 'Java', 'JavaScript', 'TypeScript', 'C', 'C++', 'C#', 'HTML', 'CSS', 'Go', 'PHP', 'Ruby', 'SQL'];
  const fresh = c.projectTech.filter((t) => !c.mentionedTech.includes(t));
  const tech =
    fresh.find((t) => !LANGUAGES.includes(t)) ||
    c.projectTech.find((t) => !LANGUAGES.includes(t)) ||
    fresh[0] ||
    c.projectTech[0];
  const skills = c.skills.filter((s) => !c.mentionedTech.includes(s));
  const skill = skills[0] || c.skills[0] || 'your main programming language';
  const skill2 = skills[1] || c.skills[1] || skill;
  const project = c.projectName || 'your most significant project';
  const role = c.roleHint || 'internship';
  const senior = c.level === 'three_years' || c.level === 'four_plus';

  const q = (text: string, expectedKeyPoints: string[]): FallbackQuestion => ({ text, expectedKeyPoints });

  switch (node) {
    case 'project.overview':
      return [
        q(`Can you explain ${project}: what problem it solves, who it is for, and which part you personally built?`, ['Clear problem statement', 'Intended users', 'Own contribution vs team contribution']),
        q(`What is ${project} about, and what was the most interesting part you worked on?`, ['Purpose of the project', 'Own work', 'Why it was interesting']),
        q(`If you had to describe ${project} to someone non-technical, what would you say, and what did you build yourself?`, ['Plain-language purpose', 'Own contribution', 'Result']),
      ];
    case 'project.technologies':
      return [
        q(
          tech
            ? `You used ${tech} in ${project}. Why did you choose it, and what alternative did you consider?`
            : `Which technology in ${project} was your most important choice, and why did you pick it over alternatives?`,
          ['Reason tied to requirements', 'At least one alternative', 'Trade-off or limitation']
        ),
        q(`What was the key technical decision in ${project}, and what would you decide differently today?`, ['The decision and why', 'Alternatives', 'What they would change']),
        q(`Which part of the technology stack in ${project} did you find hardest to work with, and why?`, ['Specific difficulty', 'How it was handled', 'Lesson learned']),
      ];
    case 'project.implementation':
      return [
        q(`Pick one feature of ${project} and walk me through how you implemented it, from user action to stored data.`, ['End-to-end data flow', 'Key logic or API used', 'How it was tested']),
        q(`How does data move through ${project} when a user performs its main action?`, ['Request / data flow', 'Where data is stored', 'Error handling']),
        q(`Which module of ${project} was the most complex to write, and how did you test that it worked?`, ['Why it was complex', 'Approach', 'Testing']),
      ];
    case 'project.architecture':
      return [
        q(`How is ${project} structured, and what would break or slow down first if it had ten times more users or data?`, ['Main components and their interaction', 'Data storage choice', 'Realistic bottleneck and mitigation']),
        q(`Which components make up ${project}, and where would you expect the first bottleneck?`, ['Components', 'Communication between them', 'Bottleneck and fix']),
      ];
    case 'project.challenges':
      return [
        q(`What was the hardest problem you hit while building ${project}, and how did you find and fix it?`, ['Concrete problem', 'Debugging approach', 'Final fix and lesson']),
        q(`Was there a bug or limitation in ${project} that you had to work around? Walk me through it.`, ['The bug / limitation', 'Investigation', 'Workaround or fix']),
        q(`What did not go as planned in ${project}, and what did you do about it?`, ['What went wrong', 'Response', 'Lesson']),
      ];
    case 'project.improvements':
      return [
        q(`If you had more time on ${project}, what would you improve or finish first, and how would you do it?`, ['Specific improvement', 'Implementation approach', 'Prioritisation reason']),
        q(`Which feature of ${project} is the weakest or unfinished, and how would you fix it?`, ['Weak point', 'Fix approach', 'Effort / priority']),
      ];
    case 'experience.role':
      return [
        q(`Tell me about your ${role} role: what was the team working on and what was your part?`, ['Team and product context', 'Own responsibilities', 'Tools used']),
        q(`What did a typical week look like in your ${role}, and which tasks were yours?`, ['Typical tasks', 'Ownership', 'Tools']),
      ];
    case 'experience.responsibilities':
      return [
        q(`In your ${role}, which responsibilities did you personally own, and how did you know you were doing them well?`, ['Clear ownership', 'Feedback or measures of success', 'Collaboration']),
        q(`What were you accountable for in your ${role}, and who relied on your work?`, ['Accountability', 'Dependencies', 'Quality checks']),
      ];
    case 'experience.technical_work':
      return [
        q(`Describe one technical task from your ${role} in detail: your approach, tools, and the result.`, ['Task and constraints', 'Technical approach and reasons', 'Outcome']),
        q(`What was the most technically demanding thing you built or fixed in your ${role}?`, ['The task', 'Approach and reasoning', 'Result']),
      ];
    case 'experience.challenges':
      return [
        q(`What was a real problem you faced in your ${role}, and how did you resolve it?`, ['Concrete problem', 'Diagnosis steps', 'Resolution and prevention']),
        q(`Tell me about a time something broke or changed unexpectedly in your ${role}. What did you do?`, ['Situation', 'Actions', 'Outcome']),
      ];
    case 'experience.learning':
      return [
        q(
          senior
            ? `Looking back at your ${role}, what did you take ownership of beyond your assigned work, and what would you do differently?`
            : `What was the most valuable thing you learned in your ${role}, and how has it changed the way you work?`,
          ['Specific lesson', 'Example from the work', 'Change in approach']
        ),
        q(`What skill did you grow the most during your ${role}, and how can you show it?`, ['Skill', 'Evidence', 'Next step']),
      ];
    case 'skills.programming':
      return [
        q(`You list ${skill} on your resume. Explain a concept in it that you understand well, with a short example of where you used it.`, ['Accurate explanation', 'Practical example', 'Awareness of pitfalls']),
        q(`What is a common mistake or pitfall when working with ${skill}, and how do you avoid it?`, ['Specific pitfall', 'Avoidance', 'Example']),
      ];
    case 'skills.frameworks':
      return [
        q(`How does ${skill} handle a typical request or task, and what would you check first if it behaved unexpectedly?`, ['Core flow of the framework', 'Debugging approach', 'Awareness of limitations']),
        q(`When would you not use ${skill}, and what would you use instead?`, ['Limits of the tool', 'Alternative', 'Reasoning']),
      ];
    case 'skills.databases':
      return [
        q(`Which database have you used, how did you model your data in it, and what limits would you watch as data grows?`, ['Data model / schema', 'Query or index awareness', 'Scaling limits']),
        q(`How would you design the tables or collections for the main data in ${project}, and how would you query it efficiently?`, ['Schema', 'Keys / indexes', 'Query approach']),
      ];
    case 'skills.resume_specific':
    default:
      return [
        q(`Your resume mentions ${skill}. Tell me where you actually used it and one thing you learned about it.`, ['Real usage context', 'Accurate technical detail', 'Lesson learned']),
        q(`Which part of ${skill2} do you feel least confident about, and how are you working on it?`, ['Honest gap', 'Learning approach', 'Progress']),
      ];
  }
}

/** Default wording for a node (first variant). */
export function fallbackQuestionFor(node: string, c: FallbackContext): FallbackQuestion {
  return fallbackVariantsFor(node, c)[0];
}

/**
 * Generic questions that need no resume detail. Last-resort replacements when
 * every tree wording for a slot was already asked.
 */
export function reserveQuestions(c: FallbackContext): FallbackQuestion[] {
  const project = c.projectName || 'your most significant project';
  return [
    { text: `What part of ${project} are you most proud of, and why?`, expectedKeyPoints: ['Specific part', 'Reason', 'Own contribution'] },
    { text: 'Which technical topic have you spent the most time learning recently, and how did you approach it?', expectedKeyPoints: ['Topic', 'Learning approach', 'Result'] },
    { text: 'Describe a technical decision you made that you later reconsidered.', expectedKeyPoints: ['Decision', 'Why reconsidered', 'Lesson'] },
    { text: 'What is one thing in your work that you would explain differently to a beginner, and how?', expectedKeyPoints: ['Concept', 'Clear explanation', 'Example'] },
  ];
}
