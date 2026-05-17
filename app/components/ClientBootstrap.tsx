"use client";

import { useLayoutEffect } from "react";
import { useSubjectStore } from "../store/useSubjectStore";

export function ClientBootstrap() {
  useLayoutEffect(() => {
    useSubjectStore.getState().hydrateFromStorage();
  }, []);

  return null;
}
