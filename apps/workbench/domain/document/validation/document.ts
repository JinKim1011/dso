import type { Document } from "@/domain/document/types";
import { indexDocument } from "@/domain/document/index";
import { validateTokenTypeHierarchy } from "@/domain/document/validation/hierarchy";
import { validatePrimitiveValues } from "@/domain/document/validation/primitive-value";
import { validateDocumentReferences } from "@/domain/document/validation/references";
import { validateDerivedCssVariables } from "@/domain/document/validation/css-variable";

export function validateDocument(document: Document): void {
  const index = indexDocument(document);
  validateTokenTypeHierarchy(document, index);
  validatePrimitiveValues(document, index);
  validateDocumentReferences(document, index);
  validateDerivedCssVariables(index);
}
