import {
  ColorWheelIcon,
  CornersIcon,
  FrameIcon,
  ShadowIcon,
  TextIcon,
  TransformIcon,
} from "@radix-ui/react-icons";

type IconComponent = React.ElementType<{
  className?: string;
  "aria-hidden"?: boolean;
}>;

export type TokenNavigationItem = {
  id: "color" | "typography" | "spacing" | "radius" | "shadow" | "motion";
  href: string;
  iconOnly: boolean;
  icon: IconComponent;
};

export function buildTokenNavigationItems(projectId: string): TokenNavigationItem[] {
  const basePath = `/projects/${projectId}/tokens`;

  return [
    { id: "color", href: `${basePath}/color`, iconOnly: true, icon: ColorWheelIcon },
    { id: "typography", href: `${basePath}/typography`, iconOnly: true, icon: TextIcon },
    { id: "spacing", href: `${basePath}/spacing`, iconOnly: true, icon: FrameIcon },
    { id: "radius", href: `${basePath}/radius`, iconOnly: true, icon: CornersIcon },
    { id: "shadow", href: `${basePath}/shadow`, iconOnly: true, icon: ShadowIcon },
    { id: "motion", href: `${basePath}/motion`, iconOnly: true, icon: TransformIcon },
  ];
}
