import { hash } from "bcryptjs";
import type { PracticeModeSlug, PracticeSubjectSlug } from "../lib/practiceTypes";
import {
  PRACTICE_MODES,
  PRACTICE_SUBJECTS,
  modeTitle,
  subjectTitle,
} from "../lib/practiceTypes";
import { shuffleOptions } from "../lib/shuffleMcq";
import { BANK_CONTEXT_TEST, bankContextForPractice } from "../lib/questionContext";
import { PrismaClient } from "@prisma/client";
import { resolveDatabaseUrlFromEnv } from "../lib/resolveDatabaseUrl";

const datasourceUrl = resolveDatabaseUrlFromEnv();
if (!datasourceUrl) {
  throw new Error(
    "DATABASE_URL is not set. Configure Supabase URLs in .env, then run: npm run db:seed",
  );
}

const prisma = new PrismaClient({
  datasources: { db: { url: datasourceUrl } },
});

const DEFAULT_LEARN_VIDEO = "https://www.youtube.com/embed/M7lc1UVf-VE";

const SUBJECT_ID: Record<PracticeSubjectSlug, number> = {
  polity: 1,
  history: 2,
  economy: 3,
};

const PRACTICE_COUNT = 10;
const TEST_COUNT = 50;

type SeedMode = "bootstrap" | "reset";

function seedMode(): SeedMode {
  const raw = process.env.SEED_MODE?.trim().toLowerCase();
  if (raw === "reset") return "reset";
  return "bootstrap";
}

async function seedSubjects() {
  for (const row of [
    { id: 1, name: "Polity" },
    { id: 2, name: "History" },
    { id: 3, name: "Economy" },
  ] as const) {
    await prisma.subject.upsert({
      where: { id: row.id },
      create: { id: row.id, name: row.name },
      update: { name: row.name },
    });
  }
}

async function seedAdminUser() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!email || !password) {
    return;
  }
  if (password.length < 8) {
    console.warn("[seed] ADMIN_PASSWORD must be at least 8 characters — skipping admin user.");
    return;
  }

  const passwordHash = await hash(password, 12);
  const name = process.env.ADMIN_NAME?.trim() || "Administrator";

  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name,
      password: passwordHash,
      role: "admin",
      emailVerified: new Date(),
    },
    update: {
      name,
      password: passwordHash,
      role: "admin",
      emailVerified: new Date(),
    },
  });
  console.log(`[seed] Admin user ensured: ${email}`);
}

async function clearPracticeData() {
  await prisma.userAnswer.deleteMany();
  await prisma.userPerformance.deleteMany();
  await prisma.test.deleteMany();
  await prisma.userAttempt.deleteMany();
  await prisma.question.deleteMany();
  await prisma.bankQuestion.deleteMany();
  await prisma.learnLesson.deleteMany();
  await prisma.learnChapter.deleteMany();
}

async function seedLearnPlaceholders() {
  for (const subject of PRACTICE_SUBJECTS) {
    const subjectId = SUBJECT_ID[subject];
    const label = subjectTitle(subject);
    const chapterSlug = `seed-intro-${subject}`;
    const lessonSlug = `seed-welcome-${subject}`;

    const chapter = await prisma.learnChapter.upsert({
      where: { subjectId_slug: { subjectId, slug: chapterSlug } },
      create: {
        subjectId,
        slug: chapterSlug,
        title: `${label} — Introduction`,
        description:
          "Placeholder from db:seed. Replace or extend this curriculum from the admin panel.",
        sortOrder: 0,
      },
      update: {},
    });

    await prisma.learnLesson.upsert({
      where: { chapterId_slug: { chapterId: chapter.id, slug: lessonSlug } },
      create: {
        chapterId: chapter.id,
        slug: lessonSlug,
        title: "Welcome",
        headline: "Use Admin → Learn to manage chapters and lessons.",
        durationMin: 5,
        paragraphs: JSON.stringify([
          "This is optional seed content so Learn mode has at least one topic.",
          "Add real lessons from /admin (administrator account required).",
        ]),
        videoUrl: DEFAULT_LEARN_VIDEO,
        callouts: null,
        sortOrder: 0,
      },
      update: {},
    });
  }
}

function buildBankRows() {
  const rows: {
    subjectId: number;
    context: string;
    prompt: string;
    options: string;
    correctAnswer: number;
    explanation: string | null;
    sortOrder: number;
    topicId: string | null;
    chapterSlug: string | null;
  }[] = [];

  for (const subject of PRACTICE_SUBJECTS) {
    const subjectId = SUBJECT_ID[subject];
    const subj = subjectTitle(subject);

    for (const mode of PRACTICE_MODES) {
      if (mode === "topic-wise" || mode === "chapter-wise") {
        continue;
      }
      const mod = modeTitle(mode);
      const context = bankContextForPractice(mode as PracticeModeSlug);
      for (let i = 0; i < PRACTICE_COUNT; i++) {
        const n = i + 1;
        const seed = subject.length * 100 + mode.length * 10 + n;
        const correct = `Accurate statement for ${subj} (${mod}) — item ${n}.`;
        const wrong: [string, string, string] = [
          `Common misconception A regarding ${subj} item ${n}.`,
          `Partially true but not the best fit (item ${n}).`,
          `Outdated or incorrect framing for item ${n}.`,
        ];
        const { options, correctIndex } = shuffleOptions(correct, wrong, seed);
        rows.push({
          subjectId,
          context,
          prompt: `${subj} · ${mod} — Q${n}: Select the most accurate option among the following.`,
          options: JSON.stringify(options),
          correctAnswer: correctIndex,
          explanation: null,
          sortOrder: i,
          topicId: null,
          chapterSlug: null,
        });
      }
    }

    for (let i = 0; i < TEST_COUNT; i++) {
      const n = i + 1;
      const seed = subject.length * 1000 + n * 13;
      const correct = `Most accurate statement for ${subj} — full test item ${n}.`;
      const wrong: [string, string, string] = [
        `Plausible but weaker option for ${subj} (Q${n}).`,
        `Common trap or partially true framing (Q${n}).`,
        `Incorrect or outdated claim for ${subj} (Q${n}).`,
      ];
      const { options, correctIndex } = shuffleOptions(correct, wrong, seed);
      rows.push({
        subjectId,
        context: BANK_CONTEXT_TEST,
        prompt: `${subj} · Full test — Q${n}: Select the single best answer.`,
        options: JSON.stringify(options),
        correctAnswer: correctIndex,
        explanation: null,
        sortOrder: i,
        topicId: null,
        chapterSlug: null,
      });
    }
  }

  return rows;
}

async function seedBankQuestions() {
  const existing = await prisma.bankQuestion.count();
  if (existing > 0) {
    console.log(`[seed] Skipping bank questions (${existing} already present).`);
    return;
  }

  const rows = buildBankRows();
  await prisma.bankQuestion.createMany({ data: rows, skipDuplicates: true });
}

function buildPyqRows() {
  const pyqRows: {
    subject: string;
    topic: string;
    year: number;
    difficulty: string;
    questionText: string;
    options: string;
    correctAnswer: string;
    explanation: string;
    isActive: boolean;
  }[] = [];

  const mkPyq = (
    subject: "Polity" | "History" | "Economy",
    topic: string,
    year: number,
    difficulty: "easy" | "medium" | "hard",
    q: string,
    opts: [string, string, string, string],
    correct: "A" | "B" | "C" | "D",
    expl: string,
  ) => {
    pyqRows.push({
      subject,
      topic,
      year,
      difficulty,
      questionText: q,
      options: JSON.stringify(opts),
      correctAnswer: correct,
      explanation: expl,
      isActive: true,
    });
  };

  mkPyq(
    "Polity",
    "Constitutional framework",
    2022,
    "medium",
    "Which schedule of the Indian Constitution deals with allocation of seats in the Rajya Sabha?",
    ["Fourth Schedule", "Fifth Schedule", "Sixth Schedule", "Seventh Schedule"],
    "A",
    "The Fourth Schedule contains provisions relating to allocation of seats to states/UTs in the Rajya Sabha.",
  );
  mkPyq(
    "Polity",
    "Governance",
    2021,
    "easy",
    "Fundamental Duties were added to the Constitution by which amendment?",
    ["40th Amendment", "42nd Amendment", "44th Amendment", "52nd Amendment"],
    "B",
    "Part IVA and Article 51A were inserted by the 42nd Amendment Act, 1976.",
  );
  mkPyq(
    "History",
    "Ancient India",
    2020,
    "hard",
    "The term 'Dharma Mahamatya' is most closely associated with the administration of which ruler?",
    ["Ashoka", "Chandragupta Maurya", "Samudragupta", "Harsha"],
    "A",
    "Ashoka's rock edicts refer to Dharma Mahamatyas as officers propagating dharma.",
  );
  mkPyq(
    "History",
    "Modern India",
    2019,
    "medium",
    "The Government of India Act 1935 primarily derived its federal structure from:",
    [
      "The US Constitution",
      "The Canadian Federation",
      "The Irish Constitution",
      "The Soviet model",
    ],
    "B",
    "Federal ideas in the 1935 Act drew significantly on the Canadian model of division of powers.",
  );
  mkPyq(
    "Economy",
    "Macroeconomics",
    2023,
    "medium",
    "In national income accounting, which item is typically excluded from GDP?",
    [
      "Government consumption",
      "Intermediate goods",
      "Exports",
      "Private investment",
    ],
    "B",
    "Intermediate goods are excluded to avoid double counting; only value added is counted.",
  );
  mkPyq(
    "Economy",
    "Banking",
    2022,
    "easy",
    "The policy interest rate corridor in India is anchored around which rate?",
    ["Bank rate", "Repo rate", "MSF rate", "Reverse repo only"],
    "B",
    "The LAF corridor is anchored on the repo rate with reverse repo and MSF as bounds.",
  );

  for (const subject of ["Polity", "History", "Economy"] as const) {
    for (let i = 0; i < 4; i++) {
      const year = 2018 - i;
      const topic =
        subject === "Polity"
          ? "Constitutional bodies"
          : subject === "History"
            ? "Post-independence consolidation"
            : "Public finance";
      mkPyq(
        subject,
        topic,
        year,
        i % 3 === 0 ? "easy" : i % 3 === 1 ? "medium" : "hard",
        `${subject} PYQ seed Q${i + 1} (${year}): choose the statement that best matches standard textbook framing.`,
        [
          `Best-fit statement for ${subject} item ${i + 1}.`,
          `Plausible distractor A for ${subject} item ${i + 1}.`,
          `Plausible distractor B for ${subject} item ${i + 1}.`,
          `Plausible distractor C for ${subject} item ${i + 1}.`,
        ],
        "A",
        "Seeded for development; replace with real PYQs via Admin → PYQ bank.",
      );
    }
  }

  return pyqRows;
}

async function seedPyqQuestions() {
  const existing = await prisma.question.count();
  if (existing > 0) {
    console.log(`[seed] Skipping PYQ questions (${existing} already present).`);
    return;
  }

  await prisma.question.createMany({
    data: buildPyqRows(),
    skipDuplicates: true,
  });
}

async function main() {
  const mode = seedMode();
  console.log(`[seed] Running in "${mode}" mode.`);

  await seedSubjects();
  await seedAdminUser();

  if (mode === "reset") {
    console.log("[seed] Resetting practice/learn seed tables…");
    await clearPracticeData();
  }

  await seedLearnPlaceholders();
  await seedBankQuestions();
  await seedPyqQuestions();

  const totalBank = await prisma.bankQuestion.count();
  const pyqTotal = await prisma.question.count();
  const learnChapters = await prisma.learnChapter.count();
  const learnLessons = await prisma.learnLesson.count();
  console.log(
    `[seed] Done — ${totalBank} bank questions, ${pyqTotal} PYQ questions, ${learnChapters} learn chapters, ${learnLessons} learn lessons.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
