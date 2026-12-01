import { cn } from "@repo/ui/lib/utils";
import type { ComponentPropsWithoutRef } from "react";
import type { TableCellPadding } from "./table.types";

export function TableHeader(props: ComponentPropsWithoutRef<"thead">) {
  return <thead {...props} />;
}

type TableHeaderCellProps = ComponentPropsWithoutRef<"th"> & {
  paddingX?: TableCellPadding;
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

export function TableHeaderCell({ paddingX, className, ...props }: TableHeaderCellProps) {
  return (
    <th
      scope="col"
      className={cn(
        "py-microPlus text-content-quaternary text-[0.625rem] font-normal uppercase",
        paddingX && paddingXClassName[paddingX],
        className,
      )}
      {...props}
    />
  );
}
