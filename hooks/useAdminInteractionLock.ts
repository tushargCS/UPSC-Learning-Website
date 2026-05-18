"use client";

/**
 * True while subject-scoped data is loading or a mutation is in flight.
 * Use to disable forms, selects, and action buttons.
 */
export function useAdminInteractionLock(
  dataLoading: boolean,
  mutating = false,
): boolean {
  return dataLoading || mutating;
}
