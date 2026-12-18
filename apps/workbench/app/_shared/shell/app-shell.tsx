import type { ReactNode } from "react";
import { Footer } from "@/_shared/shell/footer";

type AppShellProps = {
  children: ReactNode;
  header: ReactNode;
};

export function AppShell({ children, header }: AppShellProps) {
  return (
    <div className="flex h-screen flex-col">
      {header}
      <main className="mx-mini flex-1 overflow-hidden">{children}</main>
      <Footer />
    </div>
  );
}
