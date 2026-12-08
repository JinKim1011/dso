"use client";

import { Toaster } from "@repo/ui";
import { useEffect } from "react";

export function useProjectAccessDeniedToast() {
  useEffect(() => {
    const url = new URL(window.location.href);

    if (url.searchParams.get("reason") !== "project-access-denied") return;

    url.searchParams.delete("reason");
    window.history.replaceState(window.history.state, "", url);

    Toaster.toast.error("Don't have access to this project.", {
      id: "project-access-denied",
    });
  }, []);
}
