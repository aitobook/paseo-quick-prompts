import {
  type PluginClientContext,
  type PluginComposerPillItemProps,
  type PluginComposerPillPopoverProps,
  type PluginSurfaceProps,
  usePaseo,
  useSettings,
} from "@getpaseo/plugin/client";
import { ComposerPill } from "@getpaseo/plugin/client/ui";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import {
  DEFAULT_QUICK_PROMPTS_TEXT,
  parseQuickPrompts,
  quickPromptsSettings,
} from "./shared/prompts";

function QuickPromptsPopover({
  theme,
  agentId,
  close,
}: PluginComposerPillPopoverProps & { close?: () => void }) {
  const paseo = usePaseo();
  const settings = useSettings(quickPromptsSettings);
  const prompts = parseQuickPrompts(settings.status === "ready" ? settings.values.promptsText : undefined);
  const [sending, setSending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sendPrompt = async (text: string) => {
    if (!agentId || sending) return;
    setSending(text);
    setError(null);
    try {
      await paseo.agents.ref(agentId).send(text, { activeTurnBehavior: "queue" });
      close?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSending(null);
    }
  };

  return (
    <View style={{ padding: 12, gap: 6, minWidth: 220 }}>
      <Text
        style={{
          color: theme.colors.foregroundMuted,
          fontSize: theme.fontSize?.sm ?? 12,
          marginBottom: 4,
        }}
      >
        快捷回复
      </Text>
      <ScrollView style={{ maxHeight: 280 }}>
        <View style={{ gap: 6 }}>
          {prompts.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              disabled={sending !== null}
              onPress={() => void sendPrompt(item)}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 10,
                borderRadius: 6,
                backgroundColor: theme.colors.surface1,
                opacity: sending === item ? 0.6 : 1,
              }}
            >
              <Text
                style={{
                  color: theme.colors.foreground,
                  fontSize: theme.fontSize?.base ?? 14,
                }}
                numberOfLines={1}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        disabled={sending !== null}
        onPress={() => void sendPrompt("继续")}
        style={{
          marginTop: 4,
          paddingVertical: 8,
          paddingHorizontal: 10,
          borderRadius: 6,
          backgroundColor: theme.colors.surface2,
          alignItems: "center",
          opacity: sending === "继续" ? 0.6 : 1,
        }}
      >
        <Text
          style={{
            color: theme.colors.foreground,
            fontSize: theme.fontSize?.base ?? 14,
            fontWeight: "600",
          }}
        >
          继续
        </Text>
      </Pressable>
      {error ? (
        <Text
          style={{
            color: theme.colors.statusDanger,
            fontSize: theme.fontSize?.sm ?? 12,
            marginTop: 4,
          }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function QuickPromptsPill({ openPopover }: PluginComposerPillItemProps) {
  return (
    <ComposerPill
      icon="Zap"
      label="快捷回复"
      onPress={() => openPopover(QuickPromptsPopover)}
    />
  );
}

function QuickPromptsSettingsScreen({ theme, layout }: PluginSurfaceProps) {
  const settings = useSettings(quickPromptsSettings);
  const [draft, setDraft] = useState(
    settings.status === "ready" ? settings.values.promptsText : DEFAULT_QUICK_PROMPTS_TEXT
  );
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    if (settings.status !== "ready") return;
    await settings.save({ promptsText: draft }, settings.revision);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <View
      style={{
        flex: 1,
        padding: layout.compact ? 16 : 24,
        backgroundColor: theme.colors.surface0,
        gap: 12,
      }}
    >
      <Text
        style={{
          color: theme.colors.foreground,
          fontSize: theme.fontSize?.lg ?? 18,
          fontWeight: "600",
        }}
      >
        自定义快捷回复
      </Text>
      <Text
        style={{
          color: theme.colors.foregroundMuted,
          fontSize: theme.fontSize?.sm ?? 12,
        }}
      >
        每行一条（也支持逗号分隔），最多显示 8 条；底部固定附带「继续」。
      </Text>
      <TextInput
        multiline
        value={draft}
        onChangeText={setDraft}
        style={{
          minHeight: 160,
          padding: 12,
          borderRadius: 8,
          backgroundColor: theme.colors.surface1,
          color: theme.colors.foreground,
          fontSize: theme.fontSize?.base ?? 14,
          textAlignVertical: "top",
        }}
      />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => void handleSave()}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 16,
            borderRadius: 6,
            backgroundColor: theme.colors.surface2,
          }}
        >
          <Text style={{ color: theme.colors.foreground, fontWeight: "600" }}>
            {saved ? "已保存" : "保存"}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setDraft(DEFAULT_QUICK_PROMPTS_TEXT)}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 16,
            borderRadius: 6,
            backgroundColor: theme.colors.surface1,
          }}
        >
          <Text style={{ color: theme.colors.foregroundMuted }}>恢复默认</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function contribute(client: PluginClientContext) {
  const stopPill = client.addComposerPillItem({
    id: "quick-prompts",
    title: "快捷回复",
    Component: QuickPromptsPill,
  });
  const stopSettings = client.addSettingsScreen({
    id: "quick-prompts-settings",
    title: "快捷回复",
    icon: "Zap",
    Component: QuickPromptsSettingsScreen,
  });
  return () => {
    stopSettings();
    stopPill();
  };
}
