export type CsvImportRowError = {
  line: number;
  message: string;
};

export type CsvImportResult = {
  created: number;
  failed: number;
  errors: CsvImportRowError[];
};
