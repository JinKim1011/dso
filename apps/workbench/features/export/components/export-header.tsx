"use client";

import { ChevronLeftIcon } from "@radix-ui/react-icons";
import { Button } from "@repo/ui";
import Link from "next/link";

export function ExportHeader({
  disabled = true,
  onDownload,
}: {
  disabled?: boolean;
  onDownload: () => void;
}) {
  return (
    <header className="px-mini py-mini flex h-14 items-center justify-between">
      <Link
        href="/"
        className="text-content-tertiary hover:text-content-primary gap-micro px-microPlus py-microPlus text-control-xxs inline-flex items-center"
        aria-label="Back to editor"
      >
        <ChevronLeftIcon className="size-3.5" />
        BACK
      </Link>
      <Button
        size="sm"
        variant="void"
        label="DONE"
        disabled={disabled}
        onClick={onDownload}
        aria-label="Download export"
      />
    </header>
  );
}
