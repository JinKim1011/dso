"use client";

import { CaretSortIcon, ExitIcon } from "@radix-ui/react-icons";
import type { ProjectMemberRole } from "@repo/contracts/validation/enum";
import { DropdownMenu, Toaster, type MenuItem } from "@repo/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";

type AccountMenuProps = {
  email: string;
  projectRole: ProjectMemberRole;
  projectId: string;
};

export function AccountMenu({
  email,
  projectRole,
  projectId,
}: AccountMenuProps) {
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "X-DSO-CSRF": "1" },
      });
      if (!response.ok && response.status !== 401) {
        Toaster.toast.error("Unable to log out. Please try again.");
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      Toaster.toast.error("Unable to log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  const menuItems: MenuItem[] = [];

  if (projectRole === "admin") {
    menuItems.push({
      type: "action",
      id: "settings",
      label: "SETTINGS",
      onSelect: () =>
        router.push(`/projects/${projectId}/settings/api-keys`),
    });
  }

  menuItems.push({
    type: "action",
    id: "logout",
    label: loggingOut ? "LOGGING OUT..." : "LOG OUT",
    onSelect: handleLogout,
    disabled: loggingOut,
    closeOnSelect: false,
    rightIcon: ExitIcon,
  });

  return (
    <DropdownMenu
      label={email}
      placement="top-start"
      rightIcon={CaretSortIcon}
      items={menuItems}
    />
  );
}
