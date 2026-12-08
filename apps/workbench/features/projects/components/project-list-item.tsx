"use client";

import { ChevronRightIcon, PersonIcon } from "@radix-ui/react-icons";
import { Text } from "@repo/ui";
import type { ButtonHTMLAttributes } from "react";

export interface ProjectListItemProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "className" | "onClick" | "onKeyDown"
> {
  id: string;
  text?: string;
  memberCount: number;
  onSelect?: () => void;
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
  onKeyDown?: ButtonHTMLAttributes<HTMLButtonElement>["onKeyDown"];
}

const buttonWrapperClasses = [
  "font-sans cursor-pointer group",
  "inline-flex items-center w-full p-mini gap-mini rounded-mini justify-between",
  "bg-surface-tertiary shadow-surface-lifted",
  "active:translate-y-0.5 active:shadow-surface-pressed",
  "focus-visible:outline-none focus-visible:shadow-focus-accent",
  "transition-[box-shadow,background-color,color,transform] duration-slowTransition ease-outExpo",
].join(" ");

const nameClasses = [
  "max-w-40 min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap",
  "text-content-secondary/80 group-hover:text-content-primary text-start",
].join(" ");

export const ProjectListItem = ({
  id,
  text,
  memberCount,
  onSelect,
  onClick,
  onKeyDown,
  ...props
}: ProjectListItemProps) => {
  const handleClick: ButtonHTMLAttributes<HTMLButtonElement>["onClick"] = (event) => {
    onClick?.(event);

    if (event.defaultPrevented) {
      return;
    }

    onSelect?.();
  };

  const handleKeyDown: ButtonHTMLAttributes<HTMLButtonElement>["onKeyDown"] = (event) => {
    onKeyDown?.(event);
  };

  return (
    <li data-testid={id} className="group relative">
      <button
        {...props}
        type="button"
        aria-label={text}
        className={buttonWrapperClasses}
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        <Text variant="meta-sm" as="span" className={nameClasses}>
          {text}
        </Text>
        <div className="gap-mini flex items-center">
          <div className="text-content-primary/20 flex w-fit items-center gap-0.5">
            <PersonIcon className="size-3 shrink-0" />
            <Text variant="meta-xs" as="span">
              {memberCount}
            </Text>
          </div>
          <ChevronRightIcon className="size-3 shrink-0" />
        </div>
      </button>
    </li>
  );
};
