import type {
  TokenValueViewModel,
} from "@/features/tokens/model/token/token-graph";
import type { DocumentIndex } from "@/domain/document/index";
import {
  validateTokenNameChange as validateDomainTokenNameChange,
} from "@/domain/document/validation/token-name";
import type { DocumentValidationErrorCode } from "@/domain/document/validation/errors";

type ValidateTokenNameChangeInput = {
  index: DocumentIndex;
  row: TokenValueViewModel;
  nextName: string;
};

export function validateTokenNameChange({
  index,
  row,
  nextName,
}: ValidateTokenNameChangeInput): string | null {
  try {
    validateDomainTokenNameChange(index, row.id, nextName);
    return null;
  } catch (error) {
    if (
      typeof error !== "object" ||
      error === null ||
      !("code" in error) ||
      !("message" in error)
    ) {
      throw error;
    }

    const code = error.code as DocumentValidationErrorCode;
    const message = String(error.message);

    if (code === "invalid-token-name") {
      return message;
    }

    if (code === "duplicate-css-var") {
      return "That name is already used. Try another name.";
    }

    if (code === "missing-token") {
      return "The token could not be found.";
    }

    if (code === "missing-token-type") {
      return "The token type could not be found.";
    }

    throw error;
  }
}
