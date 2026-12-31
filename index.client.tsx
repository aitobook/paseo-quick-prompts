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
import {
  ComposerPill,
  Icon,
  ScrollView,
  SettingsCard,
  SettingsSection,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { messages } from "./client/i18n";
import {
  getDefaultPromptItems,
  parseLegacyPromptsText,
  type PromptItem,
  quickPromptsSettings,
} from "./shared/prompts";

const historyIndexByAgent = new Map<string, number>();
const lastUsedModelByAgent = new Map<string, string>();

function PromptRow({
  label,
  content,
  sending,
  disabled,
  theme,
  onPress,
}: {
  label: string;
  content: string;
  sending: boolean;
  disabled: boolean;
  theme: PluginSurfaceProps["theme"];
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const hasSubtitle = content !== label;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      android_ripple={{ color: theme.colors.surface2 }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        paddingVertical: 9,
        paddingHorizontal: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: hovered ? theme.colors.border : "transparent",
        backgroundColor: pressed ? theme.colors.surface2 : theme.colors.surface1,
        opacity: sending ? 0.7 : 1,
        transform: pressed ? [{ scale: 0.99 }] : undefined,
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text
          style={{
            color: theme.colors.foreground,
            fontSize: theme.fontSize?.base ?? 14,
            fontWeight: "500",
          }}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {label}
        </Text>
        {hasSubtitle ? (
          <Text
            style={{
              color: theme.colors.foregroundMuted,
              fontSize: theme.fontSize?.sm ?? 12,
            }}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {content}
          </Text>
        ) : null}
      </View>
      {sending ? (
        <ActivityIndicator size="small" color={theme.colors.accent} />
      ) : (
        <Icon name="CornerDownLeft" size={13} color={theme.colors.foregroundMuted} />
      )}
    </Pressable>
  );
}

function QuickPromptsPopover({
  theme,
  layout,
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
  const allItems =
    settings.status === "ready"
      ? (settings.values.items ?? parseLegacyPromptsText(settings.values.promptsText, locale))
      : getDefaultPromptItems(locale);
  const prompts = allItems.filter((item) => !item.hidden && item.label.trim().length > 0);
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

  const listContent = (
    <View style={{ gap: 6 }}>
      {prompts.slice(0, 8).map((item, idx) => (
        <PromptRow
          key={`${idx}-${item.label}`}
          label={item.label}
          content={item.content}
          sending={sending === item.content}
          disabled={sending !== null}
          theme={theme}
          onPress={() => void sendPrompt(item.content)}
        />
      ))}
    </View>
  );

  return (
    <View style={{ padding: 12, gap: 8, minWidth: 250, maxWidth: 320 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Icon name="Zap" size={14} color={theme.colors.accent} />
          <Text
            style={{
              color: theme.colors.foreground,
              fontSize: theme.fontSize?.sm ?? 12,
              fontWeight: "600",
            }}
          >
            {t("popoverTitle")}
          </Text>
          {historyIndex >= 0 && history.length > 0 ? (
            <View
              style={{
                backgroundColor: theme.colors.surface2,
                borderRadius: 999,
                paddingHorizontal: 6,
                paddingVertical: 1,
              }}
            >
              <Text
                style={{
                  color: theme.colors.foregroundMuted,
                  fontSize: (theme.fontSize?.sm ?? 12) - 1,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {historyIndex + 1}/{history.length}
              </Text>
            </View>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("settings")}
          onPress={() => {
            close?.();
            openSettings?.();
          }}
          style={({ pressed }) => ({
            width: 28,
            height: 28,
            borderRadius: 8,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? theme.colors.surface2 : "transparent",
          })}
        >
          <Icon name="Settings" size={15} color={theme.colors.foregroundMuted} />
        </Pressable>
      </View>

      {layout.compact ? (
        <ScrollView style={{ maxHeight: 260 }}>{listContent}</ScrollView>
      ) : (
        listContent
      )}

      {showHistoryNav ? (
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            borderTopWidth: 1,
            borderTopColor: theme.colors.border,
            paddingTop: 6,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canHistoryUp }}
            disabled={!canHistoryUp}
            hitSlop={8}
            onPress={handleHistoryUp}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingVertical: 6,
              paddingHorizontal: 10,
              borderRadius: 8,
              backgroundColor: pressed && canHistoryUp ? theme.colors.surface2 : "transparent",
              opacity: canHistoryUp ? 1 : 0.4,
            })}
          >
            <Icon
              name="ArrowUp"
              size={13}
              color={canHistoryUp ? theme.colors.foreground : theme.colors.foregroundMuted}
            />
            <Text
              style={{
                color: canHistoryUp ? theme.colors.foreground : theme.colors.foregroundMuted,
                fontSize: theme.fontSize?.sm ?? 12,
                fontWeight: "500",
              }}
            >
              {t("pageUp")}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canHistoryDown }}
            disabled={!canHistoryDown}
            hitSlop={8}
            onPress={handleHistoryDown}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingVertical: 6,
              paddingHorizontal: 10,
              borderRadius: 8,
              backgroundColor: pressed && canHistoryDown ? theme.colors.surface2 : "transparent",
              opacity: canHistoryDown ? 1 : 0.4,
            })}
          >
            <Icon
              name="ArrowDown"
              size={13}
              color={canHistoryDown ? theme.colors.foreground : theme.colors.foregroundMuted}
            />
            <Text
              style={{
                color: canHistoryDown ? theme.colors.foreground : theme.colors.foregroundMuted,
                fontSize: theme.fontSize?.sm ?? 12,
                fontWeight: "500",
              }}
            >
              {t("pageDown")}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy: sending === continueLabel, disabled: sending !== null }}
        disabled={sending !== null}
        onPress={() => void sendPrompt(continueLabel)}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderRadius: 10,
          backgroundColor: theme.colors.accent,
          opacity: pressed || sending === continueLabel ? 0.85 : 1,
        })}
      >
        {sending === continueLabel ? (
          <ActivityIndicator size="small" color={theme.colors.accentForeground} />
        ) : (
          <Icon name="Play" size={14} color={theme.colors.accentForeground} />
        )}
        <Text
          style={{
            color: theme.colors.accentForeground,
            fontSize: theme.fontSize?.base ?? 14,
            fontWeight: "600",
          }}
        >
          {continueLabel}
        </Text>
      </Pressable>

      {error ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            padding: 8,
            borderRadius: 8,
            borderLeftWidth: 2,
            borderLeftColor: theme.colors.statusDanger,
            backgroundColor: theme.colors.surface1,
          }}
        >
          <Icon name="AlertCircle" size={14} color={theme.colors.statusDanger} />
          <Text
            style={{
              flex: 1,
              color: theme.colors.statusDanger,
              fontSize: theme.fontSize?.sm ?? 12,
            }}
          >
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function QuickPromptsSettingsScreen({ theme, layout }: PluginSurfaceProps) {
  const { locale, t } = useTranslation(messages);
  const settings = useSettings(quickPromptsSettings);
  const readyItems =
    settings.status === "ready"
      ? (settings.values.items ?? parseLegacyPromptsText(settings.values.promptsText, locale))
      : getDefaultPromptItems(locale);
  const readyModelMode = settings.status === "ready" ? settings.values.modelMode : "current";
  const readyShowHistoryNav = settings.status === "ready" ? settings.values.showHistoryNav : true;
  const readyRevision = settings.status === "ready" ? settings.revision : null;

  const [items, setItems] = useState<PromptItem[]>(readyItems);
  const [useLastModel, setUseLastModel] = useState(readyModelMode === "lastUsed");
  const [showHistoryNav, setShowHistoryNav] = useState(readyShowHistoryNav);
  const [justSaved, setJustSaved] = useState(false);
  const revisionRef = useRef<string | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (readyRevision !== null && !initializedRef.current) {
      initializedRef.current = true;
      revisionRef.current = readyRevision;
      setItems(readyItems);
      setUseLastModel(readyModelMode === "lastUsed");
      setShowHistoryNav(readyShowHistoryNav);
    } else if (readyRevision !== null) {
      revisionRef.current = readyRevision;
    }
  }, [readyRevision]);

  const persist = (nextItems: PromptItem[], nextLastModel: boolean, nextShowHistory: boolean) => {
    if (revisionRef.current === null) return;
    void settings
      .save(
        {
          items: nextItems,
          promptsText: "",
          modelMode: nextLastModel ? "lastUsed" : "current",
          showHistoryNav: nextShowHistory,
        },
        revisionRef.current,
      )
      .then((ok) => {
        if (ok) {
          setJustSaved(true);
          setTimeout(() => setJustSaved(false), 1200);
        }
      });
  };

  useEffect(() => {
    if (!initializedRef.current) return;
    const timer = setTimeout(() => {
      persist(items, useLastModel, showHistoryNav);
    }, 400);
    return () => clearTimeout(timer);
  }, [items, useLastModel, showHistoryNav]);

  const updateItem = (id: string, patch: Partial<PromptItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: `item-${Date.now()}-${prev.length}`, label: "", content: "" },
    ]);
  };

  const handleReset = () => {
    const def = getDefaultPromptItems(locale);
    setItems(def);
    setUseLastModel(false);
    setShowHistoryNav(true);
    persist(def, false, true);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.surface0 }}
      contentContainerStyle={{ padding: layout.compact ? 16 : 24, gap: 20 }}
    >
      <SettingsSection
        title={t("settingsTitle")}
        trailing={
          justSaved ? (
            <Text style={{ color: theme.colors.statusSuccess, fontSize: theme.fontSize?.sm ?? 12 }}>
              {t("savedHint")}
            </Text>
          ) : undefined
        }
      >
        <Text
          style={{
            color: theme.colors.foregroundMuted,
            fontSize: theme.fontSize?.sm ?? 12,
            marginBottom: 10,
          }}
        >
          {t("settingsHint")}
        </Text>
        <View style={{ gap: 10 }}>
          {items.map((item, idx) => (
            <View
              key={item.id}
              style={{
                backgroundColor: theme.colors.surface1,
                borderWidth: 1,
                borderColor: theme.colors.border,
                borderRadius: 12,
                padding: 12,
                gap: 8,
                opacity: item.hidden ? 0.55 : 1,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <TextInput
                  value={item.label}
                  onChangeText={(text) => updateItem(item.id, { label: text })}
                  placeholder={t("titlePlaceholder")}
                  placeholderTextColor={theme.colors.foregroundMuted}
                  style={{
                    flex: 1,
                    color: theme.colors.foreground,
                    fontSize: theme.fontSize?.base ?? 14,
                    fontWeight: "600",
                    paddingVertical: 4,
                    paddingHorizontal: 6,
                    backgroundColor: theme.colors.surface0,
                    borderRadius: 6,
                  }}
                />
                <Pressable
                  accessibilityRole="button"
                  disabled={idx === 0}
                  onPress={() => moveItem(idx, -1)}
                  style={{ padding: 6, opacity: idx === 0 ? 0.3 : 1 }}
                >
                  <Icon name="ArrowUp" size={14} color={theme.colors.foregroundMuted} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={idx === items.length - 1}
                  onPress={() => moveItem(idx, 1)}
                  style={{ padding: 6, opacity: idx === items.length - 1 ? 0.3 : 1 }}
                >
                  <Icon name="ArrowDown" size={14} color={theme.colors.foregroundMuted} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => updateItem(item.id, { hidden: !item.hidden })}
                  style={{ padding: 6 }}
                >
                  <Icon
                    name={item.hidden ? "EyeOff" : "Eye"}
                    size={14}
                    color={theme.colors.foregroundMuted}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => removeItem(item.id)}
                  style={{ padding: 6 }}
                >
                  <Icon name="Trash2" size={14} color={theme.colors.statusDanger} />
                </Pressable>
              </View>
              <TextInput
                multiline
                value={item.content === item.label ? "" : item.content}
                onChangeText={(text) => updateItem(item.id, { content: text || item.label })}
                placeholder={t("contentPlaceholder")}
                placeholderTextColor={theme.colors.foregroundMuted}
                style={{
                  minHeight: 56,
                  maxHeight: 160,
                  padding: 8,
                  borderRadius: 8,
                  backgroundColor: theme.colors.surface0,
                  color: theme.colors.foreground,
                  fontSize: theme.fontSize?.sm ?? 12,
                  textAlignVertical: "top",
                }}
              />
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={addItem}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              paddingVertical: 10,
              borderRadius: 10,
              borderWidth: 1,
              borderStyle: "dashed",
              borderColor: theme.colors.border,
              backgroundColor: pressed ? theme.colors.surface1 : "transparent",
            })}
          >
            <Icon name="Plus" size={15} color={theme.colors.accent} />
            <Text
              style={{
                color: theme.colors.accent,
                fontSize: theme.fontSize?.base ?? 14,
                fontWeight: "500",
              }}
            >
              {t("addPrompt")}
            </Text>
          </Pressable>
        </View>
      </SettingsSection>

      <SettingsSection title={t("behaviorSectionTitle")}>
        <SettingsCard>
          <SettingsSwitch
            label={t("useLastModelLabel")}
            value={useLastModel}
            onValueChange={setUseLastModel}
          />
          <SettingsSwitch
            label={t("showHistoryNavLabel")}
            value={showHistoryNav}
            onValueChange={setShowHistoryNav}
          />
        </SettingsCard>
      </SettingsSection>

      <View style={{ flexDirection: "row" }}>
        <Pressable
          accessibilityRole="button"
          onPress={handleReset}
          style={({ pressed }) => ({
            paddingVertical: 8,
            paddingHorizontal: 14,
            borderRadius: 8,
            backgroundColor: pressed ? theme.colors.surface2 : theme.colors.surface1,
          })}
        >
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 }}>
            {t("resetDefault")}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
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
