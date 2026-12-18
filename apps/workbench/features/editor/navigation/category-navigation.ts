import {
  ColorWheelIcon,
  CornersIcon,
  FrameIcon,
  ShadowIcon,
  TextIcon,
  TransformIcon,
} from "@radix-ui/react-icons";
import type { TokenCategory } from "@repo/contracts/validation/enum";
import type React from "react";

export type CategoryNavigationItem = {
  id: TokenCategory;
  label: string;
  icon: React.ElementType<{
    className?: string;
    "aria-hidden"?: React.AriaAttributes["aria-hidden"];
  }>;
};

export const EDITOR_CATEGORY_ITEMS: readonly CategoryNavigationItem[] = [
  { id: "color", label: "Color", icon: ColorWheelIcon },
  { id: "typography", label: "Typography", icon: TextIcon },
  { id: "spacing", label: "Spacing", icon: FrameIcon },
  { id: "radius", label: "Radius", icon: CornersIcon },
  { id: "shadow", label: "Shadow", icon: ShadowIcon },
  { id: "motion", label: "Motion", icon: TransformIcon },
] as const;
