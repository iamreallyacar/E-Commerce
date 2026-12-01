// Movable test clock helpers for system and acceptance tests.
// Implemented in Milestone 2 slice 1 alongside Environment's test clock.

export function setStoreTime(date: Date): void {
  throw new Error(`Test clock is not implemented yet (Milestone 2 slice 1); cannot set ${date.toISOString()}`);
}

export function advanceStoreTime(ms: number): void {
  throw new Error(`Test clock is not implemented yet (Milestone 2 slice 1); cannot advance ${String(ms)}ms`);
}

export function resetStoreTime(): void {
  // No-op until the test clock is implemented so afterEach hooks never mask test failures.
}
