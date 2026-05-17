import { prisma } from "@/db/prisma";
import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { ensureSubjectsSeeded, practiceSlugToSubjectId } from "@/services/subjectSeed";

export const dynamic = "force-dynamic";

function parseParagraphsJson(raw: string): string[] {
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return [];
    return v.map(String);
  } catch {
    return [];
  }
}

export const GET = withApiRoute(async (request) => {
  await ensureSubjectsSeeded();
  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject") ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid or missing subject");
  }

  const subjectId = practiceSlugToSubjectId(subject as PracticeSubjectSlug);
  if (!subjectId) {
    return jsonOk({ chapters: [] });
  }

  const rows = await prisma.learnChapter.findMany({
    where: { subjectId },
    orderBy: { sortOrder: "asc" },
    include: { lessons: { orderBy: { sortOrder: "asc" } } },
  });

  const chapters = rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    subjectId: c.subjectId,
    title: c.title,
    description: c.description,
    sortOrder: c.sortOrder,
    lessons: c.lessons.map((l) => ({
      id: l.id,
      slug: l.slug,
      chapterId: l.chapterId,
      title: l.title,
      headline: l.headline,
      durationMin: l.durationMin,
      videoUrl: l.videoUrl,
      paragraphs: parseParagraphsJson(l.paragraphs),
      sortOrder: l.sortOrder,
    })),
  }));

  return jsonOk({ chapters });
}, "[chapters GET]");
