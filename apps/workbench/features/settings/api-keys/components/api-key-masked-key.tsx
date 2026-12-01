import { Text } from "@repo/ui";

export function ApiKeyMaskedKey({ value }: { value: string }) {
  return (
    <Text
      as="code"
      variant="meta-xxs"
      className="text-content-tertiary border-stroke-primary py-micro px-mini rounded-micro bg-surface-primary block w-fit max-w-48 truncate border"
    >
      {value}
    </Text>
  );
}
