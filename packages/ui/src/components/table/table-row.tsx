import type { ComponentPropsWithoutRef } from "react";

export function TableRow({ className, ...props }: ComponentPropsWithoutRef<"tr">) {
  return <tr className={className} {...props} />;
}
