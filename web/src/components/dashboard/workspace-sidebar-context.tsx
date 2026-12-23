"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

interface WorkspaceSidebarContextValue {
  studioSidebar: ReactNode | null;
  setStudioSidebar: (node: ReactNode | null) => void;
  studioHeader: ReactNode | null;
  setStudioHeader: (node: ReactNode | null) => void;
}

const WorkspaceSidebarContext =
  createContext<WorkspaceSidebarContextValue | null>(null);

export function WorkspaceSidebarProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [studioSidebar, setStudioSidebar] = useState<ReactNode | null>(null);
  const [studioHeader, setStudioHeader] = useState<ReactNode | null>(null);

  return (
    <WorkspaceSidebarContext.Provider
      value={{
        studioSidebar,
        setStudioSidebar,
        studioHeader,
        setStudioHeader,
      }}
    >
      {children}
    </WorkspaceSidebarContext.Provider>
  );
}

export function useWorkspaceSidebar() {
  const ctx = useContext(WorkspaceSidebarContext);
  if (!ctx) {
    throw new Error(
      "useWorkspaceSidebar must be used within WorkspaceSidebarProvider"
    );
  }
  return ctx;
}
