/** Practice bank CSV (subject/mode can come from the admin panel instead of each row). */
export const PRACTICE_BANK_CSV_TEMPLATE = `prompt,option_a,option_b,option_c,option_d,correct_index,explanation,topic_id,chapter_id
"With reference to the Indian polity, which body recommends constitutional amendments?","Parliament","President","Supreme Court","Election Commission",0,"Optional explanation text","1",
`;

/** PYQ CSV (subject can come from the admin panel instead of each row). */
export const PYQ_CSV_TEMPLATE = `topic,year,difficulty,question_text,option_a,option_b,option_c,option_d,correct_answer,explanation,is_active
"Constitutional bodies",2023,medium,"Sample PYQ stem text","Option A","Option B","Option C","Option D",A,"Explanation for the correct option",true
`;

export function downloadCsvFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
