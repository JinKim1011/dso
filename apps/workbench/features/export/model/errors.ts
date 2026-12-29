export class ExportGenerationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ExportGenerationError";
    this.code = code;
  }
}
