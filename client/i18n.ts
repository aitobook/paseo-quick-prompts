import { defineTranslations } from "@getpaseo/plugin/client";

export const messages = defineTranslations({
  resources: {
    en: {
      pillLabel: "Quick Prompts",
      popoverTitle: "Quick Prompts",
      continueLabel: "Continue",
      settingsTabTitle: "Quick Prompts",
      settingsTitle: "Custom Quick Prompts",
      settingsHint: "One per line (or comma-separated), up to 8 items; \"Continue\" is always pinned at the bottom.",
      save: "Save",
      saved: "Saved",
      resetDefault: "Reset to default",
      pageUp: "↑ Up",
      pageDown: "↓ Down",
      settings: "Settings",
    },
    "zh-CN": {
      pillLabel: "快捷回复",
      popoverTitle: "快捷回复",
      continueLabel: "继续",
      settingsTabTitle: "快捷回复",
      settingsTitle: "自定义快捷回复",
      settingsHint: "每行一条（也支持逗号分隔），最多显示 8 条；底部固定附带「继续」。",
      save: "保存",
      saved: "已保存",
      resetDefault: "恢复默认",
      pageUp: "↑ 上翻",
      pageDown: "↓ 下翻",
      settings: "设置",
    },
  },
});
