"use client";

import { ChevronLeftIcon } from "@radix-ui/react-icons";
import { Button } from "@repo/ui";

type SettingsHeaderProps = {
  onBack: () => void;
};

export function SettingsHeader({ onBack }: SettingsHeaderProps) {
  return (
    <div className="px-mini text-content-primary pl-mini flex h-10 w-full items-center justify-between">
      <Button
        size="sm"
        label="SETTINGS"
        variant="void"
        leftIcon={ChevronLeftIcon}
        onClick={onBack}
        overrideBgClass="bg-transparent hover:bg-transparent active:bg-transparent"
        overrideTextColorClass="text-content-primary hover:text-content-accent active:text-content-accentStrong"
      />
    </div>
  );
}
