export type DocumentValidationErrorCode =
  | "duplicate-token-type"
  | "duplicate-token"
  | "duplicate-reference-slot"
  | "missing-token-type"
  | "missing-token"
  | "missing-parent-token-type"
  | "self-parent-token-type"
  | "cross-category-token-type-parent"
  | "token-type-cycle"
  | "token-type-depth-limit"
  | "unsupported-token-category"
  | "unsupported-token-kind"
  | "unsupported-reference-slot"
  | "primitive-reference-source"
  | "incompatible-reference-target"
  | "invalid-primitive-value"
  | "invalid-token-name"
  | "invalid-css-var"
  | "duplicate-css-var";

export class DocumentValidationError extends Error {
  readonly code: DocumentValidationErrorCode;
  readonly details: Readonly<Record<string, string | undefined>>;

  constructor(
    code: DocumentValidationErrorCode,
    message: string,
    details: Readonly<Record<string, string | undefined>> = {},
  ) {
    super(message);
    this.name = "DocumentValidationError";
    this.code = code;
    this.details = details;
  }
}
