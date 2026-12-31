import {
  type PluginClientContext,
  type PluginComposerPillItemProps,
  type PluginComposerPillPopoverProps,
  type PluginSurfaceProps,
  useComposers,
  usePaseo,
  useSettings,
  useTranslation,
} from "@getpaseo/plugin/client";
import { ComposerPill } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { Pressable, Switch, Text, TextInput, View } from "react-native";
import { messages } from "./client/i18n";
import {
  getDefaultPromptsText,
  parseQuickPrompts,
  quickPromptsSettings,
} from "./shared/prompts";

const historyIndexByAgent = new Map<string, number>();
const lastUsedModelByAgent = new Map<string, string>();

function QuickPromptsPopover({
  theme,
  agentId,
  close,
  openSettings,
}: PluginComposerPillPopoverProps & { close?: () => void; openSettings?: () => void }) {
  const paseo = usePaseo();
  const { locale, t } = useTranslation(messages);
  const settings = useSettings(quickPromptsSettings);
  const composers = useComposers({ agentId: agentId ?? "" });
  const composer = composers[0];
  const continueLabel = t("continueLabel");
  const prompts = parseQuickPrompts(
    settings.status === "ready" ? settings.values.promptsText : undefined,
    locale,
    continueLabel,
  );
  const showHistoryNav = settings.status === "ready" ? settings.values.showHistoryNav : true;
  const [sending, setSending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(() =>
    agentId ? (historyIndexByAgent.get(agentId) ?? -1) : -1,
  );

  useEffect(() => {
    if (!agentId) return;
    let cancelled = false;
    paseo.agents
      .ref(agentId)
      .timeline.listPrompts()
      .then((res) => {
        if (cancelled) return;
        const items = (res.prompts ?? [])
          .map((p: { preview?: string }) => p.preview?.trim() ?? "")
          .filter((s: string) => s.length > 0);
        setHistory(items);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, [agentId, paseo]);

  const canHistoryUp = history.length > 0 && historyIndex < history.length - 1;
  const canHistoryDown = historyIndex >= 0;

  const handleHistoryUp = () => {
    if (!canHistoryUp || !composer) return;
    const nextIndex = historyIndex + 1;
    const text = history[history.length - 1 - nextIndex];
    if (text === undefined) return;
    setHistoryIndex(nextIndex);
    if (agentId) historyIndexByAgent.set(agentId, nextIndex);
    composer.setPrompt(text);
  };

  const handleHistoryDown = () => {
    if (!canHistoryDown || !composer) return;
    const nextIndex = historyIndex - 1;
    setHistoryIndex(nextIndex);
    if (agentId) historyIndexByAgent.set(agentId, nextIndex);
    if (nextIndex < 0) {
      composer.setPrompt("");
    } else {
      const text = history[history.length - 1 - nextIndex];
      if (text !== undefined) composer.setPrompt(text);
    }
  };

  const sendPrompt = async (text: string) => {
    if (!agentId || sending) return;
    setSending(text);
    setError(null);
    try {
      const modelMode = settings.status === "ready" ? settings.values.modelMode : "current";
      const currentModel = composer?.agent.model ?? null;
      if (modelMode === "lastUsed") {
        const lastModel = lastUsedModelByAgent.get(agentId);
        if (lastModel && lastModel !== currentModel && composer) {
          await composer.setModel(lastModel);
        }
      } else if (currentModel) {
        lastUsedModelByAgent.set(agentId, currentModel);
      }
      await paseo.agents.ref(agentId).send(text, { activeTurnBehavior: "queue" });
      if (currentModel && modelMode === "current") {
        lastUsedModelByAgent.set(agentId, currentModel);
      }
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
        {prompts.slice(0, 8).map((item) => (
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
          justifyContent: showHistoryNav ? "space-between" : "center",
          alignItems: "center",
          borderTopWidth: 1,
          borderTopColor: theme.colors.surface2,
          paddingTop: 8,
          marginTop: 4,
        }}
      >
        {showHistoryNav ? (
          <Pressable
            accessibilityRole="button"
            disabled={!canHistoryUp}
            onPress={handleHistoryUp}
            style={{ paddingVertical: 4, paddingHorizontal: 6, opacity: canHistoryUp ? 1 : 0.4 }}
          >
            <Text
              style={{
                color: canHistoryUp ? theme.colors.foreground : theme.colors.foregroundMuted,
                fontSize: theme.fontSize?.sm ?? 12,
              }}
            >
              {t("pageUp")}
            </Text>
          </Pressable>
        ) : null}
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
        {showHistoryNav ? (
          <Pressable
            accessibilityRole="button"
            disabled={!canHistoryDown}
            onPress={handleHistoryDown}
            style={{ paddingVertical: 4, paddingHorizontal: 6, opacity: canHistoryDown ? 1 : 0.4 }}
          >
            <Text
              style={{
                color: canHistoryDown ? theme.colors.foreground : theme.colors.foregroundMuted,
                fontSize: theme.fontSize?.sm ?? 12,
              }}
            >
              {t("pageDown")}
            </Text>
          </Pressable>
        ) : null}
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
  const readyModelMode = settings.status === "ready" ? settings.values.modelMode : "current";
  const readyShowHistoryNav = settings.status === "ready" ? settings.values.showHistoryNav : true;
  const readyRevision = settings.status === "ready" ? settings.revision : null;
  const [draft, setDraft] = useState(readyText || getDefaultPromptsText(locale));
  const [useLastModel, setUseLastModel] = useState(readyModelMode === "lastUsed");
  const [showHistoryNav, setShowHistoryNav] = useState(readyShowHistoryNav);
  const revisionRef = useRef<string | null>(null);

  useEffect(() => {
    if (readyRevision !== null) {
      revisionRef.current = readyRevision;
      setDraft(readyText || getDefaultPromptsText(locale));
      setUseLastModel(readyModelMode === "lastUsed");
      setShowHistoryNav(readyShowHistoryNav);
    }
  }, [readyRevision, readyText, readyModelMode, readyShowHistoryNav, locale]);

  useEffect(() => {
    if (settings.status !== "ready") return;
    const nextMode = useLastModel ? "lastUsed" : "current";
    if (
      draft === (readyText || getDefaultPromptsText(locale)) &&
      nextMode === readyModelMode &&
      showHistoryNav === readyShowHistoryNav
    ) {
      return;
    }
    const timer = setTimeout(() => {
      if (revisionRef.current !== null) {
        void settings.save(
          { promptsText: draft, modelMode: nextMode, showHistoryNav },
          revisionRef.current,
        );
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [draft, useLastModel, showHistoryNav, settings.status, readyText, readyModelMode, readyShowHistoryNav, locale]);

  const handleReset = () => {
    const def = getDefaultPromptsText(locale);
    setDraft(def);
    setUseLastModel(false);
    setShowHistoryNav(true);
    if (settings.status === "ready") {
      void settings.save(
        { promptsText: def, modelMode: "current", showHistoryNav: true },
        settings.revision,
      );
    }
  };

  return (
    <View
      style={{
        flex: 1,
        padding: layout.compact ? 16 : 24,
        backgroundColor: theme.colors.surface0,
        gap: 16,
      }}
    >
      <View style={{ gap: 6 }}>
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
      </View>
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
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingVertical: 8,
          paddingHorizontal: 12,
          borderRadius: 8,
          backgroundColor: theme.colors.surface1,
        }}
      >
        <Text style={{ color: theme.colors.foreground, fontSize: theme.fontSize?.base ?? 14 }}>
          {t("useLastModelLabel")}
        </Text>
        <Switch value={useLastModel} onValueChange={setUseLastModel} />
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingVertical: 8,
          paddingHorizontal: 12,
          borderRadius: 8,
          backgroundColor: theme.colors.surface1,
        }}
      >
        <Text style={{ color: theme.colors.foreground, fontSize: theme.fontSize?.base ?? 14 }}>
          {t("showHistoryNavLabel")}
        </Text>
        <Switch value={showHistoryNav} onValueChange={setShowHistoryNav} />
      </View>
      <View style={{ flexDirection: "row" }}>
        <Pressable
          accessibilityRole="button"
          onPress={handleReset}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 14,
            borderRadius: 6,
            backgroundColor: theme.colors.surface1,
          }}
        >
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 }}>
            {t("resetDefault")}
          </Text>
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
