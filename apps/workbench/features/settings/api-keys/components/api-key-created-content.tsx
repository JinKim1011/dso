"use client";

import { CheckIcon, CopyIcon } from "@radix-ui/react-icons";
import { Button, Text, Tooltip } from "@repo/ui";
import { useEffect, useRef, useState } from "react";

type ApiKeyCreatedContentProps = {
  credential: string;
  onCopy: () => Promise<boolean>;
  onClose: () => void;
};

export function ApiKeyCreatedContent({
  credential,
  onCopy,
  onClose,
}: ApiKeyCreatedContentProps) {
  const [showCopied, setShowCopied] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const copiedSuccessfully = await onCopy();

    if (!copiedSuccessfully) return;

    setShowCopied(true);

    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }

    copiedTimerRef.current = window.setTimeout(() => {
      setShowCopied(false);
      copiedTimerRef.current = null;
    }, 1500);
  };

  return (
    <section className="gap-smallPlus flex flex-col">
      <header className="gap-mini flex flex-col">
        <Text as="h2" variant="label-sm">
          API Key created
        </Text>
        <Text variant="body-xs" className="text-content-tertiary">
          For security reasons, the key will only be shown once. Please copy and store it
          a secure location.
        </Text>
      </header>
      <div className="gap-micro bg-surface-tertiary p-mini rounded-mini flex min-w-0 items-center">
        <code className="text-content-primary min-w-0 flex-1 truncate font-mono text-xs whitespace-nowrap">
          {credential}
        </code>
        <Tooltip content="Copy to clipboard">
          <Button
            size="sm"
            variant="void"
            iconOnly
            aria-label="Copy to clipboard"
            leftIcon={showCopied ? CheckIcon : CopyIcon}
            onClick={handleCopy}
          />
        </Tooltip>
      </div>
      <div className="gap-mini -mr-mini flex justify-end">
        <Button size="md" label="CLOSE" onClick={onClose} />
      </div>
    </section>
  );
}
