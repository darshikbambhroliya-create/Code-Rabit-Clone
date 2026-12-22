"use client";

import { useState } from "react";
import {
  Brain,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  Save,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { statusBadge } from "@/features/dashboard/component/status-style";
import { cn } from "@/lib/utils";
import {
  removeUserAiConfigAction,
  saveUserAiConfigAction,
  testUserAiKeyAction,
} from "../actions";
import {
  AI_PROVIDERS,
  THINKING_POWER_OPTIONS,
  isAiProviderId,
  type AiProviderId,
  type PublicUserAiConfig,
  type ThinkingPower,
} from "../providers";

type Props = {
  initialConfig: PublicUserAiConfig | null;
};

export function AiConfigCard({ initialConfig }: Props) {
  const [savedConfig, setSavedConfig] = useState<PublicUserAiConfig | null>(
    initialConfig
  );
  const [provider, setProvider] = useState<AiProviderId>(
    initialConfig?.provider ?? "rapidrouter"
  );
  const [model, setModel] = useState<string>(
    initialConfig?.model ?? AI_PROVIDERS.rapidrouter.models[0].id
  );
  const [thinkingPower, setThinkingPower] = useState<ThinkingPower>(
    initialConfig?.thinkingPower ?? "medium"
  );
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [lastTestOk, setLastTestOk] = useState(false);

  const activeProvider = AI_PROVIDERS[provider];
  const activeThinking =
    THINKING_POWER_OPTIONS.find((item) => item.id === thinkingPower) ??
    THINKING_POWER_OPTIONS[1];
  const presetModels = activeProvider.models;
  const isPresetModel = presetModels.some((item) => item.id === model);

  function handleProviderChange(nextProvider: AiProviderId) {
    setProvider(nextProvider);
    setModel(AI_PROVIDERS[nextProvider].models[0].id);
    setLastTestOk(false);
  }

  async function handleTest() {
    setIsTesting(true);
    setLastTestOk(false);
    try {
      const result = await testUserAiKeyAction({
        provider,
        model,
        thinkingPower,
        apiKey: apiKey.trim() || undefined,
      });

      if (!result.ok) {
        toast.add({
          type: "error",
          title: "Connection failed",
          description: result.error,
        });
        return;
      }

      setLastTestOk(true);
      toast.add({
        type: "success",
        title: "API key works!",
        description: `${activeProvider.label} · ${model} responded "${result.reply}".`,
      });
    } finally {
      setIsTesting(false);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      const result = await saveUserAiConfigAction({
        provider,
        model,
        thinkingPower,
        apiKey: apiKey.trim() || undefined,
      });

      if (!result.ok) {
        toast.add({
          type: "error",
          title: "Could not save AI settings",
          description: result.error,
        });
        return;
      }

      setSavedConfig(result.config);
      setApiKey("");
      toast.add({
        type: "success",
        title: "AI key saved (encrypted)",
        description: `PR reviews will now use ${activeProvider.label} (${result.config.model}).`,
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRemove() {
    setIsRemoving(true);
    try {
      const result = await removeUserAiConfigAction();
      if (!result.ok) {
        toast.add({
          type: "error",
          title: "Could not remove key",
          description: result.error,
        });
        return;
      }

      setSavedConfig(null);
      setApiKey("");
      setLastTestOk(false);
      setProvider("rapidrouter");
      setModel(AI_PROVIDERS.rapidrouter.models[0].id);
      setThinkingPower("medium");
      toast.add({
        type: "info",
        title: "Removed custom API key",
        description: "Add a key again before syncing new repositories.",
      });
    } finally {
      setIsRemoving(false);
    }
  }

  const canTest =
    Boolean(model.trim()) && (Boolean(apiKey.trim()) || Boolean(savedConfig));

  const canSave = canTest;

  return (
    <Card
      className={cn(
        "border-border/70",
        savedConfig && "border-emerald-500/35"
      )}
    >
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Brain className="size-4 text-cyan-500" />
              <CardTitle className="text-base">
                Bring Your Own AI Key (BYOK)
              </CardTitle>
            </div>
            <CardDescription className="mt-1">
              Add your API key from RapidRouter, Claude, Gemini, or OpenAI to
              sync repos and run AI pull request reviews. Keys are encrypted
              with AES-256-GCM.
            </CardDescription>
          </div>

          <span className={statusBadge(savedConfig ? "success" : "warning")}>
            {savedConfig ? "BYOK active" : "Key required to sync"}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Provider & Preset Model */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              AI Provider
            </label>
            <Select
              value={provider}
              onValueChange={(value) => {
                if (isAiProviderId(value)) {
                  handleProviderChange(value);
                }
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background">
                <SelectValue placeholder="Select provider" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(AI_PROVIDERS).map(([id, meta]) => (
                  <SelectItem key={id} value={id}>
                    {meta.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Model ({activeProvider.label})
            </label>
            <Select
              value={isPresetModel ? model : "__custom__"}
              onValueChange={(value) => {
                if (typeof value === "string" && value !== "__custom__") {
                  setModel(value);
                  setLastTestOk(false);
                }
              }}
            >
              <SelectTrigger className="h-9 w-full bg-background">
                <SelectValue placeholder="Choose a model" />
              </SelectTrigger>
              <SelectContent>
                {presetModels.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    <span className="flex w-full items-center justify-between gap-3">
                      <span className="font-mono text-xs">{item.label}</span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {item.tag}
                      </span>
                    </span>
                  </SelectItem>
                ))}
                {!isPresetModel && model ? (
                  <SelectItem value="__custom__">
                    <span className="font-mono text-xs">{model}</span>
                  </SelectItem>
                ) : null}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Custom model ID override */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Or paste any exact {activeProvider.label} model ID
          </label>
          <Input
            value={model}
            onChange={(event) => {
              setModel(event.target.value);
              setLastTestOk(false);
            }}
            placeholder={presetModels[0]?.id}
            className="h-9 font-mono text-xs"
          />
        </div>

        {/* Thinking Power */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-foreground">
              Thinking Power
            </label>
            <span className="text-xs text-muted-foreground">
              {activeThinking.description}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {THINKING_POWER_OPTIONS.map((option) => {
              const isActive = thinkingPower === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setThinkingPower(option.id)}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-xs font-medium transition-all",
                    isActive
                      ? "border-cyan-500/60 bg-cyan-500/12 text-cyan-800 shadow-xs dark:text-cyan-300"
                      : "border-border/70 bg-muted/20 text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground"
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* API Key */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <KeyRound className="size-3.5 text-muted-foreground" />
              {activeProvider.label} API Key
            </label>
            <div className="flex items-center gap-3">
              {savedConfig ? (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="size-3" />
                  Saved: {savedConfig.apiKeyHint}
                </span>
              ) : null}
              <a
                href={activeProvider.docsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline dark:text-blue-400"
              >
                Get API key
                <ExternalLink className="size-2.5" />
              </a>
            </div>
          </div>

          <div className="relative">
            <Input
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(event) => {
                setApiKey(event.target.value);
                setLastTestOk(false);
              }}
              placeholder={
                savedConfig
                  ? "Leave blank to keep saved key, or paste a new key"
                  : activeProvider.keyPlaceholder
              }
              autoComplete="off"
              className="pr-10 font-mono text-xs"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? "Hide API key" : "Show API key"}
              className="absolute top-1/2 right-1.5 -translate-y-1/2"
            >
              {showKey ? (
                <EyeOff className="size-3.5" />
              ) : (
                <Eye className="size-3.5" />
              )}
            </Button>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canTest || isTesting || isSaving || isRemoving}
            onClick={handleTest}
            className="gap-1.5"
          >
            {isTesting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : lastTestOk ? (
              <CheckCircle2 className="size-3.5 text-emerald-500" />
            ) : (
              <PlugZap className="size-3.5" />
            )}
            {isTesting ? "Testing..." : lastTestOk ? "Key verified" : "Test key"}
          </Button>

          <Button
            type="button"
            size="sm"
            disabled={!canSave || isSaving || isTesting || isRemoving}
            onClick={handleSave}
            className="gap-1.5"
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {isSaving ? "Saving..." : "Save configuration"}
          </Button>
        </div>

        {savedConfig ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isRemoving || isSaving || isTesting}
            onClick={handleRemove}
            className="gap-1.5 text-xs text-red-600 hover:bg-red-500/10 hover:text-red-700 dark:text-red-400"
          >
            {isRemoving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
            Remove key
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  );
}
