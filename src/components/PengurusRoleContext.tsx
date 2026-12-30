"use client";

import React, { createContext, useContext } from "react";
import type { PengurusRole } from "@/lib/permissions";

const PengurusRoleContext = createContext<PengurusRole>("Sekretaris");

export function PengurusRoleProvider({
  role,
  children,
}: {
  role: PengurusRole;
  children: React.ReactNode;
}) {
  return (
    <PengurusRoleContext.Provider value={role}>
      {children}
    </PengurusRoleContext.Provider>
  );
}

export function usePengurusRole(): PengurusRole {
  return useContext(PengurusRoleContext);
}
