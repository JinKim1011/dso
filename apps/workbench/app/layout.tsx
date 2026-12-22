import { ThemeProvider } from "@/_shared/theme/theme-provider";
import { EditorProvider } from "@/features/editor/context/editor-context";
import { createDocument } from "@/features/editor/model/document";
import "@repo/ui/index.css";
import "@xyflow/react/dist/style.css";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DSO : Workbench",
  description: "Visual git for design token management",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <EditorProvider initialDocument={createDocument("Untitled")}>
            {children}
          </EditorProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
