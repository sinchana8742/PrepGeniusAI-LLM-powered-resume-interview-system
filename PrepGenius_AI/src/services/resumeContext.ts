import type { ExperienceLevel, UserProfile } from '../types';

/**
 * Resume understanding that does NOT need an LLM.
 *
 * Why local: project names, technologies and experience level are needed
 * instantly (to plan the 11-question tree, to filter the question bank, to
 * build safe fallback questions) and must never be hallucinated. Everything
 * returned here is literally present in the resume text or profile.
 */

export interface ResumeProject {
  name: string;
  technologies: string[];
  /** Raw text of the project block (trimmed) */
  details: string;
}

export interface ResumeContext {
  candidateName: string;
  experienceLevel: ExperienceLevel;
  experienceYears: number;
  skills: string[];
  projects: ResumeProject[];
  hasWorkExperience: boolean;
  hasInternship: boolean;
  /** Raw experience / internship section text (trimmed), if any */
  experienceText: string;
  education: string;
  certifications: string[];
  /** The resume text clipped to a prompt-friendly size */
  resumeSnippet: string;
}

// ---------------------------------------------------------------------------
// Experience level
// ---------------------------------------------------------------------------

export function detectExperienceLevel(profile: Pick<UserProfile, 'experienceYears' | 'seniority'>): ExperienceLevel {
  const years = Number.isFinite(profile.experienceYears) ? profile.experienceYears : 0;
  if (profile.seniority === 'intern' || years < 1) return 'fresher';
  if (years < 2) return 'one_year';
  if (years < 3) return 'two_years';
  if (years < 4) return 'three_years';
  return 'four_plus';
}

export const EXPERIENCE_LABEL: Record<ExperienceLevel, string> = {
  fresher: 'Fresher (0 years)',
  one_year: '1 year',
  two_years: '2 years',
  three_years: '3 years',
  four_plus: '4+ years',
};

/** Plain-language expectation text injected into prompts so the AI calibrates. */
export const EXPERIENCE_EXPECTATIONS: Record<ExperienceLevel, string> = {
  fresher:
    'FRESHER (0 years). Focus on fundamentals, academic/personal projects, internships, learning ability, teamwork and implementation basics. ' +
    'NEVER assume production systems, on-call duty, team leadership or professional deadlines. A correct, clear fundamental explanation deserves a strong score even without architecture or scalability discussion.',
  one_year:
    '1 YEAR. Expect practical implementation, debugging, ownership of small features, collaboration and real-world problem solving. Light trade-off reasoning is welcome; do not expect system design leadership.',
  two_years:
    '2 YEARS. Expect solid implementation, debugging methodology, technical decisions with reasons, project ownership and collaboration. Some trade-off reasoning is expected.',
  three_years:
    '3 YEARS. Expect architecture reasoning, scalability awareness, trade-offs, production problems, ownership and technical decision making. Generic textbook answers without real-world reasoning should score lower.',
  four_plus:
    '4+ YEARS. Expect system design, scalability, trade-offs, production incident handling, mentoring/leadership signals, project management and strong technical decision making backed by concrete experience.',
};

// ---------------------------------------------------------------------------
// Technology vocabulary
// ---------------------------------------------------------------------------

export const KNOWN_TECH: string[] = [
  'Python', 'Java', 'JavaScript', 'TypeScript', 'C++', 'C#', 'C', 'Go', 'Golang', 'Rust', 'Kotlin', 'Swift', 'PHP', 'Ruby', 'Dart', 'R', 'MATLAB', 'Scala',
  'React', 'React Native', 'Next.js', 'Angular', 'Vue', 'Svelte', 'Redux', 'Tailwind', 'Bootstrap', 'HTML', 'CSS', 'jQuery',
  'Node.js', 'Express', 'NestJS', 'Flask', 'Django', 'FastAPI', 'Spring Boot', 'Spring', 'Laravel', '.NET', 'ASP.NET', 'Flutter',
  'SQLite', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Firebase', 'Supabase', 'DynamoDB', 'Cassandra', 'Oracle', 'SQL Server', 'SQL', 'NoSQL', 'Elasticsearch',
  'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'Jenkins', 'GitHub Actions', 'CI/CD', 'Linux', 'Nginx', 'Git', 'GitHub',
  'REST', 'GraphQL', 'gRPC', 'WebSocket', 'Kafka', 'RabbitMQ', 'Microservices', 'JWT', 'OAuth',
  'TensorFlow', 'PyTorch', 'Keras', 'scikit-learn', 'Pandas', 'NumPy', 'OpenCV', 'NLP', 'Machine Learning', 'Deep Learning', 'LLM', 'LangChain',
  'Arduino', 'Raspberry Pi', 'IoT', 'MQTT', 'QR', 'SMS', 'Twilio', 'Selenium', 'Jest', 'Cypress', 'Postman', 'Figma', 'Android', 'Unity',
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

/** Returns the known technologies literally mentioned in `text` (case-insensitive, word-bounded). */
export function extractTechnologies(text: string): string[] {
  if (!text) return [];
  const found: string[] = [];
  for (const tech of KNOWN_TECH) {
    const pattern = new RegExp(`(^|[^A-Za-z0-9+#])${escapeRegex(tech)}(?![A-Za-z0-9+#])`, 'i');
    // single-letter languages (C, R, Go) are only trusted in their canonical case to avoid false hits
    if (tech.length <= 2 && !new RegExp(`(^|[^A-Za-z0-9+#])${escapeRegex(tech)}(?![A-Za-z0-9+#])`).test(text)) continue;
    if (pattern.test(text)) found.push(tech);
  }
  // drop generic entries that are subsumed by a more specific one
  return found.filter(
    (t) =>
      !(t === 'Spring' && found.includes('Spring Boot')) &&
      !(t === 'SQL' && found.some((x) => ['MySQL', 'PostgreSQL', 'SQLite', 'SQL Server'].includes(x)))
  );
}

// ---------------------------------------------------------------------------
// Section parsing
// ---------------------------------------------------------------------------

type SectionKey = 'projects' | 'experience' | 'internship' | 'skills' | 'education' | 'certifications' | 'other';

const HEADING_PATTERNS: [SectionKey, RegExp][] = [
  ['projects', /^(academic\s+|personal\s+|key\s+|major\s+|technical\s+)?projects?(\s+experience)?$/i],
  ['internship', /^(internships?|internship\s+experience|training)$/i],
  ['experience', /^(((professional|work|relevant|industry)\s+)?experience(\s+summary)?|employment(\s+history)?|work\s+history)$/i],
  ['skills', /^(((technical|core|key)\s+)?skills?(\s+(summary|set))?|technologies|tech\s+stack)$/i],
  ['education', /^education(al)?(\s+(background|qualifications?))?$/i],
  ['certifications', /^(certifications?|certificates?|courses?|licenses?(\s+&\s+certifications?)?)$/i],
];

function detectHeading(line: string): SectionKey | 'other-heading' | null {
  const cleaned = line.replace(/[:\-–—_•*#|]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length > 40) return null;
  for (const [key, re] of HEADING_PATTERNS) {
    if (re.test(cleaned)) return key;
  }
  // other well known section headings terminate the previous section
  if (/^(summary|objective|profile|achievements?|awards?|honou?rs|extracurricular(s)?|activities|interests|languages|references|publications|volunteer(ing)?|declaration|contact|about me|career objective)$/i.test(cleaned)) {
    return 'other-heading';
  }
  return null;
}

function splitSections(text: string): Record<SectionKey, string> {
  const sections: Record<SectionKey, string[]> = {
    projects: [], experience: [], internship: [], skills: [], education: [], certifications: [], other: [],
  };
  let current: SectionKey = 'other';
  for (const line of text.split(/\r?\n/)) {
    const heading = detectHeading(line.trim());
    if (heading === 'other-heading') {
      current = 'other';
      continue;
    }
    if (heading) {
      current = heading;
      continue;
    }
    sections[current].push(line);
  }
  const out = {} as Record<SectionKey, string>;
  (Object.keys(sections) as SectionKey[]).forEach((k) => (out[k] = sections[k].join('\n').trim()));
  return out;
}

const BULLET = /^\s*([•\-–—*▪●◦·]|\d+[.)])\s+/;

function parseProjects(section: string): ResumeProject[] {
  if (!section) return [];
  const lines = section.split(/\r?\n/).map((l) => l.trim());
  const blocks: { title: string; body: string[] }[] = [];

  const looksLikeTitle = (line: string, next: string | undefined, prev: string | undefined): boolean => {
    if (!line || BULLET.test(line)) return false;
    if (line.length > 90) return false;
    const words = line.split(/\s+/).length;
    if (words > 14) return false;
    if (/[.]$/.test(line) && words > 6) return false;
    const nextIsDetail = !!next && (BULLET.test(next) || next.length > 40);
    const afterGap = prev === undefined || prev === '';
    return afterGap || (nextIsDetail && /[|–—-]|:/.test(line));
  };

  lines.forEach((line, i) => {
    if (looksLikeTitle(line, lines[i + 1], i > 0 ? lines[i - 1] : undefined)) {
      const title = line.split(/\s*[|–—:(]\s*|\s+-\s+/)[0].replace(/[•*]/g, '').trim();
      if (title.length >= 2) blocks.push({ title, body: [line] });
      return;
    }
    if (blocks.length && line) blocks[blocks.length - 1].body.push(line);
  });

  return blocks
    .map((b) => {
      const details = b.body.join('\n').trim();
      return { name: b.title, technologies: extractTechnologies(details), details: details.slice(0, 900) };
    })
    .filter((p) => p.name.length > 1 && p.details.length > 15)
    .slice(0, 6);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function buildResumeContext(profile: UserProfile): ResumeContext {
  const text = profile.resumeText || '';
  const sections = splitSections(text);

  const projects = parseProjects(sections.projects);
  const experienceText = [sections.internship, sections.experience].filter(Boolean).join('\n').trim();
  const hasInternship = sections.internship.length > 25 || /\bintern(ship)?\b/i.test(sections.experience);
  const hasWorkExperience = sections.experience.length > 25 && !/^intern/i.test(sections.experience.trim());

  const fromText = extractTechnologies(`${sections.skills}\n${text}`);
  const skills = Array.from(new Set([...(profile.skills || []), ...fromText])).slice(0, 30);

  const certifications = sections.certifications
    .split(/\r?\n/)
    .map((l) => l.replace(BULLET, '').trim())
    .filter((l) => l.length > 3)
    .slice(0, 6);

  return {
    candidateName: profile.name || 'Candidate',
    experienceLevel: detectExperienceLevel(profile),
    experienceYears: profile.experienceYears,
    skills,
    projects,
    hasWorkExperience,
    hasInternship,
    experienceText: experienceText.slice(0, 1200),
    education: sections.education.slice(0, 300),
    certifications,
    resumeSnippet: text.slice(0, 2600),
  };
}
