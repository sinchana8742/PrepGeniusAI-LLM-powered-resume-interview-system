# 🚀 PrepGenius AI // Next-Gen Technical Mock Interviewer & ATS Diagnostic Platform

<div align="center">

![PrepGenius Banner](https://img.shields.io/badge/PrepGenius-v2.6-CCFF00?style=for-the-badge&logo=codeforces&logoColor=black)
![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Gemini AI](https://img.shields.io/badge/Google_Gemini-3.6_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)
![OpenRouter](https://img.shields.io/badge/OpenRouter-Multi--Model-8A2BE2?style=for-the-badge&logo=openai&logoColor=white)

<p align="center">
  <strong>Stop getting cooked in tech interviews.</strong><br>
  A high-fidelity, unscripted AI voice interview chamber and applicant tracking system (ATS) optimizer with real-time proctoring, brutal hiring committee feedback, and Google XYZ resume rewrites.
</p>

[Quick Start](#-quick-start) • [Features](#-core-features) • [AI Configuration](#-ai-engine-setup) • [Architecture](#-architecture) • [Privacy](#-privacy--security)

</div>

---

## ⚡ Core Features

### 1. 🎙️ Spoken AI Interview Chamber
- **Dynamic Project Probing**: Automatically extracts your actual resume projects, frameworks, and architecture decisions and challenges your trade-offs out loud.
- **Voice-to-Voice Real-Time Speech**: Web Speech API Speech-to-Text with auto-silence detection and browser SpeechSynthesis with customizable interviewer tone and pace.
- **Adaptive Questioning**: Calibrated across seniority levels (Junior, Mid, Senior, Staff L6, Lead) and hiring committee standards (Google, Meta, Amazon, Stripe, Startups, or **any custom company/role**).

### 2. 🛡️ Anti-Cheat Proctoring Sandbox
- **Fullscreen Lockdown**: Enforces focus and tracks exit attempts.
- **Tripwire Interceptors**: Detects tab switches (`window blur`), developer shortcut keys (`F12`, `Cmd+Opt+I`), and screenshot keystrokes (`Cmd+Shift+4`, `PrintScreen`).
- **Webcam Single-Face Verification**: Client-side face monitor that verifies single-candidate presence without storing or sending biometric data to any external server.

### 3. 🔥 Brutal Staff-Level Hiring Scorecard
- **Zero Sugarcoating**: Comprehensive scorecard evaluating STAR structure, technical depth, hand-waving, communication clarity, and filler words.
- **Seniority Calibrated**: Compares answers against Staff L6 hiring committee benchmarks with actionable model answers.

### 4. 📄 ATS Resume Scanner & Google XYZ Rewriter
- **Universal Multi-Stage PDF Parser**: Robust in-browser PDF text extraction supporting complex multi-column and tagged PDF resumes.
- **ATS Parseability & Keyword Heatmap**: Identifies missing hard skills and calculates ATS match percentages.
- **Quantified Bullet Point Transformation**: Rewrites weak bullet points into Google-standard `[Accomplished X, as measured by Y, by doing Z]` formulations with 1-click clipboard copying.

---

## 🛠️ Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18.0 or higher recommended)
- `npm`, `pnpm`, or `yarn`

### 1. Clone & Install
```bash
git clone https://github.com/your-username/prepgenius-ai.git
cd prepgenius-ai
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

Open your browser and navigate to:
```
http://localhost:5173
```

> **Note:** The application works **100% out of the box** even without an API key by seamlessly utilizing our built-in intelligent **Local Adaptive Matrix**.

---

## 🔑 AI Engine Setup

PrepGenius AI supports **Google Gemini**, **OpenRouter**, **OpenAI**, and custom proxy gateways. You can configure keys either directly in the web UI (via the **API Config** modal in the navigation bar) or through a `.env` file.

### Option A: Web UI Configuration (Recommended)
1. Click **API Config** in the top navigation bar.
2. Choose your preferred engine preset:
   - **Google Gemini Direct**: Paste your API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
   - **OpenRouter.ai**: Paste your OpenRouter key (`sk-or-v1-...`) to access models like Claude 3.5 Sonnet, Llama 3.3 70B, or DeepSeek.
   - **OpenAI / Custom Gateway**: Enter your custom base URL and API key.
3. Click **TEST AI CONNECTION** to verify connectivity with real-time millisecond latency feedback.

### Option B: Environment Variables (`.env`)
Create a `.env` file in the root directory:
```env
# Google Gemini API Key
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# (Optional) Custom Gateway / OpenRouter URL
VITE_API_BASE_URL=https://openrouter.ai/api/v1

# (Optional) Model ID
VITE_AI_MODEL=gemini-3.6-flash
```

---

## 🧠 Supported Models

| Provider | Model Identifier | Description |
|---|---|---|
| **Google AI Studio** | `gemini-3.6-flash` *(Default)* | High-speed, high-reasoning Gemini 3.6 generation |
| **Google AI Studio** | `gemini-3.5-flash` | Ultra-fast multimodal model |
| **Google AI Studio** | `gemini-3.1-flash-lite` | Lightweight, low-latency execution |
| **OpenRouter** | `anthropic/claude-3.5-sonnet` | Deep technical reasoning and code evaluation |
| **OpenRouter** | `meta-llama/llama-3.3-70b-instruct` | Open-source SOTA reasoning |
| **OpenRouter** | `deepseek/deepseek-chat` | Competitive coding & architecture analysis |
| **OpenRouter** | `google/gemini-2.0-flash-exp:free` | Free OpenRouter tier |
| **Custom** | *Any Valid Model ID* | Paste any model identifier directly |

---

## 🏗️ Project Architecture

```
prepgenius-ai/
├── src/
│   ├── components/
│   │   ├── Navbar.tsx             # Top navigation with live verified AI engine pill
│   │   ├── Hero.tsx               # Minimalist 3-pillar landing page
│   │   ├── SetupWizard.tsx        # Company & role configuration with resume upload
│   │   ├── HardwareLobby.tsx      # Mic level, webcam preview & anti-cheat check
│   │   ├── InterviewChamber.tsx   # Spoken interview stage with live voice & proctoring
│   │   ├── EvaluationReportView.tsx # Staff-level scorecards & feedback
│   │   ├── ATSScannerView.tsx     # Resume diagnostic & Google XYZ rewriter
│   │   ├── ProctorSandboxView.tsx # Anti-cheat simulator test lab
│   │   └── SettingsModal.tsx      # Telemetry, API keys & voice synthesizers
│   ├── services/
│   │   ├── geminiService.ts       # Multi-model AI gateway with auto-fallback
│   │   ├── speechService.ts       # Web Speech API (STT & TTS) with pace control
│   │   ├── proctorService.ts      # Tripwires, fullscreen & face verify
│   │   └── pdfParser.ts           # Client-side PDF text & metadata extractor
│   ├── types.ts                   # Unified TypeScript definitions
│   ├── App.tsx                    # Root routing & state orchestrator
│   └── index.css                  # Modern dark obsidian design system
├── public/                        # Static assets
├── .env.example                   # Environment configuration template
├── package.json                   # Dependencies & build scripts
└── vite.config.ts                 # Vite bundler configuration
```

---

## 🔒 Privacy & Security

- **100% Client-Side Video & Audio**: Camera feeds and microphone audio are processed locally in your browser. Video frames are never sent to external servers.
- **Immediate Device Release**: Camera and microphone hardware tracks are strictly terminated the moment you exit an interview chamber or navigate tabs.
- **Zero Data Harvesting**: Resume uploads and interview transcripts remain in local browser memory and are never persisted to any remote database.

---

## 📜 Build & Production

To compile a production bundle:
```bash
npm run build
```

To preview the production build locally:
```bash
npm run preview
```

---

## 🤝 Contributing

Contributions are welcome! If you'd like to add new anti-cheat tripwires, additional AI providers, or ATS evaluation algorithms:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

## Adaptive interview engine (v2.7)

The interview is **structured but adaptive**: the question tree decides *what* to cover, the AI decides *how* to ask it.

| Piece | File |
| --- | --- |
| Question tree + 11-question plan (3 HR + 8 technical) | `src/data/questionTree.ts` |
| Generic question bank (75 questions, metadata, randomized/experience-aware selection) | `src/data/generalQuestionsDb.ts` |
| Resume parsing + experience level (fresher, 1, 2, 3, 4+ years) | `src/services/resumeContext.ts` |
| Conversation memory + instant local answer analysis | `src/services/interviewContext.ts` |
| AI service layer: `generateQuestion`, `generateFollowUp`, `analyzeAnswer`, `evaluateAnswer`, `generateInterviewSummary` | `src/services/interviewAI.ts` |
| Provider transport (Gemini / OpenAI-compatible), the only file that knows HTTP details | `src/services/geminiService.ts` |
| Scoring (0-10, weights per question type, caps by answer class, overall score) | `src/services/scoringEngine.ts` |
| Integrity monitor, central 3-flag system with cooldowns and termination | `src/services/proctorService.ts`, `src/services/screenshotDetector.ts` |
| Final report assembly | `src/services/reportBuilder.ts` |
| Interview history + dashboard statistics | `src/services/historyStore.ts`, `src/components/DashboardView.tsx` |

**Scoring.** The LLM only classifies each answer and rates the dimensions relevant to the question type. The application validates and caps those numbers, computes each question score with fixed weights (`QUESTION_WEIGHTS`), averages them per category and combines the categories (30 % HR/behavioral, 70 % technical/project) into the overall 0-10 score. Skipped questions score 0.

**Integrity flags.** Only people-count, tab switch, sustained rapid typing and screenshot shortcuts consume a flag (max 3, each with a cooldown). Blocked clipboard shortcuts, right-click and leaving full screen are warnings only. At 3 flags the interview stops and the report is generated. Thresholds live in `INTEGRITY_CONFIG`.

**Known limits.** Browsers cannot detect screenshots reliably (only the keyboard shortcuts are detected) and counting people needs the browser `FaceDetector` API; without it only "no person" can be detected. See comments in `screenshotDetector.ts` and `proctorService.ts`.

**API key.** Never commit a key. Copy `.env.example` to `.env.local`. Anything prefixed `VITE_` is bundled into the browser, so use a backend proxy (`VITE_API_BASE_URL`) for public deployments.

**Supabase (optional).** `supabase/schema.sql` and `supabase/seed_general_questions.sql` contain a ready schema/seed. History currently uses `localStorage` behind the `InterviewStorage` interface.

### Conversation behaviour (v2.8)

- **Greeting first.** The interview opens with a short spoken welcome (not counted as a question), then Question 1.
- **Question 1 is always an introduction** ("tell me about yourself"), drawn from the `self_introduction` topic of the bank. The 3 HR questions sit at positions 1, 6 and 11 (introduction, behavioural, closing); the 8 technical questions fill the rest, so the talk flows from the introduction into projects.
- **No duplicates, enforced in code.** `src/services/questionHistory.ts` keeps `asked_question_ids`, `asked_questions` and `asked_topics`. Every question (database, AI-generated or local template) must pass four checks BEFORE it is shown: same id, same text, semantically too similar (content-word overlap), topic already covered. A rejected AI question is regenerated once with the rejected text listed, then the app falls back to other wordings of the same tree node, generic reserve questions, and finally an unused database question.
- **Follow-ups are part of the 11.** A contextual follow-up fulfils a tree slot, it never adds one. For each technical slot the AI decides: build on something the candidate really said (technology + reason, unfinished feature, stated interest) or acknowledge briefly and open the slot's topic. A follow-up is never forced, and the hard cap of 11 is checked in `InterviewChamber`.
- **Skip is not an answer.** A skip is stored only as `{status:'skipped', question, score:0}`. It adds nothing to claims, technologies, topics, strengths, weaknesses or follow-up candidates, triggers no evaluation call, and the next question is produced locally (instant) with a neutral line such as "Alright, let's move on." Praise after a skip is impossible: the app replaces whatever the AI wrote.
- **No praise without evidence.** `src/services/conversation.ts` rejects praise ("great", "excellent", "good answer"...) unless the answer was substantive, strips questions hidden inside acknowledgements, and avoids repeating the previous line. Spoken replies stay short; detailed feedback is in the report.
- **Context memory** (`interviewContext.ts`) now also tracks `interestingPoints`, `followUpsUsed`, `currentTopic`, `currentStage` and the skipped list.

## Accounts, profile, history, calendar and aptitude (v2.9)

### 1. Set up Supabase (real accounts)
1. Create a Supabase project. In **SQL Editor** run `supabase/migrations/20261003_auth_profiles_history_aptitude.sql`
   (tables `profiles`, `interview_records`, `interview_question_results`, `practice_activity`, `aptitude_results`,
   Row Level Security and the trigger that creates a profile on sign-up). If you ran the old `supabase/schema.sql`
   that created `public.interviews`, drop it: it was never used.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the **anon** key only, never `service_role`).
3. Authentication > Providers > Email: turn "Confirm email" on or off as you prefer. Both flows are handled.
4. `npm install && npm run dev`.

Without those two variables the app runs in **local demo mode**: accounts and history are kept in the browser only (clearly
labelled on the login screen). It exists so the app works out of the box; use Supabase for anything real.

### 2. What was added
| Area | Files |
| --- | --- |
| Sign up / login / logout | `components/AuthView.tsx`, `services/authValidation.ts`, `context/AppDataContext.tsx` |
| Supabase over REST (no new dependency), RLS-protected | `services/supabaseClient.ts`, `services/supabaseStore.ts` |
| Local demo mode (same interface) | `services/localStore.ts`, picked in `services/dataStore.ts` |
| Profile + Interview History | `components/ProfileView.tsx`, `components/InterviewHistory.tsx` |
| Practice calendar (from stored practice records) | `components/PracticeCalendar.tsx`, `services/historyStore.ts` |
| Dashboard on real data | `components/DashboardView.tsx` |
| Aptitude (30 fixed questions, 15 topics) | `data/aptitudeQuestions.ts`, `components/AptitudeView.tsx` |

* Every completed **and** terminated interview is saved with its full report, per-question rows and a practice-activity row. Saving is
  idempotent; if it fails the interview is kept on the device and retried on the next login.
* Dashboard "Average Score" is the average of **completed** interviews; "Practice Interviews" counts completed + terminated.
* Scores stay on the 0-10 scale (shown as `8.2/10 (82%)`).
* The calendar marks days from `practice_activity`; several interviews on one day show a count. An interview is recorded when it
  finishes (completed or terminated); an interview you EXIT without finishing is not recorded.

### 3. Voice: pauses no longer lose speech
The interview uses the browser's live `SpeechRecognition`, not `MediaRecorder`, so there are no audio chunks to merge. The bug was in
how results were reported: only the newest phrase was returned and the answer box was overwritten with it, so the phrase finalised
before a pause disappeared. `services/speechService.ts` now accumulates every finalised phrase, keeps it across automatic
recognition restarts, keeps interim words when a session ends, and `stopAndCollect()` returns the complete answer when the candidate
presses Submit. A pause is never the end of an answer.
