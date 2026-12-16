// Types for lowspec.mjs (TypeScript repos copy both files).
import type { CDPSession, LaunchOptions, Page } from "@playwright/test";

export interface Probe {
  console: string[];
  cdp: CDPSession;
}
export interface Metrics {
  lcp: number;
  inp: number;
  longTasks: number[];
  maxLongTask: number;
  webglContexts: number;
  heapMB: number;
  domNodes: number;
}
export const LOW_SPEC_LAUNCH: LaunchOptions;
export function prepare(page: Page, options?: { cpu?: number; ignoreConsole?: RegExp[] }): Promise<Probe>;
export function measure(page: Page, probe: Probe, options?: { sinceMs?: number }): Promise<Metrics>;
export function assertBudget(metrics: object, budget: Record<string, number>): void;
