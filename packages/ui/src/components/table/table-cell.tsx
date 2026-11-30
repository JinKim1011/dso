import { cn } from "@repo/ui/lib/utils";
import type { ComponentPropsWithoutRef } from "react";
import type { TableCellAlign, TableCellPadding } from "./table.types";

type TableCellProps = Omit<ComponentPropsWithoutRef<"td">, "align"> & {
  align?: TableCellAlign;
  paddingX?: TableCellPadding;
};

const alignClassName: Record<TableCellAlign, string> = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
};

const paddingXClassName: Record<TableCellPadding, string> = {
  0: "px-0",
  micro: "px-micro",
  microPlus: "px-microPlus",
  mini: "px-mini",
  miniPlus: "px-miniPlus",
  small: "px-small",
  smallPlus: "px-smallPlus",
  regular: "px-regular",
  regularPlus: "px-regularPlus",
  large: "px-large",
  largePlus: "px-largePlus",
};

export function TableCell({
  align = "left",
  paddingX,
  className,
  children,
  ...props
}: TableCellProps) {
  return (
    <td
      className={cn(
        "py-mini align-middle",
        paddingX && paddingXClassName[paddingX],
        className,
      )}
      {...props}
    >
      <div className={cn("flex w-full", alignClassName[align])}>{children}</div>
    </td>
  );
}
