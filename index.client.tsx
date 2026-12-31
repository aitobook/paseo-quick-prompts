import {
  type PluginClientContext,
  type PluginComposerPillItemProps,
  type PluginComposerPillPopoverProps,
  type PluginSurfaceProps,
  usePaseo,
  useSettings,
  useTranslation,
} from "@getpaseo/plugin/client";
import { ComposerPill } from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { messages } from "./client/i18n";
import {
  getDefaultPromptsText,
  parseQuickPrompts,
  quickPromptsSettings,
} from "./shared/prompts";

function QuickPromptsPopover({
  theme,
  agentId,
  close,
}: PluginComposerPillPopoverProps & { close?: () => void }) {
  const paseo = usePaseo();
  const { locale, t } = useTranslation(messages);
  const settings = useSettings(quickPromptsSettings);
  const continueLabel = t("continueLabel");
  const prompts = parseQuickPrompts(
    settings.status === "ready" ? settings.values.promptsText : undefined,
    locale,
    continueLabel,
  );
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
        {t("popoverTitle")}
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
        onPress={() => void sendPrompt(continueLabel)}
        style={{
          marginTop: 4,
          paddingVertical: 8,
          paddingHorizontal: 10,
          borderRadius: 6,
          backgroundColor: theme.colors.surface2,
          alignItems: "center",
          opacity: sending === continueLabel ? 0.6 : 1,
        }}
      >
        <Text
          style={{
            color: theme.colors.foreground,
            fontSize: theme.fontSize?.base ?? 14,
            fontWeight: "600",
          }}
        >
          {continueLabel}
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
  const { t } = useTranslation(messages);
  return (
    <ComposerPill
      icon="Zap"
      label={t("pillLabel")}
      onPress={() => openPopover(QuickPromptsPopover)}
    />
  );
}

function QuickPromptsSettingsScreen({ theme, layout }: PluginSurfaceProps) {
  const { locale, t } = useTranslation(messages);
  const settings = useSettings(quickPromptsSettings);
  const readyText = settings.status === "ready" ? settings.values.promptsText : "";
  const [draft, setDraft] = useState(readyText || getDefaultPromptsText(locale));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings.status === "ready") {
      setDraft(readyText || getDefaultPromptsText(locale));
    }
  }, [settings.status, readyText, locale]);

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
        {t("settingsTitle")}
      </Text>
      <Text
        style={{
          color: theme.colors.foregroundMuted,
          fontSize: theme.fontSize?.sm ?? 12,
        }}
      >
        {t("settingsHint")}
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
            {saved ? t("saved") : t("save")}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setDraft(getDefaultPromptsText(locale))}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 16,
            borderRadius: 6,
            backgroundColor: theme.colors.surface1,
          }}
        >
          <Text style={{ color: theme.colors.foregroundMuted }}>{t("resetDefault")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function contribute(client: PluginClientContext) {
  const stopPill = client.addComposerPillItem({
    id: "quick-prompts",
    title: messages.message("pillLabel"),
    Component: QuickPromptsPill,
  });

  const stopSettings = client.addSettingsScreen({
    id: "quick-prompts-settings",
    title: messages.message("settingsTabTitle"),
    icon: "Zap",
    Component: QuickPromptsSettingsScreen,
  });

  return () => {
    stopPill();
    stopSettings();
  };
}
