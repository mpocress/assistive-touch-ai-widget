import type { AIAction } from "./lib/openrouter";

export type { AIAction };
export type Action = AIAction | "read-aloud";
export type WidgetState =
  | "idle"
  | "expanded"
  | "ask-input"
  | "loading"
  | "result"
  | "reading"
  | "needs-key";
