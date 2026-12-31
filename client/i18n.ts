import { defineTranslations } from "@getpaseo/plugin/client";

export const messages = defineTranslations({
  resources: {
    en: {
      pillLabel: "Quick Prompts",
      popoverTitle: "Quick Prompts",
      continueLabel: "Continue",
      settingsTabTitle: "Quick Prompts",
      settingsTitle: "Custom Quick Prompts",
      settingsHint: "One per line (or comma-separated). \"Continue\" is always pinned at the bottom.",
      resetDefault: "Reset to default",
      pageUp: "↑ Up",
      pageDown: "↓ Down",
      settings: "Settings",
      useLastModelLabel: "Use last used model when sending",
    },
    "zh-CN": {
      pillLabel: "快捷回复",
      popoverTitle: "快捷回复",
      continueLabel: "继续",
      settingsTabTitle: "快捷回复",
      settingsTitle: "自定义快捷回复",
      settingsHint: "每行一条（也支持逗号分隔），底部固定附带「继续」。",
      resetDefault: "恢复默认",
      pageUp: "↑ 上翻",
      pageDown: "↓ 下翻",
      settings: "设置",
      useLastModelLabel: "发送时使用最后一次使用的模型",
    },
  },
});
