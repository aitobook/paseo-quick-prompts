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
import { Pressable, Text, TextInput, View } from "react-native";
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
  openSettings,
}: PluginComposerPillPopoverProps & { close?: () => void; openSettings?: () => void }) {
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
  const [page, setPage] = useState(0);
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(prompts.length / pageSize));
  const currentPage = Math.min(page, totalPages - 1);
  const pageItems = prompts.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const canPageUp = currentPage > 0;
  const canPageDown = currentPage < totalPages - 1;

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
      <View style={{ gap: 6 }}>
        {pageItems.map((item) => (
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
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          borderTopWidth: 1,
          borderTopColor: theme.colors.surface2,
          paddingTop: 8,
          marginTop: 4,
        }}
      >
        <Pressable
          accessibilityRole="button"
          disabled={!canPageUp}
          onPress={() => setPage((p) => Math.max(0, p - 1))}
          style={{ paddingVertical: 4, paddingHorizontal: 6, opacity: canPageUp ? 1 : 0.4 }}
        >
          <Text
            style={{
              color: canPageUp ? theme.colors.foreground : theme.colors.foregroundMuted,
              fontSize: theme.fontSize?.sm ?? 12,
            }}
          >
            {t("pageUp")}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            close?.();
            openSettings?.();
          }}
          style={{ paddingVertical: 4, paddingHorizontal: 6 }}
        >
          <Text style={{ color: theme.colors.foreground, fontSize: theme.fontSize?.sm ?? 12 }}>
            {t("settings")}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={!canPageDown}
          onPress={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          style={{ paddingVertical: 4, paddingHorizontal: 6, opacity: canPageDown ? 1 : 0.4 }}
        >
          <Text
            style={{
              color: canPageDown ? theme.colors.foreground : theme.colors.foregroundMuted,
              fontSize: theme.fontSize?.sm ?? 12,
            }}
          >
            {t("pageDown")}
          </Text>
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={sending !== null}
        onPress={() => void sendPrompt(continueLabel)}
        style={{
          marginTop: 2,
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
            color: theme.colors.accent ?? "#3b82f6",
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

export default function contribute(client: PluginClientContext) {
  function PillWithSettings(props: PluginComposerPillItemProps) {
    const { t } = useTranslation(messages);
    return (
      <ComposerPill
        icon="Zap"
        label={t("pillLabel")}
        onPress={() =>
          props.openPopover((popoverProps) => (
            <QuickPromptsPopover
              {...popoverProps}
              openSettings={() => client.openSettings("quick-prompts-settings")}
            />
          ))
        }
      />
    );
  }

  const stopPill = client.addComposerPillItem({
    id: "quick-prompts",
    title: messages.message("pillLabel"),
    Component: PillWithSettings,
  });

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
