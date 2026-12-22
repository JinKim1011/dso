import { TokenFieldCombobox } from "@/features/tokens/components/field/token-field-combobox";
import { TokenFieldInput } from "@/features/tokens/components/field/token-field-input";
import { TokenFieldTextarea } from "@/features/tokens/components/field/token-field-textarea";
import type { TokenReferenceOption } from "@/features/tokens/model/token/token-graph";

export type TokenSingleReferenceDraft = {
  name: string;
  description?: string;
  valueReferencedTokenId: string | undefined;
};

type TokenSingleReferenceFormProps = {
  draft: TokenSingleReferenceDraft;
  options: TokenReferenceOption[];
  onChange: (next: TokenSingleReferenceDraft) => void;
};

export function TokenSingleReferenceForm({
  draft,
  options,
  onChange,
}: TokenSingleReferenceFormProps) {
  return (
    <div className="gap-mini flex flex-col">
      <TokenFieldInput
        id="token-name"
        label="Name"
        placeholder="Enter name"
        value={draft.name}
        onChange={(name) => onChange({ ...draft, name })}
      />
      <TokenFieldTextarea
        id="token-description"
        label="Description"
        placeholder="Enter usage (optional)"
        value={draft.description ?? ""}
        onChange={(description) => onChange({ ...draft, description })}
      />
      <TokenFieldCombobox
        id="token-value"
        label="Value"
        placeholder="Select value"
        value={draft.valueReferencedTokenId}
        options={options}
        onChange={(valueReferencedTokenId) =>
          onChange({ ...draft, valueReferencedTokenId })
        }
      />
    </div>
  );
}
