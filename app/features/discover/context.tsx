import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "@remix-run/react";
import type { DiscoverMode } from "./types";

interface DiscoverContextValue {
  /** The open Discover dialog, if any */
  mode: DiscoverMode | null;
  open: (mode: DiscoverMode) => void;
  close: () => void;
}

const DiscoverContext = createContext<DiscoverContextValue | null>(null);

/**
 * Which Discover dialog is open. It's opened from the nav (side panel or a
 * mobile sheet) and, later, from results pages, so the state sits in the layout.
 */
export function DiscoverProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [mode, setMode] = useState<DiscoverMode | null>(null);

  // Running a search navigates; the dialog has done its job
  useEffect(() => {
    setMode(null);
  }, [location.key]);

  const value = useMemo(() => ({ mode, open: setMode, close: () => setMode(null) }), [mode]);
  return <DiscoverContext.Provider value={value}>{children}</DiscoverContext.Provider>;
}

export function useDiscover(): DiscoverContextValue {
  const context = useContext(DiscoverContext);
  if (!context) throw new Error("useDiscover must be used inside a DiscoverProvider");
  return context;
}
