import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const DEFAULT_QUICK_PROMPTS_ZH = [
  "提交代码",
  "提交代码并推送",
  "总结当前进度",
  "检查并修复问题",
  "更新 wiki",
  "@history",
] as const;

export const DEFAULT_QUICK_PROMPTS_EN = [
  "Commit changes",
  "Commit and push",
  "Summarize current progress",
  "Check and fix issues",
  "Update wiki",
  "@history",
] as const;

export function isChineseLocale(locale?: string): boolean {
  return Boolean(locale && locale.toLowerCase().startsWith("zh"));
}

export function getDefaultPrompts(locale?: string): string[] {
  return isChineseLocale(locale) ? [...DEFAULT_QUICK_PROMPTS_ZH] : [...DEFAULT_QUICK_PROMPTS_EN];
}

export function getDefaultPromptsText(locale?: string): string {
  return getDefaultPrompts(locale).join("\n");
}

export type QuickPromptEntry =
  | { type: "prompt"; label: string; content: string }
  | { type: "history" };

export interface ParsedQuickPrompts {
  items: { label: string; content: string }[];
  showHistoryNav: boolean;
}

export function parseQuickPrompts(
  raw: string | undefined,
  locale?: string,
  continueLabel = "继续",
): ParsedQuickPrompts {
  const defaults = getDefaultPrompts(locale);
  const source = raw?.trim() ? raw : defaults.join("\n");
  const lines = source
    .split(/[\n,，]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith("#") && !s.startsWith("//") && s !== continueLabel);

  let showHistoryNav = false;
  const items: { label: string; content: string }[] = [];

  for (const line of lines) {
    if (line === "@history") {
      showHistoryNav = true;
      continue;
    }
    const pipeMatch = line.match(/[|｜]/);
    if (pipeMatch && pipeMatch.index !== undefined && pipeMatch.index > 0) {
      const idx = pipeMatch.index;
      const label = line.slice(0, idx).trim();
      const content = line.slice(idx + 1).trim();
      items.push({ label, content: content || label });
    } else {
      items.push({ label: line, content: line });
    }
  }

  return {
    items:
      items.length > 0
        ? items
        : defaults.filter((d) => d !== "@history").map((d) => ({ label: d, content: d })),
    showHistoryNav,
  };
}

export type ModelMode = "current" | "lastUsed";

export const quickPromptsSettings = defineSettings({
  id: "quick-prompts",
  scope: "host",
  version: 1,
  schema: z.object({
    promptsText: z.string().default(""),
    modelMode: z.enum(["current", "lastUsed"]).default("current"),
  }),
});
