import * as pdfjsLib from 'pdfjs-dist';
// Import worker directly as URL for Vite
// @ts-ignore
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';

if (typeof window !== 'undefined') {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
  } catch (e) {
    console.warn('PDF Worker assignment warning:', e);
  }
}

export interface ExtractedResumeData {
  text: string;
  name?: string;
  email?: string;
  linkedin?: string;
  skills: string[];
  projects: string[];
  suggestedRole?: string;
  numPages: number;
}

export async function extractTextFromPDF(file: File): Promise<ExtractedResumeData> {
  let fullText = '';
  let numPages = 1;

  try {
    const arrayBuffer = await file.arrayBuffer();

    // Stage 1: Try PDF.js parsing
    try {
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(arrayBuffer),
        useSystemFonts: true,
      });

      const pdf = await loadingTask.promise;
      numPages = pdf.numPages;

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        
        let lastY: number | null = null;
        let pageStr = '';

        for (const item of textContent.items as any[]) {
          if ('str' in item && typeof item.str === 'string') {
            if (lastY !== null && Math.abs(item.transform[5] - lastY) > 5) {
              pageStr += '\n';
            }
            pageStr += item.str + ' ';
            lastY = item.transform[5];
          }
        }
        fullText += pageStr + '\n\n';
      }
    } catch (pdfjsErr) {
      console.warn('PDF.js parsing failed or was blocked, utilizing tagged byte extractor:', pdfjsErr);
    }

    const cleaned = cleanExtractedText(fullText);
    
    // If standard extraction resulted in too little text (e.g. custom font encoding / tagged PDF)
    if (!cleaned || cleaned.length < 50) {
      const fallbackText = extractTextFromTaggedPdf(arrayBuffer);
      if (fallbackText && fallbackText.length > cleaned.length) {
        fullText = fallbackText;
      }
    }

    const finalText = cleanExtractedText(fullText);
    const skills = extractSkillsHeuristic(finalText);
    const name = extractNameFromResume(finalText);
    const email = extractEmailFromResume(finalText);
    const linkedin = extractLinkedInFromResume(finalText);
    const projects = extractProjectsFromResume(finalText);
    const suggestedRole = extractSuggestedRole(finalText);

    return {
      text: finalText,
      name,
      email,
      linkedin,
      skills,
      projects,
      suggestedRole,
      numPages: Math.max(1, numPages),
    };
  } catch (error) {
    console.error('PDF parsing completely failed:', error);
    return {
      text: '',
      skills: [],
      projects: [],
      numPages: 0,
    };
  }
}

/**
 * Universal fallback extractor for Tagged PDFs, Canva resumes, and raw text streams.
 */
export function extractTextFromTaggedPdf(buffer: ArrayBuffer): string {
  try {
    const bytes = new Uint8Array(buffer);
    const rawString = new TextDecoder('latin1').decode(bytes);

    const sections: string[] = [];
    const seen = new Set<string>();

    const addLine = (line: string) => {
      const clean = line
        .replace(/\\([()\\])/g, '$1')
        .replace(/\\r/g, '\n')
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      
      if (clean && clean.length > 1 && !seen.has(clean.toLowerCase())) {
        // Filter out single raw artifact symbols or binary junk
        if (!/^[^\w\s]+$/.test(clean)) {
          seen.add(clean.toLowerCase());
          sections.push(clean);
        }
      }
    };

    // 1. Tagged Struct & Meta Elements (/E (...), /Title (...), /Contents (...), /Alt (...), /ActualText (...))
    const tagRegex = /\/(?:E|Title|Contents|Alt|ActualText)\s*\(([\s\S]*?)\)(?=\s*\/|\s*>>|\s*endobj)/g;
    let m;
    while ((m = tagRegex.exec(rawString)) !== null) {
      const content = m[1];
      if (content && content.length > 0) {
        addLine(content);
      }
    }

    // 2. Direct string literals in TJ / Tj
    const tjRegex = /\(([^()]{3,200})\)\s*Tj/g;
    while ((m = tjRegex.exec(rawString)) !== null) {
      addLine(m[1]);
    }

    // 3. Array blocks [(str) (str)] TJ
    const arrayRegex = /\[([\s\S]*?)\]\s*TJ/g;
    while ((m = arrayRegex.exec(rawString)) !== null) {
      const inner = m[1];
      const subRegex = /\(([^()]+)\)/g;
      let sm;
      let chunk = '';
      while ((sm = subRegex.exec(inner)) !== null) {
        chunk += sm[1] + ' ';
      }
      if (chunk.trim()) {
        addLine(chunk);
      }
    }

    return sections.join('\n');
  } catch (e) {
    console.warn('Tagged PDF byte extraction error:', e);
    return '';
  }
}

export function cleanExtractedText(rawText: string): string {
  return rawText
    .replace(/\\([()\\])/g, '$1')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function extractNameFromResume(text: string): string {
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  for (let i = 0; i < Math.min(8, lines.length); i++) {
    const line = lines[i];
    // Ignore short abbreviations or links
    if (
      line.length >= 3 &&
      line.length <= 40 &&
      !line.includes('@') &&
      !line.includes('http') &&
      !line.includes('linkedin.com') &&
      !line.toLowerCase().includes('resume') &&
      !line.toLowerCase().includes('curriculum') &&
      !line.toLowerCase().includes('undergraduate') &&
      !line.toLowerCase().includes('engineering')
    ) {
      const words = line.split(/\s+/);
      if (words.length >= 1 && words.length <= 4) {
        return line;
      }
    }
  }
  return '';
}

export function extractEmailFromResume(text: string): string {
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : '';
}

export function extractLinkedInFromResume(text: string): string {
  const match = text.match(/linkedin\.com\/in\/[a-zA-Z0-9-_]+/i);
  return match ? match[0] : '';
}

export function extractProjectsFromResume(text: string): string[] {
  const projects: string[] = [];
  const lines = text.split('\n');
  let inProjectsSection = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/^PROJECTS/i.test(line)) {
      inProjectsSection = true;
      continue;
    }
    if (inProjectsSection && /^(SKILLS|EDUCATION|EXPERIENCE|AWARDS|ADDITIONAL)/i.test(line)) {
      break;
    }
    if (inProjectsSection && line.length > 5 && !line.startsWith('•') && !line.startsWith('-')) {
      projects.push(line);
    }
  }

  // If projects list was empty, heuristic search for common project or experience titles
  if (projects.length === 0) {
    for (const line of lines) {
      if (line.length > 8 && line.length < 80 && !line.startsWith('•') && !line.startsWith('-') && !line.includes('@')) {
        if (/project|system|platform|application|engine|service|tool|pipeline/i.test(line)) {
          projects.push(line);
        }
      }
    }
  }

  return projects.slice(0, 4);
}

export function extractSuggestedRole(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('embedded') || lower.includes('nodemcu') || lower.includes('iot') || lower.includes('ece') || lower.includes('hardware')) {
    return 'Embedded Systems & Software Engineer';
  }
  if (lower.includes('machine learning') || lower.includes('tensorflow') || lower.includes('pytorch')) {
    return 'AI / ML Engineer';
  }
  if (lower.includes('backend') || lower.includes('distributed') || lower.includes('microservices')) {
    return 'Senior Backend Engineer';
  }
  if (lower.includes('frontend') || lower.includes('react') || lower.includes('ui design')) {
    return 'Frontend / Full Stack Engineer';
  }
  return 'Software Engineer';
}

export function extractSkillsHeuristic(text: string): string[] {
  const comprehensiveTechSkills = [
    // Languages
    'Python', 'Python Programming', 'C++', 'C', 'Embedded C', 'Java', 'JavaScript', 'Basic JavaScript', 'TypeScript', 'Go', 'Rust',
    'Assembly Language Program (ALP)', 'ALP', 'Assembly Language', 'HTML', 'HTML5', 'CSS', 'CSS3', 'SQL',
    // Embedded / Hardware / IoT
    'NodeMCU', 'IoT', 'Hardware', 'Computer Hardware', 'PC Building', 'Microcontrollers', 'Arduino',
    'Raspberry Pi', 'Sensors', 'Embedded Systems', 'Semiconductor', 'Troubleshooting',
    // Frameworks & Libraries
    'React', 'Next.js', 'Node.js', 'FastAPI', 'Express', 'Spring Boot', 'TensorFlow', 'TensorFlow Lite',
    'PyTorch', 'TailwindCSS', 'Redux', 'GraphQL', 'REST API',
    // Databases & Cloud
    'Firebase', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure',
    'Git', 'CI/CD', 'Linux',
    // Design & Tools
    'Coreldraw Designing', 'CorelDraw', 'Canva', 'Adobe Suite', 'Adobe Suits', 'Front-end web design', 'DTP',
  ];

  const foundSkills: string[] = [];
  const lowerText = text.toLowerCase();

  comprehensiveTechSkills.forEach((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-zA-Z0-9#+])${escaped}([^a-zA-Z0-9#+]|$)`, 'i');
    if (regex.test(lowerText) && !foundSkills.includes(skill)) {
      foundSkills.push(skill);
    }
  });

  return foundSkills;
}
