"use client";

import { EDITOR_CATEGORY_ITEMS } from "@/features/editor/navigation/category-navigation";
import type { TokenCategory } from "@repo/contracts/validation/enum";
import { Button, Text, Tooltip } from "@repo/ui";
import Link from "next/link";

type EditorHeaderProps = {
  documentName: string;
  category: TokenCategory | null;
  onCategoryChange: (category: TokenCategory | null) => void;
};

export function EditorHeader({
  documentName,
  category,
  onCategoryChange,
}: EditorHeaderProps) {
  return (
    <header className="px-mini py-mini flex h-14 items-center justify-between">
      <div className="gap-mini flex min-w-44 items-center">
        <Text variant="label-sm" as="span" className="truncate">
          {documentName}
        </Text>
      </div>

      <nav className="gap-micro flex items-center" aria-label="Token categories">
        {EDITOR_CATEGORY_ITEMS.map((item) => {
          const active = category === item.id;

          return (
            <Tooltip key={item.id} content={item.label} placement="bottom">
              <Button
                size="sm"
                variant="void"
                iconOnly
                label={item.label}
                aria-label={item.label}
                aria-pressed={active}
                leftIcon={item.icon}
                overrideBgClass={
                  active
                    ? "bg-surface-tertiary hover:bg-surface-tertiary"
                    : "bg-transparent hover:bg-surface-secondary"
                }
                overrideTextColorClass={
                  active
                    ? "text-content-primary"
                    : "text-content-quaternary hover:text-content-primary"
                }
                onClick={() => onCategoryChange(active ? null : item.id)}
              />
            </Tooltip>
          );
        })}
      </nav>

      <div className="gap-micro flex min-w-44 items-center justify-end">
        <Tooltip content="Undo" placement="bottom">
          <Button
            size="sm"
            variant="void"
            iconOnly
            label="Undo"
            aria-label="Undo"
            disabled
          />
        </Tooltip>
        <Tooltip content="Redo" placement="bottom">
          <Button
            size="sm"
            variant="void"
            iconOnly
            label="Redo"
            aria-label="Redo"
            disabled
          />
        </Tooltip>
        <Link
          href="/export"
          className="text-content-tertiary hover:text-content-primary px-microPlus py-microPlus text-control-xxs"
          aria-label="Open export"
        >
          EXPORT
        </Link>
      </div>
    </header>
  );
}
