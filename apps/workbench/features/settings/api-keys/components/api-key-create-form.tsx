"use client";

import { Button, Input, Text } from "@repo/ui";
import type { FormEvent } from "react";

type ApiKeyCreateFormProps = {
  name: string;
  submitting: boolean;
  error: string | null;
  onNameChange: (name: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function ApiKeyCreateForm({
  name,
  submitting,
  error,
  onNameChange,
  onSubmit,
}: ApiKeyCreateFormProps) {
  return (
    <form className="gap-mini flex flex-col" onSubmit={onSubmit}>
      <Text as="label" variant="input-label-sm">
        API KEY NAME
      </Text>
      <label className="gap-micro flex flex-col">
        <Input
          placeholder="e.g. production-api-key"
          autoFocus
          required
          maxLength={64}
          value={name}
          disabled={submitting}
          onChange={(event) => onNameChange(event.target.value)}
          rightAction={
            <Button
              type="submit"
              variant="void"
              size="sm"
              label={submitting ? "CREATING..." : "CREATE"}
              disabled={submitting || name.trim().length === 0}
              overrideTextColorClass="text-content-accentStrong"
            />
          }
        />
      </label>
      {error ? (
        <Text role="alert" variant="input-helper-sm" className="text-content-error">
          {error}
        </Text>
      ) : null}
      <div className="mt-mini -mr-mini flex justify-end">
        <Button
          type="submit"
          variant="void"
          size="md"
          label={submitting ? "CREATING..." : "CREATE KEY"}
          disabled={submitting || name.trim().length === 0}
          overrideTextColorClass="text-content-accentStrong hover:text-content-accent active:text-content-accentStrong"
        />
      </div>
    </form>
  );
}
