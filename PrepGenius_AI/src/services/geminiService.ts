import type { ATSReport } from '../types';

const STORAGE_KEY_API_KEY = 'prepgenius_gemini_api_key';
const STORAGE_KEY_BASE_URL = 'prepgenius_api_base_url';
const STORAGE_KEY_MODEL = 'prepgenius_ai_model';
const STORAGE_KEY_VERIFIED_STATUS = 'prepgenius_ai_verified_status';

export type AIStatusType = 'VERIFIED_LIVE' | 'LOCAL_ADAPTIVE' | 'KEY_ERROR';

export interface AIStatusInfo {
  status: AIStatusType;
  model: string;
  lastError?: string;
}

const statusListeners = new Set<(info: AIStatusInfo) => void>();

export function getAIStatus(): AIStatusInfo {
  const key = getStoredApiKey();
  if (!key) {
    return { status: 'LOCAL_ADAPTIVE', model: 'Local Adaptive Matrix' };
  }
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_KEY_VERIFIED_STATUS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
  }
  return { status: 'LOCAL_ADAPTIVE', model: 'Unverified Key (Using Adaptive Fallback)' };
}

export function setAIStatus(info: AIStatusInfo): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_VERIFIED_STATUS, JSON.stringify(info));
  }
  statusListeners.forEach((fn) => fn(info));
}

export function subscribeAIStatus(listener: (info: AIStatusInfo) => void): () => void {
  statusListeners.add(listener);
  listener(getAIStatus());
  return () => {
    statusListeners.delete(listener);
  };
}

export function getStoredApiKey(): string {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(STORAGE_KEY_API_KEY) || import.meta.env.VITE_GEMINI_API_KEY || '';
  }
  return '';
}

export function setStoredApiKey(key: string): void {
  if (typeof window !== 'undefined') {
    const trimmed = key.trim();
    localStorage.setItem(STORAGE_KEY_API_KEY, trimmed);
    if (!trimmed) {
      setAIStatus({ status: 'LOCAL_ADAPTIVE', model: 'Local Adaptive Matrix' });
    }
  }
}

export function getStoredApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(STORAGE_KEY_BASE_URL) || '';
  }
  return '';
}

export function setStoredApiBaseUrl(url: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_BASE_URL, url.trim());
  }
}

export function getStoredModel(): string {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(STORAGE_KEY_MODEL) || 'gemini-3.6-flash';
  }
  return 'gemini-3.6-flash';
}

export function setStoredModel(model: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY_MODEL, model.trim());
  }
}

export interface AIResponse {
  text: string;
  model: string;
  source: 'LIVE_AI' | 'LOCAL_ADAPTIVE';
}

// Live Connectivity Test for Settings Modal
export async function testAIConnection(
  apiKey?: string,
  baseUrl?: string,
  modelName?: string
): Promise<{ success: boolean; message: string; latencyMs: number; model: string }> {
  const key = (apiKey ?? getStoredApiKey()).trim();
  const base = (baseUrl ?? getStoredApiBaseUrl()).trim();
  const model = (modelName ?? getStoredModel()).trim();

  if (!key) {
    const info: AIStatusInfo = { status: 'LOCAL_ADAPTIVE', model: 'Local Adaptive Matrix' };
    setAIStatus(info);
    return {
      success: false,
      message: 'No API key entered. Platform runs on built-in Local Adaptive Matrix.',
      latencyMs: 0,
      model: 'Local Matrix',
    };
  }

  const start = performance.now();
  try {
    const res = await callAIWithFallback('Reply with the single word "READY" to test connectivity.', key, base, model);
    const latencyMs = Math.round(performance.now() - start);
    const info: AIStatusInfo = { status: 'VERIFIED_LIVE', model: res.model };
    setAIStatus(info);
    return {
      success: true,
      message: `Verified! Model "${res.model}" connected successfully.`,
      latencyMs,
      model: res.model,
    };
  } catch (err: any) {
    const latencyMs = Math.round(performance.now() - start);
    const info: AIStatusInfo = {
      status: 'KEY_ERROR',
      model: 'Fallback Active',
      lastError: err.message || 'API Connection Failed',
    };
    setAIStatus(info);
    return {
      success: false,
      message: err.message || 'Connection failed.',
      latencyMs,
      model: 'Error',
    };
  }
}

export interface AICallOptions {
  /** Lower for evaluation (consistency), higher for question phrasing. Default 0.7 */
  temperature?: number;
  /** Ask the provider for strict JSON output where supported */
  json?: boolean;
}

/**
 * Provider-agnostic entry point used by the interview engine.
 * Throws Error('NO_KEY') when no key is configured so callers can use their local fallback.
 */
export async function callAI(prompt: string, opts?: AICallOptions): Promise<AIResponse> {
  return callAIWithFallback(prompt, undefined, undefined, undefined, opts);
}

// Call AI (Google Gemini or OpenAI/Custom Proxy/OpenRouter) with progressive multi-endpoint fallback
async function callAIWithFallback(
  prompt: string,
  customKey?: string,
  customBaseUrl?: string,
  customModel?: string,
  opts?: AICallOptions
): Promise<AIResponse> {
  const temperature = opts?.temperature ?? 0.7;
  const key = (customKey ?? getStoredApiKey()).trim();
  const baseUrl = (customBaseUrl ?? getStoredApiBaseUrl()).trim();
  const configuredModel = (customModel ?? getStoredModel()).trim();

  if (!key) {
    throw new Error('NO_KEY');
  }

  // 1. If Custom Base URL (OpenRouter / OpenAI / Proxy endpoint) is provided
  if (baseUrl) {
    const endpoint = baseUrl.endsWith('/chat/completions')
      ? baseUrl
      : `${baseUrl.replace(/\/+$/, '')}/chat/completions`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    };

    // OpenRouter-specific telemetry headers
    if (baseUrl.includes('openrouter.ai')) {
      headers['HTTP-Referer'] = 'https://prepgenius.ai';
      headers['X-Title'] = 'PrepGenius AI Platform';
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: configuredModel || 'google/gemini-2.0-flash-exp:free',
        messages: [{ role: 'user', content: prompt }],
        temperature,
        ...(opts?.json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Proxy API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty response from Custom Proxy AI');
    return { text: content, model: data.model || configuredModel || 'custom-ai', source: 'LIVE_AI' };
  }

  // 2. Google Gemini Standard API with dynamic 2026 model fallback
  const candidateModels = Array.from(
    new Set([
      configuredModel,
      'gemini-3.6-flash',
      'gemini-3.5-flash',
      'gemini-3.7-flash',
      'gemini-3.1-flash-lite',
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-1.5-flash',
    ])
  ).filter(Boolean);

  let lastError: any = null;

  for (const model of candidateModels) {
    // Attempt v1beta endpoint first, then v1
    for (const apiVer of ['v1beta', 'v1']) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/${apiVer}/models/${model}:generateContent?key=${key}`;
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature,
              topK: 40,
              topP: 0.95,
              ...(opts?.json ? { responseMimeType: 'application/json' } : {}),
            },
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return { text, model, source: 'LIVE_AI' };
          }
        } else {
          const errData = await response.json().catch(() => ({}));
          const errMsg = errData.error?.message || `Gemini ${model} ${apiVer} HTTP ${response.status}`;
          lastError = new Error(errMsg);
          // Key problems and rate limits are not model specific: retrying every model only
          // burns quota and adds latency to the interview, so stop immediately.
          if (response.status === 401 || response.status === 403 || response.status === 429) {
            throw lastError;
          }
        }
      } catch (e: any) {
        lastError = e;
        if (/API key|quota|rate|permission|429|403|401/i.test(e?.message || '')) throw e;
      }
    }
  }

  throw lastError || new Error('All Gemini models failed to respond with this key.');
}

// NOTE: question generation, follow-ups, answer evaluation and the interview summary
// now live in interviewAI.ts (which only talks to this file through callAI()).
// This file stays the single place that knows about provider HTTP details.

// 3. ATS RESUME ANALYZER & OPTIMIZER
export async function analyzeResumeATS(
  resumeText: string,
  targetRole: string = 'Software Engineer',
  targetCompany: string = 'Tech Company',
  jobDescription?: string
): Promise<ATSReport> {
  const prompt = `
You are an Executive ATS (Applicant Tracking System) Algorithm Auditor and Principal Recruiter.
Analyze this resume for the role of "${targetRole}" at "${targetCompany}".

Resume Text:
${resumeText.slice(0, 3000)}

${jobDescription ? `Target Job Description:\n${jobDescription.slice(0, 1500)}` : ''}

Perform a rigorous ATS audit:
1. Parseability & formatting risks (tables, headers, contact info).
2. Action verb power & quantified business metrics (% latency, $ revenue, QPS scale).
3. Critical missing technical & domain keywords for ${targetRole}.
4. Provide 3 specific before-and-after bullet point rewrites transforming weak statements into top-tier Google/Amazon style XYZ bullets ("Accomplished [X] as measured by [Y], by doing [Z]").

Return ONLY a valid JSON object matching this schema:
{
  "overallAtsScore": 74,
  "parseabilityScore": 85,
  "impactQuantificationScore": 60,
  "formattingScore": 80,
  "keywordMatchScore": 70,
  "matchedKeywords": ["React", "TypeScript", "Node.js", "Docker", "SQL"],
  "missingKeywords": ["Redis", "Kubernetes", "CI/CD Pipeline", "Distributed Tracing", "gRPC"],
  "formattingIssues": [
    { "issue": "Missing clear quantitative metrics in experience bullets", "severity": "high", "fix": "Add concrete numbers (e.g. reduced load time from 2.4s to 800ms)." },
    { "issue": "Skill section format", "severity": "medium", "fix": "Group skills cleanly into Languages, Frameworks, Cloud/DevOps, Databases." }
  ],
  "bulletPointFixes": [
    {
      "original": "Worked on backend APIs and improved performance of the website.",
      "improved": "Architected high-throughput REST & GraphQL microservices in Go, reducing p99 API latency by 42% across 1.2M daily active requests.",
      "reason": "Replaced weak passive verb ('worked on') with authoritative technical impact ('Architected') and quantified latency reduction.",
      "metricAdded": "42% latency reduction & 1.2M daily requests"
    }
  ],
  "executiveSummary": "Brutal summary of why this resume gets filtered by ATS and how to push it to the top 5%.",
  "recommendedRoleTitles": ["Senior Backend Engineer", "Distributed Systems Engineer", "Full Stack Architect"]
}
`;

  try {
    const aiRes = await callAIWithFallback(prompt);
    const jsonMatch = aiRes.text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        id: 'ats_' + Date.now(),
        fileName: 'Resume_Analysis.pdf',
        timestamp: new Date().toLocaleDateString(),
        engineSource: 'LIVE_AI' as const,
        modelUsed: aiRes.model,
        ...parsed,
      };
    }
  } catch (err: any) {
    console.warn(`ATS engine note (${err?.message || 'fallback active'}), using intelligent ATS diagnostic`);
  }

  const fallbackAts = generateIntelligentFallbackATS(resumeText, targetRole, targetCompany);
  return {
    ...fallbackAts,
    engineSource: 'LOCAL_ADAPTIVE' as const,
    modelUsed: 'Adaptive Intelligent Matrix',
  };
}

function generateIntelligentFallbackATS(
  resumeText: string,
  targetRole: string,
  targetCompany: string
): ATSReport {
  const lower = resumeText.toLowerCase();
  const techKeywords = [
    'React', 'TypeScript', 'Node.js', 'Python', 'SQL', 'PostgreSQL', 'Docker',
    'AWS', 'Git', 'REST API', 'GraphQL', 'Redis', 'Kubernetes', 'CI/CD', 'System Design'
  ];

  const matched: string[] = [];
  const missing: string[] = [];

  techKeywords.forEach((kw) => {
    if (lower.includes(kw.toLowerCase())) matched.push(kw);
    else missing.push(kw);
  });

  const hasMetrics = /\d+([%kKmMbB]|\s*(ms|seconds|users|requests|qps|\$))/i.test(resumeText);
  const impactScore = hasMetrics ? 72 : 48;
  const keywordScore = Math.round((matched.length / techKeywords.length) * 100);
  const overall = Math.round((85 + impactScore + 80 + keywordScore) / 4);

  return {
    id: 'ats_' + Date.now(),
    fileName: 'Uploaded_Resume.pdf',
    timestamp: new Date().toLocaleDateString(),
    overallAtsScore: overall,
    parseabilityScore: 88,
    impactQuantificationScore: impactScore,
    formattingScore: 82,
    keywordMatchScore: keywordScore,
    matchedKeywords: matched.slice(0, 8),
    missingKeywords: missing.slice(0, 6),
    formattingIssues: [
      {
        issue: 'Weak Quantification of Impact',
        severity: 'high',
        fix: 'Every bullet point should follow the Google formula: Accomplished [X], as measured by [Y], by doing [Z].',
      },
      {
        issue: 'Keyword Density Discrepancy',
        severity: 'medium',
        fix: `Add high-demand terms for ${targetRole} such as ${missing.slice(0, 3).join(', ')} directly into your experience bullets.`,
      },
      {
        issue: 'Section Header Standardization',
        severity: 'low',
        fix: 'Use standard ATS headers: "Professional Experience", "Technical Skills", "Education", "Projects".',
      },
    ],
    bulletPointFixes: [
      {
        original: 'Responsible for building backend services and integrating database for web app.',
        improved: `Engineered scalable microservices in Node.js & PostgreSQL, handling 250,000+ monthly transactions with 99.98% uptime SLA.`,
        reason: 'Eliminates passive duty phrases ("Responsible for") and introduces specific throughput and uptime metrics.',
        metricAdded: '250k+ transactions & 99.98% SLA',
      },
      {
        original: 'Helped improve frontend page load speed and user experience.',
        improved: `Optimized client-side bundle size and asset loading via Webpack code splitting, slashing Largest Contentful Paint (LCP) from 3.8s to 1.1s.`,
        reason: 'Names the exact performance metric (LCP) and replaces generic "helped improve" with decisive technical execution.',
        metricAdded: 'LCP reduced from 3.8s to 1.1s',
      },
      {
        original: 'Wrote unit tests and fixed bugs reported by QA team.',
        improved: `Authored comprehensive Jest and Cypress test suites expanding test coverage from 44% to 89%, reducing post-release regression defects by 35%.`,
        reason: 'Demonstrates engineering maturity with test coverage and defect reduction data.',
        metricAdded: '89% coverage & 35% fewer bugs',
      },
    ],
    executiveSummary: `Your resume has solid foundational qualifications but suffers from passive phrasing and under-quantified achievements. Recruiters at ${targetCompany} spend an average of 6 seconds per resume; adding sharp metrics and filling keyword gaps will significantly boost your interview callback rate.`,
    recommendedRoleTitles: [
      `${targetRole}`,
      `Senior ${targetRole}`,
      'Full Stack Software Engineer',
      'Cloud & Backend Engineer',
    ],
  };
}
