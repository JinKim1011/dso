"use client";

import type { TokenCategory, TokenKind } from "@/domain/document/enums";
import { TokenDeleteButton } from "@/features/tokens/components/form/token-delete-button";
import { TokenModesForm } from "@/features/tokens/components/form/token-modes-form";
import { TokenSingleForm } from "@/features/tokens/components/form/token-single-form";
import { TokenSingleReferenceForm } from "@/features/tokens/components/form/token-single-reference-form";
import { TokenTypographyForm } from "@/features/tokens/components/form/token-typography-form";
import { TokenValuePreview } from "@/features/tokens/components/token-value/token-value-preview";
import type { TokenDisplayResolver } from "@/features/tokens/model/display/token-display";
import type {
  TokenGraphViewModel,
  TokenReferenceOption,
  TokenValueDetailUpdate,
  TokenValueViewModel,
  TypographyReferenceOptions,
} from "@/features/tokens/model/token/token-graph";
import { countTokenReferenceImpacts } from "@/features/tokens/model/token/token-reference-impact";
import { useTokenValueEditor } from "@/features/tokens/state/use-token-value-editor";
import { Button, Text } from "@repo/ui";

type TokenValueDetailProps = {
  rowId: string;
  name: string;
  description?: string;
  cssVar?: string;
  meta?: string;
  category: TokenCategory;
  kind: TokenKind;
  tokenTypeId: string;
  draftModel: TokenGraphViewModel;
  value: TokenValueViewModel;
  modeOptions: TokenReferenceOption[];
  singleReferenceOptions: TokenReferenceOption[];
  resolveDisplay: TokenDisplayResolver;
  typographyOptions: TypographyReferenceOptions;
  onClose?: () => void;
  onSave: (rowId: string, next: TokenValueDetailUpdate) => void;
  onDelete: (rowId: string) => void;
};

export function TokenValueDetail({
  rowId,
  name,
  description,
  category,
  kind,
  tokenTypeId,
  draftModel,
  value,
  modeOptions,
  singleReferenceOptions,
  resolveDisplay,
  typographyOptions,
  onSave,
  onClose,
  onDelete,
}: TokenValueDetailProps) {
  const {
    draft,
    setDraft,
    isDirty,
    missingReference,
    invalidPrimitiveValue,
    previewValue,
    undo,
    save,
  } = useTokenValueEditor({
    rowId,
    name,
    value,
    category,
    kind,
    tokenTypeId,
    draftModel,
    modeOptions,
    singleReferenceOptions,
    resolveDisplay,
    typographyOptions,
    onSave,
    description,
  });

  const renderEditor = () => {
    if (category === "typography" && kind === "semantic") {
      if (draft.kind !== "typography") return null;

      return (
        <TokenTypographyForm
          draft={{
            name: draft.name,
            description: draft.description,
            fontSizeReferencedTokenId: draft.fontSizeId,
            fontWeightReferencedTokenId: draft.fontWeightId,
            lineHeightReferencedTokenId: draft.lineHeightId,
          }}
          options={typographyOptions}
          onChange={(next) =>
            setDraft({
              kind: "typography",
              name: next.name,
              description: draft.description,
              fontSizeId: next.fontSizeReferencedTokenId,
              fontWeightId: next.fontWeightReferencedTokenId,
              lineHeightId: next.lineHeightReferencedTokenId,
            })
          }
        />
      );
    }

    if (draft.kind === "modes") {
      return (
        <TokenModesForm
          draft={{
            name: draft.name,
            description: draft.description,
            lightReferencedTokenId: draft.lightId,
            darkReferencedTokenId: draft.darkId,
          }}
          options={modeOptions}
          onChange={(next) =>
            setDraft({
              kind: "modes",
              name: next.name,
              description: draft.description,
              lightId: next.lightReferencedTokenId,
              darkId: next.darkReferencedTokenId,
            })
          }
        />
      );
    }

    if (draft.kind === "single-reference") {
      return (
        <TokenSingleReferenceForm
          draft={{
            name: draft.name,
            description: draft.description,
            valueReferencedTokenId: draft.valueReferencedTokenId,
          }}
          options={singleReferenceOptions}
          onChange={(next) =>
            setDraft({
              kind: "single-reference",
              name: next.name,
              description: draft.description,
              valueReferencedTokenId: next.valueReferencedTokenId,
            })
          }
        />
      );
    }

    if (draft.kind !== "single") return null;

    return (
      <TokenSingleForm
        draft={draft}
        onChange={(next) =>
          setDraft({ ...next, kind: "single", description: draft.description })
        }
      />
    );
  };

  return (
    <div className="px-mini py-miniPlus gap-mini flex w-96 flex-col select-none">
      <div className="flex items-center justify-between">
        <Text variant="label-sm" className="text-content-primary grow-2 basis-0 truncate">
          {name}
        </Text>
        <TokenDeleteButton
          rowId={rowId}
          name={name}
          impactCount={countTokenReferenceImpacts(draftModel, rowId, kind)}
          onDelete={onDelete}
        />
      </div>
      <TokenValuePreview category={category} kind={kind} value={previewValue} />
      {renderEditor()}
      {missingReference && (
        <Text variant="meta-xs">A referenced token is unavailable.</Text> // replace when sonner installed
      )}
      {invalidPrimitiveValue && (
        <Text variant="meta-xs">
          Primitive token values cannot contain CSS var() functions.
        </Text>
      )}
      {isDirty && (
        <div className="gap-microPlus flex grow basis-0 justify-end">
          <Button variant="void" label="UNDO" disabled={!isDirty} onClick={undo} />
          <Button
            variant="fill"
            label="SAVE"
            overrideBgClass="bg-surface-accentStrong hover:bg-surface-accentStrong active:bg-surface-accentStrong"
            overrideTextColorClass="text-content-primary hover:text-content-tertiary active:text-content-quaternary"
            disabled={!isDirty || missingReference || invalidPrimitiveValue}
            onClick={save}
          />
        </div>
      )}
    </div>
  );
}
