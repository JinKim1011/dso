"use client";

import type { TokenCategory } from "@/domain/document/enums";
import { EDITOR_CATEGORY_ITEMS } from "@/features/editor/navigation/category-navigation";
import { ChevronRightIcon } from "@radix-ui/react-icons";
import { Button, Text, Tooltip } from "@repo/ui";
import { useRouter } from "next/navigation";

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
  const router = useRouter();
  const leftwrapperClasses = "flex-1 p-mini inline-flex items-center justify-start";

  return (
    <header className="px-mini py-mini flex h-14 items-center justify-between">
      <div className={leftwrapperClasses}>
        <Text variant="label-sm" as="span">
          DS0
        </Text>
        <Text variant="label-xxs" as="span" className="text-content-tertiary/30 ml-mini">
          |
        </Text>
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
        <Button
          size="sm"
          label="EXPORT"
          variant="void"
          rightIcon={ChevronRightIcon}
          onClick={() => router.push("/export")}
          overrideBgClass="bg-transparent hover:bg-transparent active:bg-transparent"
          overrideTextColorClass="text-content-primary hover:text-content-accent active:text-content-accentStrong"
          aria-label="Open export"
        />
      </div>
    </header>
  );
}
