import type { InterviewQuestion, ExperienceLevel, QuestionDifficulty, QuestionKind } from '../types';

/** Topic categories of the generic question bank (finer grained than subCategory). */
export type GeneralTopic =
  | 'self_introduction'
  | 'strengths'
  | 'weaknesses'
  | 'career_goals'
  | 'motivation'
  | 'teamwork'
  | 'leadership'
  | 'conflict_resolution'
  | 'adaptability'
  | 'problem_solving'
  | 'communication'
  | 'time_management'
  | 'stress_management'
  | 'work_ethic'
  | 'learning_ability'
  | 'failure_setbacks'
  | 'achievements'
  | 'decision_making'
  | 'creativity'
  | 'workplace_situations'
  | 'behavioral_questions'
  | 'general_technical';

export interface RawGeneralQuestion {
  id: string;
  questionText: string;
  subCategory: 
    | 'self_introduction'
    | 'strengths_weaknesses'
    | 'career_goals'
    | 'work_ethic'
    | 'conflict_resolution'
    | 'adaptability'
    | 'leadership'
    | 'stress_management';
  /** Fine-grained topic used for category coverage */
  topic: GeneralTopic;
  difficulty: QuestionDifficulty;
  /** Experience levels this question is appropriate for */
  experienceLevels: ExperienceLevel[];
  tags: string[];
  /** Inactive questions are never selected */
  active: boolean;
  targetFocus: string;
  expectedKeyPoints: string[];
  estimatedTimeSec: number;
}

export const GENERAL_QUESTIONS_DATABASE: RawGeneralQuestion[] = [
  // --- Category 1: Self-Introduction & Background ---
  {
    id: 'gen_01',
    questionText: 'Tell me about yourself, your background, and what led you to pursue a career in technology and engineering.',
    subCategory: 'self_introduction',
    topic: 'self_introduction',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['self-introduction', 'fresher-friendly'],
    active: true,
    targetFocus: 'Self-Presentation & Professional Journey',
    expectedKeyPoints: ['Concise chronological summary', 'Key career pivots & motivations', 'Passion for engineering & problem solving'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_02',
    questionText: 'Walk me through your resume, highlighting the key projects or experiences that have prepared you for this role.',
    subCategory: 'self_introduction',
    topic: 'self_introduction',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['self-introduction', 'fresher-friendly'],
    active: true,
    targetFocus: 'Resume Walkthrough & Relevance',
    expectedKeyPoints: ['Highlighting relevant project milestones', 'Demonstrating technical progression', 'Connecting past experience to target role'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_03',
    questionText: 'How would your colleagues or former mentors describe your working style and technical contribution to a team?',
    subCategory: 'self_introduction',
    topic: 'teamwork',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['teamwork', 'fresher-friendly'],
    active: true,
    targetFocus: 'Self-Awareness & Workplace Identity',
    expectedKeyPoints: ['Collaboration style', 'Reliability and work quality', 'Peer feedback awareness'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_04',
    questionText: 'What inspired you to apply for this position, and why do you think you are a good fit for our team?',
    subCategory: 'self_introduction',
    topic: 'motivation',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['motivation', 'fresher-friendly'],
    active: true,
    targetFocus: 'Company Motivation & Role Alignment',
    expectedKeyPoints: ['Understanding of company mission', 'Alignment of skills with job requirements', 'Long-term interest in the team'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_05',
    questionText: 'Give me a brief summary of your greatest professional accomplishment so far and why it stands out to you.',
    subCategory: 'self_introduction',
    topic: 'achievements',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['achievements', 'experienced'],
    active: true,
    targetFocus: 'Highlight Accomplishment & Impact',
    expectedKeyPoints: ['Clear problem statement', 'Personal ownership & impact', 'Quantified results or business value'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_06',
    questionText: 'What sets you apart from other candidates with a similar academic or professional background?',
    subCategory: 'self_introduction',
    topic: 'strengths',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['strengths', 'fresher-friendly'],
    active: true,
    targetFocus: 'Unique Value Proposition',
    expectedKeyPoints: ['Distinct technical or soft skill edge', 'Proactive mindset or fast learning', 'Demonstrated commitment to growth'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_07',
    questionText: 'Tell me about a non-academic or side project you worked on purely out of curiosity or passion.',
    subCategory: 'self_introduction',
    topic: 'creativity',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['creativity', 'fresher-friendly'],
    active: true,
    targetFocus: 'Intellectual Curiosity & Drive',
    expectedKeyPoints: ['Self-directed learning', 'Problem solving initiative', 'Outcome and learnings from the experiment'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_08',
    questionText: 'How do you balance technical quality with speed when delivering project milestones under tight deadlines?',
    subCategory: 'self_introduction',
    topic: 'time_management',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['time-management', 'fresher-friendly'],
    active: true,
    targetFocus: 'Engineering Pragmatism & Quality vs Speed',
    expectedKeyPoints: ['Pragmatic trade-off reasoning', 'Prudent technical debt management', 'Focus on MVP and iterative refinement'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_09',
    questionText: 'What role do you typically take when working on a collaborative group project or sprint?',
    subCategory: 'self_introduction',
    topic: 'teamwork',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['teamwork', 'fresher-friendly'],
    active: true,
    targetFocus: 'Team Role & Dynamics',
    expectedKeyPoints: ['Clear role identification (e.g., driver, architect, facilitator)', 'Empathy and collaboration', 'Accountability'],
    estimatedTimeSec: 90,
  },

  // --- Category 2: Strengths & Weaknesses ---
  {
    id: 'gen_10',
    questionText: 'What do you consider to be your greatest professional strength, and how have you demonstrated it in your work?',
    subCategory: 'strengths_weaknesses',
    topic: 'strengths',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['strengths', 'fresher-friendly'],
    active: true,
    targetFocus: 'Core Strengths & Applied Proof',
    expectedKeyPoints: ['Specific strength (e.g., rapid debugging, system architecture)', 'Concrete example', 'Positive project outcome'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_11',
    questionText: 'What is a specific technical or soft skill area you are actively working to improve, and what steps are you taking?',
    subCategory: 'strengths_weaknesses',
    topic: 'weaknesses',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['weaknesses', 'fresher-friendly'],
    active: true,
    targetFocus: 'Constructive Weakness & Self-Improvement',
    expectedKeyPoints: ['Genuine weakness (not a humblebrag)', 'Active remediation plan', 'Measurable progress made'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_12',
    questionText: 'Tell me about a time when you realized your initial approach to a problem was wrong. How did you handle it?',
    subCategory: 'strengths_weaknesses',
    topic: 'failure_setbacks',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['failure-setbacks', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Humility & Adaptability to Errors',
    expectedKeyPoints: ['Ego-free pivot', 'Data-driven realization', 'Correction and final resolution'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_13',
    questionText: 'How do you respond when receiving critical feedback or code review suggestions from a senior colleague?',
    subCategory: 'strengths_weaknesses',
    topic: 'communication',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['communication', 'fresher-friendly'],
    active: true,
    targetFocus: 'Receptiveness to Constructive Feedback',
    expectedKeyPoints: ['Open mindset without defensiveness', 'Objective evaluation of feedback', 'Implementation of feedback'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_14',
    questionText: 'What technical subject or language did you find hardest to learn, and how did you overcome that hurdle?',
    subCategory: 'strengths_weaknesses',
    topic: 'learning_ability',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['learning-ability', 'fresher-friendly'],
    active: true,
    targetFocus: 'Overcoming Learning Obstacles',
    expectedKeyPoints: ['Resourcefulness in learning', 'Persistence', 'Ultimate mastery and application'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_15',
    questionText: 'Describe a situation where you had to ask for help on a blocking issue. At what point did you reach out?',
    subCategory: 'strengths_weaknesses',
    topic: 'behavioral_questions',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['behavioral-questions', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Knowing When & How to Unblock Oneself',
    expectedKeyPoints: ['Time-boxing self-investigation', 'Structured question preparation', 'Efficient use of team time'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_16',
    questionText: 'How do you handle situation where you are assigned a task in a technology or domain you have zero prior experience with?',
    subCategory: 'strengths_weaknesses',
    topic: 'adaptability',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['adaptability', 'fresher-friendly'],
    active: true,
    targetFocus: 'Fast Onboarding & Ramp-up Strategy',
    expectedKeyPoints: ['Structured learning approach', 'Seeking documentation/mentorship', 'Building a small prototype to validate'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_17',
    questionText: 'What is one habit or practice you introduced in your recent team or project that improved productivity or code quality?',
    subCategory: 'strengths_weaknesses',
    topic: 'work_ethic',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['work-ethic', 'experienced'],
    active: true,
    targetFocus: 'Initiative & Process Improvement',
    expectedKeyPoints: ['Identification of inefficiency', 'Implementation of solution', 'Positive team feedback or metric'],
    estimatedTimeSec: 100,
  },

  // --- Category 3: Career Goals & Motivation ---
  {
    id: 'gen_18',
    questionText: 'Where do you see your career progressing over the next 3 to 5 years, technically and professionally?',
    subCategory: 'career_goals',
    topic: 'career_goals',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['career-goals', 'fresher-friendly'],
    active: true,
    targetFocus: 'Long-Term Vision & Growth Trajectory',
    expectedKeyPoints: ['Realistic career milestones', 'Focus on deepening domain expertise', 'Alignment with software engineering growth'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_19',
    questionText: 'What kind of work environment and engineering culture allows you to perform at your absolute best?',
    subCategory: 'career_goals',
    topic: 'motivation',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['motivation', 'fresher-friendly'],
    active: true,
    targetFocus: 'Culture & Environment Alignment',
    expectedKeyPoints: ['Autonomy and trust', 'Continuous learning and feedback', 'High standards for quality and collaboration'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_20',
    questionText: 'What motivates you to write clean code and build reliable systems day in and day out?',
    subCategory: 'career_goals',
    topic: 'motivation',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['motivation', 'fresher-friendly'],
    active: true,
    targetFocus: 'Intrinsic Motivation & Engineering Craftsmanship',
    expectedKeyPoints: ['Pride in software craftsmanship', 'User impact & system reliability', 'Reducing technical debt for future maintainers'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_21',
    questionText: 'If offered this role, what would success look like for you in your first 90 days on the job?',
    subCategory: 'career_goals',
    topic: 'career_goals',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['career-goals', 'fresher-friendly'],
    active: true,
    targetFocus: 'First 90-Day Vision & Proactivity',
    expectedKeyPoints: ['First 30 days: Ramp up codebase & domain', 'Day 60: Deliver meaningful feature/bug fix independently', 'Day 90: Contribute to architecture discussions & process improvement'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_22',
    questionText: 'How do you stay up-to-date with fast-changing technology trends, tools, and best practices?',
    subCategory: 'career_goals',
    topic: 'learning_ability',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['learning-ability', 'fresher-friendly'],
    active: true,
    targetFocus: 'Continuous Learning Agility',
    expectedKeyPoints: ['Specific learning sources (blogs, open source, whitepapers)', 'Hands-on practice', 'Sharing knowledge with peers'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_23',
    questionText: 'What was your primary motivation for pursuing a job switch or seeking new opportunities at this point in your career?',
    subCategory: 'career_goals',
    topic: 'motivation',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['motivation', 'experienced'],
    active: true,
    targetFocus: 'Career Transition Rationale',
    expectedKeyPoints: ['Positive push towards growth (not badmouthing past employers)', 'Seeking larger scale or new technical challenges', 'Alignment with target company'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_24',
    questionText: 'Which engineering values matter most to you: code simplicity, high throughput, rapid iteration, or bulletproof testing?',
    subCategory: 'career_goals',
    topic: 'decision_making',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['decision-making', 'fresher-friendly'],
    active: true,
    targetFocus: 'Engineering Philosophy',
    expectedKeyPoints: ['Balanced perspective across trade-offs', 'Prioritizing simplicity and maintainability', 'Contextual decision making'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_25',
    questionText: 'What type of mentorship or leadership support do you look for when joining a new technical team?',
    subCategory: 'career_goals',
    topic: 'leadership',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['leadership', 'fresher-friendly'],
    active: true,
    targetFocus: 'Mentorship Expectations & Coachability',
    expectedKeyPoints: ['Clear expectations & constructive reviews', 'Autonomy with guidance', 'Willingness to seek and act on feedback'],
    estimatedTimeSec: 90,
  },

  // --- Category 4: Work Ethic & Accountability ---
  {
    id: 'gen_26',
    questionText: 'Tell me about a time when you had to manage multiple competing priorities or deadlines. How did you organize your work?',
    subCategory: 'work_ethic',
    topic: 'time_management',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['time-management', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Prioritization & Time Management',
    expectedKeyPoints: ['Urgent vs important framework', 'Transparent communication with stakeholders', 'Successful execution without burn-out'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_27',
    questionText: 'Describe a scenario where a project deadline was at risk of slipping. What proactive measures did you take?',
    subCategory: 'work_ethic',
    topic: 'time_management',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['time-management', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Proactive Risk Mitigation',
    expectedKeyPoints: ['Early detection of delay', 'Scope trimming or task re-allocation', 'Clear communication to leadership'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_28',
    questionText: 'How do you ensure high attention to detail in your work when writing code, documentation, or unit tests?',
    subCategory: 'work_ethic',
    topic: 'work_ethic',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['work-ethic', 'fresher-friendly'],
    active: true,
    targetFocus: 'Quality Assurance & Rigor',
    expectedKeyPoints: ['Self-code reviews before pull request', 'Automated testing and linting', 'Edge-case validation'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_29',
    questionText: 'Tell me about a time you took complete ownership of a task or problem outside your direct responsibility.',
    subCategory: 'work_ethic',
    topic: 'work_ethic',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['work-ethic', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Ownership Mindset',
    expectedKeyPoints: ['Spotting an unaddressed problem', 'Taking initiative without being asked', 'Delivering lasting solution'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_30',
    questionText: 'How do you handle performing routine or repetitive tasks that are necessary for project success?',
    subCategory: 'work_ethic',
    topic: 'work_ethic',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['work-ethic', 'fresher-friendly'],
    active: true,
    targetFocus: 'Automation Mindset & Diligence',
    expectedKeyPoints: ['Automating repetitive work where possible', 'Maintaining high standards regardless of task complexity', 'Long-term process optimization'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_31',
    questionText: 'Tell me about a time when you discovered a critical bug in production. What steps did you take to resolve and prevent it?',
    subCategory: 'work_ethic',
    topic: 'workplace_situations',
    difficulty: 'medium',
    experienceLevels: ['two_years', 'three_years', 'four_plus'],
    tags: ['workplace-situations', 'star', 'experienced'],
    active: true,
    targetFocus: 'Incident Response & Post-Mortem',
    expectedKeyPoints: ['Immediate containment & hotfix', 'Blameless root cause analysis', 'Regression tests added to prevent recurrence'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_32',
    questionText: 'How do you document your code and architecture so that future developers can understand and maintain it easily?',
    subCategory: 'work_ethic',
    topic: 'general_technical',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['general-technical', 'fresher-friendly'],
    active: true,
    targetFocus: 'Documentation & Knowledge Sharing',
    expectedKeyPoints: ['Clear READMEs and inline API docs', 'Self-documenting code naming conventions', 'Architectural Decision Records (ADRs)'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_33',
    questionText: 'Describe a situation where you had to work with minimal supervision or vague specifications. How did you proceed?',
    subCategory: 'work_ethic',
    topic: 'adaptability',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['adaptability', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Dealing with Ambiguity',
    expectedKeyPoints: ['Formulating hypotheses & asking clarifying questions', 'Creating technical spec / draft design', 'Iterative feedback checkpoints'],
    estimatedTimeSec: 110,
  },

  // --- Category 5: Conflict Resolution & Communication ---
  {
    id: 'gen_34',
    questionText: 'Tell me about a time you had a technical disagreement with a teammate regarding system architecture or tool selection.',
    subCategory: 'conflict_resolution',
    topic: 'conflict_resolution',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['conflict-resolution', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Technical Conflict & Resolution',
    expectedKeyPoints: ['Objective data-driven arguments', 'Prototyping benchmarks', 'Commitment to team consensus (Disagree and Commit)'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_35',
    questionText: 'How do you explain a complex technical concept or architecture to a non-technical stakeholder or product manager?',
    subCategory: 'conflict_resolution',
    topic: 'communication',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['communication', 'fresher-friendly'],
    active: true,
    targetFocus: 'Technical to Non-Technical Communication',
    expectedKeyPoints: ['Using analogies avoiding jargon', 'Focusing on business value and trade-offs', 'Verifying stakeholder understanding'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_36',
    questionText: 'Describe a situation where a team member was not pulling their weight or delivering on commitments. How did you handle it?',
    subCategory: 'conflict_resolution',
    topic: 'conflict_resolution',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['conflict-resolution', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Peer Accountability & Empathy',
    expectedKeyPoints: ['Private empathetic check-in', 'Offering technical support or unblocking', 'Escalating gracefully if necessary'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_37',
    questionText: 'Tell me about a time you had to deliver bad news to a manager, such as a missed deadline or broken build.',
    subCategory: 'conflict_resolution',
    topic: 'communication',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['communication', 'star', 'experienced'],
    active: true,
    targetFocus: 'Transparent Communication under Pressure',
    expectedKeyPoints: ['Direct notification without delay', 'Presenting solution options along with problem', 'Action plan to remediate'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_38',
    questionText: 'How do you approach conducting a code review for a junior engineer to ensure feedback is encouraging yet rigorous?',
    subCategory: 'conflict_resolution',
    topic: 'leadership',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['leadership', 'experienced'],
    active: true,
    targetFocus: 'Constructive Code Reviewing & Coaching',
    expectedKeyPoints: ['Explaining the WHY behind changes', 'Distinguishing between nitpicks and blocking bugs', 'Praising good implementations'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_39',
    questionText: 'Tell me about a time when you received contradictory instructions or requirements from two different leaders.',
    subCategory: 'conflict_resolution',
    topic: 'conflict_resolution',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['conflict-resolution', 'star', 'experienced'],
    active: true,
    targetFocus: 'Alignment & Conflict Navigation',
    expectedKeyPoints: ['Bringing stakeholders together', 'Highlighting trade-offs and impact on goals', 'Securing unified alignment'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_40',
    questionText: 'How do you foster an inclusive environment where all team members feel comfortable sharing alternative technical ideas?',
    subCategory: 'conflict_resolution',
    topic: 'leadership',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['leadership', 'experienced'],
    active: true,
    targetFocus: 'Inclusive Collaboration',
    expectedKeyPoints: ['Active listening', 'Encouraging quieter voices in meetings', 'Valuing diverse technical viewpoints'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_41',
    questionText: 'Describe a situation where a customer or end-user reported a frustrating problem. How did you handle their concern?',
    subCategory: 'conflict_resolution',
    topic: 'workplace_situations',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['workplace-situations', 'star', 'experienced'],
    active: true,
    targetFocus: 'Customer Empathy & Problem Ownership',
    expectedKeyPoints: ['Empathy and validation of frustration', 'Clear timeline for fix', 'Root cause resolution'],
    estimatedTimeSec: 110,
  },

  // --- Category 6: Adaptability & Problem Solving ---
  {
    id: 'gen_42',
    questionText: 'Tell me about a time when project requirements changed midway through development. How did you adapt your code?',
    subCategory: 'adaptability',
    topic: 'adaptability',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['adaptability', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Flexibility & Modular Design',
    expectedKeyPoints: ['Decoupled architecture easing changes', 'Positive mindset towards shifting priorities', 'Refactoring without friction'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_43',
    questionText: 'Describe your step-by-step methodology when debugging a complex intermittent bug that is hard to reproduce.',
    subCategory: 'adaptability',
    topic: 'problem_solving',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['problem-solving', 'fresher-friendly'],
    active: true,
    targetFocus: 'Systematic Debugging Methodology',
    expectedKeyPoints: ['Reproducable test environment creation', 'Log analysis & instrumentation', 'Isolating variables systematically'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_44',
    questionText: 'Tell me about a time you had to work with legacy code that lacked tests or documentation. How did you handle it?',
    subCategory: 'adaptability',
    topic: 'adaptability',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['adaptability', 'star', 'experienced'],
    active: true,
    targetFocus: 'Legacy Code Navigation',
    expectedKeyPoints: ['Writing characterization tests before refactoring', 'Incremental changes over rewrite', 'Adding missing documentation'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_45',
    questionText: 'How do you evaluate whether to adopt a new third-party library versus building a custom solution in-house?',
    subCategory: 'adaptability',
    topic: 'decision_making',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['decision-making', 'fresher-friendly'],
    active: true,
    targetFocus: 'Build vs Buy Decision Making',
    expectedKeyPoints: ['Evaluating maintenance overhead & security', 'Community support & license audit', 'Core business value vs commodity tooling'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_46',
    questionText: 'Describe a scenario where you faced a technical roadblock you had never encountered before. What was your breakthrough?',
    subCategory: 'adaptability',
    topic: 'problem_solving',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['problem-solving', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Resourcefulness & Breakthrough Thinking',
    expectedKeyPoints: ['Deconstructing problem into smaller components', 'Researching GitHub issues/docs/whitepapers', 'Minimal working PoC'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_47',
    questionText: 'How do you ensure system scalability when designing a feature that could experience a 10x sudden surge in traffic?',
    subCategory: 'adaptability',
    topic: 'general_technical',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['general-technical', 'experienced'],
    active: true,
    targetFocus: 'Forward-Looking System Resilience',
    expectedKeyPoints: ['Stateless application design', 'Caching strategies & rate limiting', 'Asynchronous queue processing'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_48',
    questionText: 'Tell me about a time you made an architectural decision that turned out to be sub-optimal later. What did you learn?',
    subCategory: 'adaptability',
    topic: 'decision_making',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['decision-making', 'star', 'experienced'],
    active: true,
    targetFocus: 'Reflection & Architectural Retrospective',
    expectedKeyPoints: ['Honest post-mortem analysis', 'Understanding failure modes', 'Applying lessons to future designs'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_49',
    questionText: 'How do you handle technical debt in a codebase when there is constant business pressure for new features?',
    subCategory: 'adaptability',
    topic: 'decision_making',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['decision-making', 'experienced'],
    active: true,
    targetFocus: 'Technical Debt Strategy',
    expectedKeyPoints: ['Boy Scout Rule (leave code cleaner)', 'Quantifying debt cost to stakeholders', 'Allocating percentage of sprint time for refactoring'],
    estimatedTimeSec: 100,
  },

  // --- Category 7: Leadership & Initiative ---
  {
    id: 'gen_50',
    questionText: 'Tell me about a time you led a project or initiative from start to finish, even if you were not officially a manager.',
    subCategory: 'leadership',
    topic: 'leadership',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['leadership', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Informal Leadership & Driving Execution',
    expectedKeyPoints: ['Setting clear milestones', 'Delegating and supporting teammates', 'Delivering on time'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_51',
    questionText: 'How do you mentor junior developers or onboard new engineers into your codebase effectively?',
    subCategory: 'leadership',
    topic: 'leadership',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['leadership', 'experienced'],
    active: true,
    targetFocus: 'Mentorship & Onboarding Structure',
    expectedKeyPoints: ['Pair programming sessions', 'Incremental starter tasks', 'Documentation and safe environment for questions'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_52',
    questionText: 'Describe a situation where you advocated for a new tech stack, framework, or process change to senior management.',
    subCategory: 'leadership',
    topic: 'leadership',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['leadership', 'star', 'experienced'],
    active: true,
    targetFocus: 'Technical Advocacy & Business Justification',
    expectedKeyPoints: ['Building a PoC', 'Demonstrating ROI / performance metrics', 'Risk assessment and migration plan'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_53',
    questionText: 'How do you handle situations where team consensus cannot be reached on a critical decision?',
    subCategory: 'leadership',
    topic: 'decision_making',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['decision-making', 'experienced'],
    active: true,
    targetFocus: 'Decisiveness & Alignment',
    expectedKeyPoints: ['Evaluating trade-offs transparently', 'Seeking tie-breaker input from staff/principal architect', 'Ensuring full team buy-in after decision'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_54',
    questionText: 'Tell me about a time you identified a security vulnerability or performance bottleneck and fixed it proactively.',
    subCategory: 'leadership',
    topic: 'problem_solving',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['problem-solving', 'star', 'experienced'],
    active: true,
    targetFocus: 'Proactive Quality & Security',
    expectedKeyPoints: ['Security/Performance audit mindset', 'Impact assessment', 'Seamless patch deployment'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_55',
    questionText: 'How do you encourage peer accountability and code quality standards across a remote or hybrid engineering team?',
    subCategory: 'leadership',
    topic: 'leadership',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['leadership', 'experienced'],
    active: true,
    targetFocus: 'Remote Team Standards & Culture',
    expectedKeyPoints: ['Automated CI/CD linters & security scanners', 'Clear PR guidelines', 'Asynchronous communication hygiene'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_56',
    questionText: 'Tell me about a time you had to step in and help complete a failing project for another team member.',
    subCategory: 'leadership',
    topic: 'behavioral_questions',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['behavioral-questions', 'star', 'experienced'],
    active: true,
    targetFocus: 'Team First Mindset & Support',
    expectedKeyPoints: ['Empathetic intervention', 'Quick context gathering', 'Helping cross the finish line without taking credit'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_57',
    questionText: 'What is your strategy for breaking down a large, multi-month epic into small, testable sprint tasks?',
    subCategory: 'leadership',
    topic: 'time_management',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['time-management', 'experienced'],
    active: true,
    targetFocus: 'Decomposition & Task Breakdown',
    expectedKeyPoints: ['Vertical slicing over horizontal layers', 'Defining clear Acceptance Criteria', 'Decoupling dependencies'],
    estimatedTimeSec: 110,
  },

  // --- Category 8: Stress Management & Failure Response ---
  {
    id: 'gen_58',
    questionText: 'Tell me about a project that failed or missed its objectives completely. What went wrong and what did you learn?',
    subCategory: 'stress_management',
    topic: 'failure_setbacks',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['failure-setbacks', 'fresher-friendly'],
    active: true,
    targetFocus: 'Failure Analysis & Resilience',
    expectedKeyPoints: ['Unvarnished accountability', 'Root cause identification', 'Actionable lessons carried forward'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_59',
    questionText: 'How do you maintain focus and calm when working under intense pressure during a production crisis?',
    subCategory: 'stress_management',
    topic: 'stress_management',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['stress-management', 'experienced'],
    active: true,
    targetFocus: 'Composure under Fire',
    expectedKeyPoints: ['Methodical step-by-step triage', 'Silencing noise & staying focused on data', 'Clear communication to incident command'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_60',
    questionText: 'Describe a situation where you had to work with a difficult personality or manager. How did you maintain professionalism?',
    subCategory: 'stress_management',
    topic: 'workplace_situations',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['workplace-situations', 'star', 'experienced'],
    active: true,
    targetFocus: 'Emotional Intelligence & Professionalism',
    expectedKeyPoints: ['Focusing on facts over emotions', 'Finding common goals', 'Maintaining professional boundaries'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_61',
    questionText: 'Tell me about a time you felt overwhelmed by work volume. How did you reset and regain control?',
    subCategory: 'stress_management',
    topic: 'stress_management',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['stress-management', 'star', 'fresher-friendly'],
    active: true,
    targetFocus: 'Self-Care & Burnout Prevention',
    expectedKeyPoints: ['Task triage & delegation', 'Setting realistic boundaries with management', 'Regaining focus through organization'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_62',
    questionText: 'How do you handle unexpected negative feedback on a feature you spent weeks developing?',
    subCategory: 'stress_management',
    topic: 'stress_management',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['stress-management', 'fresher-friendly'],
    active: true,
    targetFocus: 'Resilience to Rejection / Feedback',
    expectedKeyPoints: ['Separating self-worth from code output', 'Listening to user feedback objectively', 'Iterating towards a better design'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_63',
    questionText: 'Tell me about a time when you made a mistake that impacted a customer or user. How did you make it right?',
    subCategory: 'stress_management',
    topic: 'failure_setbacks',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['failure-setbacks', 'star', 'experienced'],
    active: true,
    targetFocus: 'Accountability & Remediation',
    expectedKeyPoints: ['Immediate ownership without making excuses', 'Customer remediation action', 'Long-term guardrail implementation'],
    estimatedTimeSec: 120,
  },
  {
    id: 'gen_64',
    questionText: 'What strategies do you use to keep your energy and enthusiasm high when working on long, monotonous projects?',
    subCategory: 'stress_management',
    topic: 'stress_management',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['stress-management', 'fresher-friendly'],
    active: true,
    targetFocus: 'Sustained Engagement',
    expectedKeyPoints: ['Finding micro-milestones to celebrate', 'Focusing on end-user impact', 'Refactoring small parts of code for joy'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_65',
    questionText: 'Describe a scenario where you had to say "no" to a feature request from a senior manager or stakeholder.',
    subCategory: 'stress_management',
    topic: 'workplace_situations',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['workplace-situations', 'star', 'experienced'],
    active: true,
    targetFocus: 'Assertiveness & Expectation Management',
    expectedKeyPoints: ['Data-backed explanation of constraints', 'Offering alternative options', 'Protecting team velocity and quality'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_66',
    questionText: 'What is your protocol when you notice a security flaw or vulnerability right before a major release launch?',
    subCategory: 'stress_management',
    topic: 'stress_management',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['stress-management', 'experienced'],
    active: true,
    targetFocus: 'Ethics & Quality Gatekeeping',
    expectedKeyPoints: ['Halting release until assessed', 'Creating hotfix / patch', 'Transparent risk disclosure'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_67',
    questionText: 'Tell me about a time you had to quickly pivot your work due to a sudden shift in business strategy.',
    subCategory: 'stress_management',
    topic: 'adaptability',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['adaptability', 'star', 'experienced'],
    active: true,
    targetFocus: 'Business Agility',
    expectedKeyPoints: ['Gracefully archiving ongoing work', 'Aligning with new business context', 'Rapid start on new strategy'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_68',
    questionText: 'How do you manage stress when learning a brand new language or paradigm under time constraints?',
    subCategory: 'stress_management',
    topic: 'learning_ability',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['learning-ability', 'fresher-friendly'],
    active: true,
    targetFocus: 'Learning under Constraint',
    expectedKeyPoints: ['Focusing on core syntax & patterns first', 'Leveraging existing conceptual mental models', 'Building small test apps'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_69',
    questionText: 'Describe a situation where you had to lead a post-mortem meeting after a major system outage.',
    subCategory: 'stress_management',
    topic: 'workplace_situations',
    difficulty: 'hard',
    experienceLevels: ['three_years', 'four_plus'],
    tags: ['workplace-situations', 'star', 'experienced'],
    active: true,
    targetFocus: 'Blameless Post-Mortem Leadership',
    expectedKeyPoints: ['Focusing on systemic fixes rather than blaming individuals', '5 Whys methodology', 'Creating actionable prevention tickets'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_70',
    questionText: 'Tell me about a time you worked with a cross-functional team (designers, PMs, QA) and how you ensured smooth collaboration.',
    subCategory: 'stress_management',
    topic: 'teamwork',
    difficulty: 'medium',
    experienceLevels: ['one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['teamwork', 'star', 'experienced'],
    active: true,
    targetFocus: 'Cross-Functional Collaboration',
    expectedKeyPoints: ['Early alignment meetings', 'Shared terminology', 'Continuous demo feedback loops'],
    estimatedTimeSec: 110,
  },
  {
    id: 'gen_71',
    questionText: 'What is the most valuable lesson you have learned about teamwork from your previous work or academic experiences?',
    subCategory: 'stress_management',
    topic: 'teamwork',
    difficulty: 'medium',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['teamwork', 'fresher-friendly'],
    active: true,
    targetFocus: 'Reflective Teamwork Insights',
    expectedKeyPoints: ['Communication is key', 'Trust and delegation', 'Shared ownership of failures and wins'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_72',
    questionText: 'Why do you believe you will succeed in this role at our company, and what key value will you bring on Day 1?',
    subCategory: 'self_introduction',
    topic: 'motivation',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['motivation', 'fresher-friendly'],
    active: true,
    targetFocus: 'Closing Pitch & Value Delivery',
    expectedKeyPoints: ['Confident summary of technical & cultural fit', 'Immediate impact readiness', 'Enthusiasm for the journey ahead'],
    estimatedTimeSec: 90,
  },
  {
    id: 'gen_73',
    questionText: 'To get started, could you please introduce yourself and tell me a little about your background?',
    subCategory: 'self_introduction',
    topic: 'self_introduction',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['self-introduction', 'intro-opener', 'fresher-friendly'],
    active: true,
    targetFocus: 'Introduction & Background',
    expectedKeyPoints: ['Name, education or current role', 'Main interests and skills', 'A relevant project or experience'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_74',
    questionText: 'Before we get into the details, could you briefly introduce yourself and what you are currently studying or working on?',
    subCategory: 'self_introduction',
    topic: 'self_introduction',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['self-introduction', 'intro-opener', 'fresher-friendly'],
    active: true,
    targetFocus: 'Introduction & Current Focus',
    expectedKeyPoints: ['Current studies or role', 'Areas of interest', 'What they are building or learning'],
    estimatedTimeSec: 100,
  },
  {
    id: 'gen_75',
    questionText: 'Could you tell me a little about yourself, your background, and what interests you most in technology?',
    subCategory: 'self_introduction',
    topic: 'self_introduction',
    difficulty: 'easy',
    experienceLevels: ['fresher', 'one_year', 'two_years', 'three_years', 'four_plus'],
    tags: ['self-introduction', 'intro-opener', 'fresher-friendly'],
    active: true,
    targetFocus: 'Introduction & Interests',
    expectedKeyPoints: ['Background summary', 'Technology interests', 'Link between interests and experience'],
    estimatedTimeSec: 100,
  },
];

// ---------------------------------------------------------------------------
// Selection
// ---------------------------------------------------------------------------

/**
 * Coverage groups, in interview order. The 3 HR slots of an interview each come
 * from a different group, and the groups use disjoint topics so two HR questions
 * can never cover the same topic:
 *   opening    -> ALWAYS the first question: an introduction ("tell me about yourself")
 *   behavioral -> one behavioural / situational question
 *   growth     -> closing question about motivation, goals, strengths, learning...
 */
export type CoverageGroupId = 'opening' | 'behavioral' | 'growth';

const COVERAGE_GROUPS: { id: CoverageGroupId; topics: GeneralTopic[] }[] = [
  { id: 'opening', topics: ['self_introduction'] },
  {
    id: 'behavioral',
    topics: [
      'teamwork', 'conflict_resolution', 'stress_management', 'failure_setbacks',
      'workplace_situations', 'behavioral_questions', 'adaptability', 'communication', 'leadership',
    ],
  },
  {
    id: 'growth',
    topics: [
      'motivation', 'strengths', 'weaknesses', 'career_goals', 'learning_ability', 'time_management',
      'work_ethic', 'decision_making', 'problem_solving', 'creativity', 'general_technical', 'achievements',
    ],
  },
];

const RECENT_KEY = 'prepgenius_recent_general_q';
const RECENT_LIMIT = 36; // roughly the last 12 interviews of 3 HR questions

function readRecent(): string[] {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(RECENT_KEY) : null;
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Remember which generic questions were used so upcoming interviews vary. */
export function markGeneralQuestionsUsed(ids: string[]): void {
  try {
    const next = [...ids, ...readRecent().filter((id) => !ids.includes(id))].slice(0, RECENT_LIMIT);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable: variety across interviews degrades gracefully
  }
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface GeneralQuestionOptions {
  experienceLevel?: ExperienceLevel;
  /** ids already used in the current interview */
  excludeIds?: string[];
  /** ids used in recent interviews (defaults to the stored history) */
  recentIds?: string[];
  /** set false to pick without recording; call markGeneralQuestionsUsed later */
  markUsed?: boolean;
}

const groupOf = (topic: GeneralTopic): CoverageGroupId =>
  COVERAGE_GROUPS.find((g) => g.topics.includes(topic))?.id ?? 'growth';

/**
 * Picks `count` distinct generic questions: active only, appropriate for the
 * experience level, one per coverage group in interview order (introduction
 * first), preferring questions that were not used in recent interviews.
 * Randomized with Fisher-Yates.
 */
export function selectGeneralQuestions(count = 3, opts: GeneralQuestionOptions = {}): RawGeneralQuestion[] {
  const level = opts.experienceLevel;
  const exclude = new Set(opts.excludeIds ?? []);
  const recent = new Set(opts.recentIds ?? readRecent());

  const eligible = GENERAL_QUESTIONS_DATABASE.filter(
    (q) => q.active && !exclude.has(q.id) && (!level || q.experienceLevels.includes(level))
  );

  const chosen: RawGeneralQuestion[] = [];
  const takeFrom = (candidates: RawGeneralQuestion[]): boolean => {
    const fresh = shuffle(candidates.filter((q) => !recent.has(q.id) && !chosen.includes(q)));
    const any = shuffle(candidates.filter((q) => !chosen.includes(q)));
    const pick = fresh[0] ?? any[0];
    if (pick) chosen.push(pick);
    return !!pick;
  };

  for (let i = 0; i < count; i++) {
    const group = COVERAGE_GROUPS[i % COVERAGE_GROUPS.length];
    const inGroup = eligible.filter((q) => group.topics.includes(q.topic));
    if (!takeFrom(inGroup)) takeFrom(eligible);
  }
  return chosen;
}

function toInterviewQuestion(q: RawGeneralQuestion, idx: number): InterviewQuestion {
  const group = groupOf(q.topic);
  const kind: QuestionKind = group === 'behavioral' ? 'behavioral' : 'hr';
  return {
    id: `gen_q_${idx + 1}_${q.id}`,
    sourceId: q.id,
    index: idx + 1,
    questionText: q.questionText,
    category: group === 'opening' ? 'icebreaker' : group === 'behavioral' ? 'behavioral' : 'general_hr',
    kind,
    difficulty: q.difficulty,
    treeNode: `hr.${q.topic}`,
    topicKey: `hr.${q.topic}`,
    targetFocus: `[General HR // ${q.targetFocus}]`,
    expectedKeyPoints: q.expectedKeyPoints,
    estimatedTimeSec: q.estimatedTimeSec,
    phase: 'general_hr',
    engineSource: 'LOCAL_ADAPTIVE' as const,
    modelUsed: 'PrepGenius General HR Database',
  };
}

/**
 * Generic HR questions for one interview, in interview order:
 * [0] introduction ("tell me about yourself"), [1] behavioural, [2] closing/growth.
 */
export function getRandomGeneralQuestions(count = 3, opts: GeneralQuestionOptions = {}): InterviewQuestion[] {
  const picked = selectGeneralQuestions(count, opts);
  if (opts.markUsed !== false) markGeneralQuestionsUsed(picked.map((q) => q.id));
  return picked.map(toInterviewQuestion);
}

export interface ReplacementOptions {
  experienceLevel?: ExperienceLevel;
  /** coverage group the replacement should come from (falls back to any group) */
  group?: CoverageGroupId;
  /** application-level validator, typically QuestionHistory.check(...).ok */
  isAcceptable: (candidate: { id: string; text: string; topicKey: string }) => boolean;
}

/** Group of an already chosen HR question (by its topic key). */
export function coverageGroupOfTopicKey(topicKey: string | undefined): CoverageGroupId | undefined {
  if (!topicKey?.startsWith('hr.')) return undefined;
  return groupOf(topicKey.slice(3) as GeneralTopic);
}

/**
 * Finds another database question when the planned one was rejected by the
 * duplicate guard. Prefers the same coverage group, then any group.
 */
export function pickReplacementGeneralQuestion(position: number, opts: ReplacementOptions): InterviewQuestion | null {
  const level = opts.experienceLevel;
  const eligible = shuffle(
    GENERAL_QUESTIONS_DATABASE.filter((q) => q.active && (!level || q.experienceLevels.includes(level)))
  );
  const ok = (q: RawGeneralQuestion) => opts.isAcceptable({ id: q.id, text: q.questionText, topicKey: `hr.${q.topic}` });
  const sameGroup = opts.group ? eligible.filter((q) => groupOf(q.topic) === opts.group) : [];
  const pick = sameGroup.find(ok) ?? eligible.find(ok);
  return pick ? toInterviewQuestion(pick, position) : null;
}
