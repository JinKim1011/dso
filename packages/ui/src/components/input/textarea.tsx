"use client";

import { cva } from "class-variance-authority";
import type React from "react";
import { useLayoutEffect, useRef } from "react";
import { typographyStyles } from "../../types/tokens";

export interface TextareaProps extends Omit<
  React.ComponentPropsWithoutRef<"textarea">,
  "className"
> {
  rightAction?: React.ReactNode;
}

const textareaContainerVariant = cva(
  "inline-flex items-start w-full p-mini gap-mini rounded-mini shadow-surface-lifted transition-colors duration-highlightFadeOut ease-outQuad font-sans",
  {
    variants: {
      disabled: {
        true: "bg-surface-secondary text-content-quaternary cursor-not-allowed",
        false:
          "bg-surface-secondary text-content-primary focus-within:bg-surface-quaternary focus-within:shadow-focus-accent",
      },
    },
    defaultVariants: {
      disabled: false,
    },
  },
);

const textareaVariant = cva(
  `${typographyStyles["control-xs"]} w-full p-0 bg-transparent outline-none resize-none overflow-hidden`,
  {
    variants: {
      readOnly: {
        true: "cursor-pointer select-none caret-transparent",
        false: "cursor-text select-text",
      },
      disabled: {
        true: "text-content-quaternary placeholder:text-content-quaternary cursor-not-allowed",
        false: "text-content-primary placeholder:text-content-tertiary",
      },
    },
    defaultVariants: {
      readOnly: false,
      disabled: false,
    },
  },
);

export const Textarea = ({
  disabled = false,
  readOnly = false,
  rightAction,
  value,
  defaultValue,
  onChange,
  ...props
}: TextareaProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "0px";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [value, defaultValue]);

  const handleChange: React.ChangeEventHandler<HTMLTextAreaElement> = (event) => {
    event.currentTarget.style.height = "0px";
    event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`;
    onChange?.(event);
  };

  return (
    <div
      className={textareaContainerVariant({ disabled })}
      data-disabled={disabled || undefined}
      aria-disabled={disabled || undefined}
    >
      <textarea
        {...props}
        ref={textareaRef}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        disabled={disabled}
        readOnly={readOnly}
        rows={1}
        className={textareaVariant({ readOnly, disabled })}
        spellCheck={false}
      />
      {rightAction}
    </div>
  );
};
