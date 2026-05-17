---
name: EduPractice site IA
overview: "Information-architecture breakdown of [edupractice-website.vercel.app](https://edupractice-website.vercel.app/index.html) based on live page content: one main dashboard page with welcome/setup, three subject pillars, and many activity modules described as cards or tabbed flows."
todos:
  - id: confirm-ia
    content: User confirms page/section/component breakdown or requests adjustments
    status: pending
  - id: optional-repo-pass
    content: If local repo mirrors the site, map breakdown to actual files/routes (post-confirmation)
    status: pending
isProject: false
---

# EduPractice website — pages, sections, components

**Source:** Public content from [https://edupractice-website.vercel.app/index.html](https://edupractice-website.vercel.app/index.html) (same body as site root). The fetchable view reads as a single document titled **Learning Dashboard** with no evidence of separate top-level URLs in that snapshot; interactive flows (tests, tabs, reports) are almost certainly **in-page views** or client-side panels rather than additional HTML files.

---

## 1. Page structure

| Layer | Description |
|--------|-------------|
| **App shell** | Document title / brand: “Learning Dashboard”. |
| **Primary route** | **Dashboard (home)** — single page hosting onboarding, subject choice, and the full catalog of practice modules. |
| **Logical sub-views** (not confirmed as separate URLs) | Timed test runner, paginated question sets, tabbed grammar/word problems, flashcard/learn modes, weekly test flows, progress charts/tables. Treat these as **states or nested routes** if you rebuild in a framework. |

**Suggested route map (if splitting later):**

- `/` — Dashboard (default)
- Optional future splits: `/math/...`, `/english/...`, `/hindi/...` for deep links to each activity; not required by the current static snapshot.

```mermaid
flowchart TB
  subgraph shell [AppShell]
    Dashboard[LearningDashboard]
  end
  Dashboard --> Welcome[WelcomeAndSetup]
  Dashboard --> Subjects[SubjectAreas]
  Subjects --> Math[MathModules]
  Subjects --> English[EnglishModules]
  Subjects --> Hindi[HindiModules]
```

---

## 2. Section breakdown

Sections follow the on-page hierarchy: global welcome → **Math** → **English** → **Hindi**. Each `##` block below is a **distinct content section** (likely a card or panel in the UI).

### Global (pre-subject)

- **Welcome, Student** — Headline and short instruction (“Tell us your name and choose a subject to begin.”).
- **Identity & entry** — Name field, **Save** action, and **subject selection** (Math · English · Hindi).

### Math

- **Test (40)** — 40-minute mixed drill (add/sub/mul/div), typed answers, whiteboard, random order, 5 questions per screen, Previous/Next, timer (last 10 minutes highlighted), progress for 10-day graph.
- **Test (40) — MCQ** — Same 40 problems as multiple choice (A–D), same pagination/timer/graph behavior.
- **Math word tabs** — Two tabs: **Price** (unitary method, 30 MCQ) and **Grouping** (equal groups, 30 MCQ), instant checking.
- **Progress Report — Math** — Last 10 tests (40 questions each).

### English

- **Parts of speech** — 25 questions (5 per POS type), word-in-sentence identification, 5 per page, Previous/Next, reattempt wrong after test.
- **Antonyms** — Weekday: 5 pairs/day; weekend: weekly test on 25 pairs; results on dashboard progress.
- **Synonyms** — Same weekday/weekend pattern as antonyms.
- **Weekly vocabulary** — Weekday: 5 words/day; weekend: test on 25 words; dashboard progress.
- **Weekly revision** — Hub: all 25 vocab words (meanings/examples), all antonym pairs, all synonym pairs; links into weekly tests.
- **Grammar tabs** — Four tabbed tracks (30 questions each, 2 options each): Simple Present, S/ES, Verb, Fill in the blanks.
- **Progress Report — English** — Weekly vocabulary test; antonyms weekly; synonyms weekly.

### Hindi

- **संज्ञा** — 30 MCQ, noun in sentence, 5 per page.
- **सर्वनाम** — 30 MCQ, pronoun, 5 per page.
- **विशेषण** — 30 MCQ, adjective, 5 per page.
- **क्रिया** — 30 MCQ, verb, 5 per page.
- **लिंग** — 30 MCQ, gender, 5 per page.
- **वचन** — 30 MCQ, singular/plural, 5 per page.
- **विलोम (सीखें)** — Card-based learning; separate **विलोम टेस्ट** (30 questions, four options, re-test new order).
- **पर्यायवाची (सीखें)** — Card-based learning; separate **पर्यायवाची टेस्ट** (30 questions, four options, re-test new order).

---

## 3. Component list

Grouped by **reuse** across the product (names are implementation-agnostic).

### Shell and navigation

- **AppHeader** — “Learning Dashboard” / global title.
- **WelcomeHero** — Welcome headline + supporting line.
- **StudentNameForm** — Label “What is your name?”, text input, **Save** button (implies local persistence).
- **SubjectSelector** — Three-way control (Math | English | Hindi): tabs, segmented control, or radio group.

### Content presentation

- **SubjectColumn** or **SubjectAccordion** — Wrapper for all modules under one subject.
- **PracticeModuleCard** — Reusable card: title, one-line spec (e.g. “40 minutes · 10 Addition · …”), bullet list of rules/UX.
- **BulletFeatureList** — Styled list for rules (timer, pagination, graph, etc.).

### Practice / assessment patterns

- **TimedTestRunner** — 40-minute timer, “last 10 minutes” warning state, session rules (shared by Math Test 40 and MCQ variant).
- **PaginatedQuestionFlow** — Random order option, **N per page** (often 5), **Previous** / **Next** controls.
- **TypedAnswerQuestion** — Numeric/text input (Math Test 40).
- **MCQQuestion** — Four options A–D (Math MCQ; Hindi vilom/paryayavachi tests).
- **BinaryMCQQuestion** — Exactly two options (grammar tabs).
- **InstantFeedbackMCQ** — Submit/check per question (math word tabs).
- **WhiteboardPanel** — Rough work area (Math Test 40).
- **WordInSentenceHighlighter** — “Which word is X?” (English parts of speech; Hindi grammar modules).
- **TabbedPracticeContainer** — Math word tabs; English grammar tabs (tab list + panel).
- **WeekdayLearnWeekendTestModule** — Calendar-aware copy + weekday content vs weekend CTA (antonyms, synonyms, weekly vocabulary).
- **RevisionHubPanel** — Aggregated lists (vocab + antonyms + synonyms) with links to tests.
- **FlashcardDeck** — Memorization UI (Hindi विलोम/पर्यायवाची learn).
- **RetestWithShuffle** — “Re-test for new order” (Hindi tests).

### Progress and reporting

- **MathProgressReport** — “Last 10 tests”, implied chart/table for 40-Q tests.
- **EnglishProgressReport** — Sections for weekly vocab, antonyms, synonyms results.
- **ProgressChart** — Referenced for 10-day graph (Math); may be shared widget with different series.

### Cross-cutting (implied by copy, not always visible in static text)

- **SessionPersistence** / **localStorage bridge** — Name save, progress for graphs, “progress saved”.
- **ErrorRetryFlow** — “Reattempt wrong questions” (English parts of speech).

---

## Notes and limitations

- Analysis is from **rendered text structure** only; exact DOM, styling, and client-side routing were not inspected in DevTools. If your local [Learning_website](file:///Users/tushargupta/Learning_website) repo is meant to mirror this product, a follow-up pass on source files would refine **route-level** vs **component-level** boundaries.
- **No code** will be generated per your request; this document is ready for your confirmation before any implementation work.
