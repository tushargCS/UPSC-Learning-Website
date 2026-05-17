import "server-only";
import type { CsvImportResult } from "@/lib/adminCsvImportTypes";
import type { PracticeBankAdminMode } from "@/lib/practiceBankAdminTypes";
import { isPracticeBankAdminMode } from "@/lib/practiceBankAdminTypes";
import { cell, headerIndexMap, parseCorrectIndex, parseOptionsFromRow } from "@/lib/csvRowMap";
import { parseCsv } from "@/lib/parseCsv";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import {
  createPracticeBankQuestion,
  type PracticeBankWriteInput,
} from "@/services/practiceBankAdminService";

const MAX_ROWS = 500;

export async function importPracticeBankFromCsv(
  csvText: string,
  defaults: {
    subject?: PracticeSubjectSlug;
    mode?: PracticeBankAdminMode;
  },
): Promise<CsvImportResult> {
  const table = parseCsv(csvText);
  if (table.length === 0) {
    return { created: 0, failed: 0, errors: [{ line: 1, message: "CSV is empty." }] };
  }

  const header = table[0];
  const map = headerIndexMap(header);
  const dataRows = table.slice(1);

  if (dataRows.length > MAX_ROWS) {
    return {
      created: 0,
      failed: dataRows.length,
      errors: [{ line: 2, message: `CSV exceeds maximum of ${MAX_ROWS} data rows.` }],
    };
  }

  const result: CsvImportResult = { created: 0, failed: 0, errors: [] };

  for (let i = 0; i < dataRows.length; i++) {
    const line = i + 2;
    const row = dataRows[i];

    const subjectRaw = cell(row, map, "subject") || defaults.subject || "";
    if (!isPracticeSubjectSlug(subjectRaw)) {
      result.failed++;
      result.errors.push({
        line,
        message: "Invalid or missing subject (use polity, history, or economy).",
      });
      continue;
    }

    const modeRaw = cell(row, map, "mode") || defaults.mode || "";
    if (!isPracticeBankAdminMode(modeRaw)) {
      result.failed++;
      result.errors.push({
        line,
        message: "Invalid or missing mode (use topic-wise or chapter-wise).",
      });
      continue;
    }

    const prompt = cell(row, map, "prompt", "question", "question_text", "questiontext");
    const optionsParsed = parseOptionsFromRow(row, map);
    if ("error" in optionsParsed) {
      result.failed++;
      result.errors.push({ line, message: optionsParsed.error });
      continue;
    }

    const correctParsed = parseCorrectIndex(row, map);
    if ("error" in correctParsed) {
      result.failed++;
      result.errors.push({ line, message: correctParsed.error });
      continue;
    }

    const topicId = cell(row, map, "topic_id", "topicid") || null;
    const chapterSlug =
      cell(row, map, "chapter_id", "chapterid", "chapter_slug", "chapterslug") || null;

    if (modeRaw === "topic-wise" && !topicId) {
      result.failed++;
      result.errors.push({ line, message: "topic_id is required for topic-wise rows." });
      continue;
    }
    if (modeRaw === "chapter-wise" && !chapterSlug) {
      result.failed++;
      result.errors.push({ line, message: "chapter_id is required for chapter-wise rows." });
      continue;
    }

    const write: PracticeBankWriteInput = {
      prompt,
      options: optionsParsed,
      correctIndex: correctParsed.index,
      explanation: cell(row, map, "explanation") || null,
      topicId: modeRaw === "topic-wise" ? topicId : null,
      chapterSlug: modeRaw === "chapter-wise" ? chapterSlug : null,
    };

    const created = await createPracticeBankQuestion(subjectRaw, modeRaw, write);
    if (!created.ok) {
      result.failed++;
      result.errors.push({ line, message: created.error });
      continue;
    }
    result.created++;
  }

  return result;
}
