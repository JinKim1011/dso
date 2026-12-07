"use client";

import {
  autoUpdate,
  flip,
  FloatingFocusManager,
  offset as floatingOffset,
  FloatingPortal,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
  type Placement,
} from "@floating-ui/react";
import { cn } from "@repo/ui/lib/utils";
import type { ReactNode } from "react";

type PopoverProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  children: ReactNode;
  placement?: Placement;
  sideOffset?: number;
  modal?: boolean;
  dismissible?: boolean;
  contentClassName?: string;
  referenceElement?: HTMLElement | null;
};

export function Popover({
  open,
  onOpenChange,
  trigger,
  children,
  placement = "bottom-end",
  sideOffset = 4,
  modal = false,
  dismissible = true,
  contentClassName = "",
  referenceElement = null,
}: PopoverProps) {
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange,
    placement,
    strategy: "fixed",
    middleware: [floatingOffset(sideOffset), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
    elements: referenceElement ? { reference: referenceElement } : undefined,
  });

  const click = useClick(context);
  const dismiss = useDismiss(context, {
    enabled: dismissible,
    outsidePress: dismissible,
    escapeKey: dismissible,
  });
  const role = useRole(context, { role: "dialog" });

  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss, role]);

  return (
    <>
      <span
        ref={referenceElement ? undefined : refs.setReference}
        {...getReferenceProps()}
        className="inline-flex w-fit"
      >
        {trigger}
      </span>
      {open ? (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={modal}>
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              {...getFloatingProps()}
              className={cn(
                contentClassName,
                "rounded-mini shadow-overlay-menu bg-surface-primary z-50",
              )}
            >
              {children}
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      ) : null}
    </>
  );
}
