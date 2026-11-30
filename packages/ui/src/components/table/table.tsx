import { cn } from "@repo/ui/lib/utils";
import type { ComponentPropsWithoutRef } from "react";
import type { TableColumnGap } from "./table.types";

type TableProps = ComponentPropsWithoutRef<"table"> & {
  columnGap?: TableColumnGap;
};

const columnGapValue: Record<TableColumnGap, string> = {
  0: "0",
  micro: "0.125rem",
  microPlus: "0.25rem",
  mini: "0.5rem",
  miniPlus: "0.75rem",
  small: "1rem",
  smallPlus: "1.25rem",
  regular: "1.5rem",
  regularPlus: "2rem",
  large: "3rem",
  largePlus: "4rem",
};

export function Table({ columnGap, className, style, ...props }: TableProps) {
  return (
    <table
      className={cn(
        "w-full table-fixed text-left",
        columnGap && "border-separate",
        className,
      )}
      style={
        columnGap ? { ...style, borderSpacing: `${columnGapValue[columnGap]} 0` } : style
      }
      {...props}
    />
  );
}

export function TableBody(props: ComponentPropsWithoutRef<"tbody">) {
  return <tbody {...props} />;
}
