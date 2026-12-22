import { Text, Textarea } from "@repo/ui";

type TokenFieldTextareaProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function TokenFieldTextarea({
  id,
  label,
  value,
  onChange,
  placeholder,
}: TokenFieldTextareaProps) {
  return (
    <div className="gap-mini grid grid-cols-5">
      <div className="col-span-2 my-auto">
        <Text
          as="label"
          htmlFor={id}
          variant="label-xs"
          className="text-content-primary/35"
        >
          {label}
        </Text>
      </div>
      <div className="col-span-3">
        <Textarea
          id={id}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}
