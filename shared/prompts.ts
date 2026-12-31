import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const promptItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  content: z.string(),
  hidden: z.boolean().optional(),
});

export type PromptItem = z.infer<typeof promptItemSchema>;

export const DEFAULT_QUICK_PROMPTS_ZH: PromptItem[] = [
  { id: "1", label: "提交代码", content: "提交代码" },
  { id: "2", label: "提交代码并推送", content: "提交代码并推送" },
  { id: "3", label: "总结当前进度", content: "总结当前进度" },
  { id: "4", label: "检查并修复问题", content: "检查并修复问题" },
  { id: "5", label: "更新 wiki", content: "更新 wiki" },
];

export const DEFAULT_QUICK_PROMPTS_EN: PromptItem[] = [
  { id: "1", label: "Commit changes", content: "Commit changes" },
  { id: "2", label: "Commit and push", content: "Commit and push" },
  { id: "3", label: "Summarize current progress", content: "Summarize current progress" },
  { id: "4", label: "Check and fix issues", content: "Check and fix issues" },
  { id: "5", label: "Update wiki", content: "Update wiki" },
];

export function isChineseLocale(locale?: string): boolean {
  return Boolean(locale && locale.toLowerCase().startsWith("zh"));
}

export function getDefaultPromptItems(locale?: string): PromptItem[] {
  return (isChineseLocale(locale) ? DEFAULT_QUICK_PROMPTS_ZH : DEFAULT_QUICK_PROMPTS_EN).map(
    (item) => ({ ...item }),
  );
}

export function parseLegacyPromptsText(raw: string | undefined, locale?: string): PromptItem[] {
  if (!raw?.trim()) return getDefaultPromptItems(locale);
  const lines = raw
    .split(/[\n,，]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s !== "@history");

  const items: PromptItem[] = [];
  lines.forEach((line, idx) => {
    const hidden = line.startsWith("#") || line.startsWith("//");
    const clean = hidden ? line.replace(/^(#|\/\/)\s*/, "").trim() : line;
    if (!clean || clean === "@history") return;
    const pipeMatch = clean.match(/[|｜]/);
    if (pipeMatch && pipeMatch.index !== undefined && pipeMatch.index > 0) {
      const i = pipeMatch.index;
      const label = clean.slice(0, i).trim();
      const content = clean.slice(i + 1).trim();
      items.push({ id: `legacy-${idx}`, label, content: content || label, hidden });
    } else {
      items.push({ id: `legacy-${idx}`, label: clean, content: clean, hidden });
    }
  });
  return items.length > 0 ? items : getDefaultPromptItems(locale);
}

export const quickPromptsSettings = defineSettings({
  id: "quick-prompts",
  scope: "host",
  version: 1,
  schema: z.object({
    items: z.array(promptItemSchema).optional(),
    promptsText: z.string().default(""),
    modelMode: z.enum(["current", "lastUsed"]).default("current"),
    showHistoryNav: z.boolean().default(true),
  }),
});
