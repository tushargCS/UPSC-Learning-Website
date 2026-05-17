import "server-only";
import type { CsvImportResult } from "@/lib/adminCsvImportTypes";
import { cell, headerIndexMap, parseBoolish, parseOptionsFromRow } from "@/lib/csvRowMap";
import { parseCsv } from "@/lib/parseCsv";
import { letterToOptionIndex } from "@/lib/pyqMcq";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import {
  createPyqQuestion,
  type PyqQuestionWriteInput,
} from "@/services/pyqQuestionAdminService";

const MAX_ROWS = 500;

export async function importPyqFromCsv(
  csvText: string,
  defaults: { subject?: PracticeSubjectSlug },
): Promise<CsvImportResult> {
  const table = parseCsv(csvText);
  if (table.length === 0) {
    return { created: 0, failed: 0, errors: [{ line: 1, message: "CSV is empty." }] };
  }

  const map = headerIndexMap(table[0]);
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

    const topic = cell(row, map, "topic");
    const yearRaw = cell(row, map, "year");
    const year = Number(yearRaw);
    const difficulty = cell(row, map, "difficulty").toLowerCase();
    const questionText = cell(
      row,
      map,
      "question_text",
      "questiontext",
      "question",
      "prompt",
    );

    const optionsParsed = parseOptionsFromRow(row, map);
    if ("error" in optionsParsed) {
      result.failed++;
      result.errors.push({ line, message: optionsParsed.error });
      continue;
    }

    const correctAnswer = cell(row, map, "correct_answer", "correctanswer", "correct").toUpperCase();
    if (letterToOptionIndex(correctAnswer) === null) {
      result.failed++;
      result.errors.push({ line, message: "correct_answer must be A, B, C, or D." });
      continue;
    }

    const explanation = cell(row, map, "explanation");
    if (!explanation) {
      result.failed++;
      result.errors.push({ line, message: "explanation is required." });
      continue;
    }

    const input: PyqQuestionWriteInput = {
      subject: subjectRaw,
      topic,
      year,
      difficulty,
      questionText,
      options: optionsParsed,
      correctAnswer,
      explanation,
      isActive: parseBoolish(cell(row, map, "is_active", "isactive", "active"), true),
    };

    const created = await createPyqQuestion(input);
    if (!created.ok) {
      result.failed++;
      result.errors.push({ line, message: created.error });
      continue;
    }
    result.created++;
  }

  return result;
}
