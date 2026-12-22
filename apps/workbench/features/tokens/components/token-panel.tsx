"use client";

import { FlowControls } from "@/features/tokens/components/react-flow/flow-controls";
import { TokenValueDetail } from "@/features/tokens/components/token-value/token-value-detail";
import type { TokenDisplayResolver } from "@/features/tokens/model/display/token-display";
import type {
  TokenGraphViewModel,
  TokenReferenceOption,
  TokenValueDetailUpdate,
  TypographyReferenceOptions,
} from "@/features/tokens/model/token/token-graph";
import { TokenRowViewModel } from "@/features/tokens/model/token/token-row";
import { createMotionTransition } from "@repo/ui";
import { type ReactFlowInstance } from "@xyflow/react";
import { AnimatePresence, motion } from "framer-motion";
import useMeasure from "react-use-measure";

type TokenPanelProps = {
  selectedRow: TokenRowViewModel | null;
  hasNextRow: boolean;
  hasPreviousRow: boolean;
  flowInstance: ReactFlowInstance | null;
  draftModel: TokenGraphViewModel;
  typographyOptions: TypographyReferenceOptions;
  modeOptions: TokenReferenceOption[];
  singleReferenceOptions: TokenReferenceOption[];
  resolveDisplay: TokenDisplayResolver;
  selectPreviousRow: () => void;
  selectNextRow: () => void;
  handleSaveRow: (rowId: string, update: TokenValueDetailUpdate) => void;
  clearSelection: () => void;
  onDelete: (rowId: string) => void;
};

export function TokenPanel({
  selectedRow,
  hasNextRow,
  hasPreviousRow,
  flowInstance,
  draftModel,
  typographyOptions,
  modeOptions,
  singleReferenceOptions,
  resolveDisplay,
  selectPreviousRow,
  selectNextRow,
  handleSaveRow,
  clearSelection,
  onDelete,
}: TokenPanelProps) {
  const [ref, bounds] = useMeasure();

  const panelTween = {
    type: "tween" as const,
    ...createMotionTransition("regular", "inOutCirc"),
  };

  return (
    <motion.aside
      className="p-mini absolute top-0 right-0 overflow-hidden"
      animate={{ height: bounds.height + 16, width: selectedRow ? 385 + 16 : 110.2 }}
      transition={{
        height: panelTween,
        width: panelTween,
      }}
    >
      <div
        ref={ref}
        className="bg-surface-primary rounded-mini border-stroke-primary border-[0.5px]"
      >
        <FlowControls
          instance={flowInstance}
          hasPreviousRow={hasPreviousRow}
          hasNextRow={hasNextRow}
          onPreviousRow={selectPreviousRow}
          onNextRow={selectNextRow}
          showRowNavigation={selectedRow !== null}
        />
        <AnimatePresence>
          {selectedRow ? (
            <motion.div
              className="overflow-hidden"
              transition={panelTween}
              initial={{ opacity: 0, x: 25, height: "auto" }}
              animate={{ opacity: 1, x: 0, height: "auto" }}
              exit={{ opacity: 0, x: 25, height: 0 }}
            >
              <TokenValueDetail
                rowId={selectedRow.id}
                name={selectedRow.name ?? ""}
                description={selectedRow.description}
                cssVar={selectedRow.cssVar}
                meta={selectedRow.meta}
                category={selectedRow.category}
                kind={selectedRow.kind}
                tokenTypeId={selectedRow.tokenTypeId}
                draftModel={draftModel}
                value={selectedRow.value}
                typographyOptions={typographyOptions}
                modeOptions={modeOptions}
                singleReferenceOptions={singleReferenceOptions}
                resolveDisplay={resolveDisplay}
                onSave={handleSaveRow}
                onClose={clearSelection}
                onDelete={onDelete}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.aside>
  );
}
