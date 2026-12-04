"use client";

import { PlusIcon } from "@radix-ui/react-icons";
import { Text } from "@repo/ui";
import { cn } from "@repo/ui/lib/utils";

type AddTokenButtonProps = {
  tokenTypeId: string;
  onAddToken: (tokenTypeId: string) => void;
  disabled?: boolean;
  className?: string;
};

export function AddTokenButton({
  tokenTypeId,
  onAddToken,
  disabled = false,
  className,
}: AddTokenButtonProps) {
  return (
    <button
      type="button"
      aria-label="add-child-token"
      disabled={disabled}
      onClick={() => onAddToken(tokenTypeId)}
      className={cn(
        className,
        "py-miniPlus px-small gap-regularPlus rounded-micro border-stroke-accent/24 text-content-accent hover:bg-surface-accent/6 active:bg-surface-accent/20 flex cursor-pointer items-center border border-dashed disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      <PlusIcon aria-hidden className="size-3 shrink-0" />
      <Text variant="label-xs" as="span">
        NEW TOKEN
      </Text>
    </button>
  );
}
