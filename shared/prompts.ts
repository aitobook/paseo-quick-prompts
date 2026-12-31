import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const DEFAULT_QUICK_PROMPTS = [
  "提交代码",
  "提交代码并推送",
  "总结当前进度",
  "检查并修复问题",
  "更新 wiki",
] as const;

export const DEFAULT_QUICK_PROMPTS_TEXT = DEFAULT_QUICK_PROMPTS.join("\n");

export function parseQuickPrompts(raw: string | undefined): string[] {
  const source = raw?.trim() ? raw : DEFAULT_QUICK_PROMPTS_TEXT;
  const items = source
    .split(/[\n,，]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s !== "继续");
  return items.length > 0 ? items.slice(0, 8) : [...DEFAULT_QUICK_PROMPTS];
}

export const quickPromptsSettings = defineSettings({
  id: "quick-prompts",
  scope: "host",
  version: 1,
  schema: z.object({
    promptsText: z.string().default(DEFAULT_QUICK_PROMPTS_TEXT),
  }),
});
