"use client";

import type { Project } from "@repo/contracts/type";
import type { ProjectMemberRole } from "@repo/contracts/validation/enum";
import { createContext, useContext, type ReactNode } from "react";

export type ProjectContextValue = {
  email: string;
  projectRole: ProjectMemberRole;
  currentProject: Pick<Project, "id" | "name">;
  projects: Pick<Project, "id" | "name">[];
};

type ProjectContextProviderProps = {
  value: ProjectContextValue;
  children: ReactNode;
};

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectContextProvider({ value, children }: ProjectContextProviderProps) {
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProjectContext(): ProjectContextValue {
  const value = useContext(ProjectContext);

  if (!value) {
    throw new Error("useProjectContext must be used inside ProjectContextProvider");
  }

  return value;
}
