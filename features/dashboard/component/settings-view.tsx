"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import {
  Brain,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FolderGit2,
  GitPullRequest,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Save,
  Unplug,
  ShieldCheck,
  Sparkles,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
import { SIGN_IN_PATH } from "@/features/auth/utils";
import {
  statusBadge,
  statusButtonClass,
} from "@/features/dashboard/component/status-style";
import type { GithubInstallationStatus } from "@/features/dashboard/lib/type";
import { disconnectGithubApp } from "@/features/github/server";
import { cn } from "@/lib/utils";
import { authClient } from "@/utils/auth-client";

type SettingsViewProps = {
  user: {
    id: string;
    name: string | null;
    email: string;
    emailVerified: boolean;
    image: string | null;
  };
  installation: GithubInstallationStatus;
  installUrl: string;
  usage: {
    syncedRepos: number;
    totalPrs: number;
    reviewedPrs: number;
  };
};

function getInitials(name: string | null, email: string) {
  const source = name?.trim() || email || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

const DUMMY_AI_CONFIG_STORAGE = "chaicodereview.dummyAiConfig";
const DUMMY_API_KEY_STORAGE = "chaicodereview.dummyAiApiKey";
const DEFAULT_DUMMY_API_KEY = "sk-demo-chaicode-1234567890abcdef";

type AiProviderId = "openai" | "anthropic" | "google" | "rapidrouter";
type ThinkingPower = "low" | "medium" | "high" | "max";

type DummyAiConfig = {
  provider: AiProviderId;
  model: string;
  thinkingPower: ThinkingPower;
  apiKey: string;
};

const AI_PROVIDERS: Record<
  AiProviderId,
  {
    label: string;
    keyPlaceholder: string;
    models: Array<{ id: string; label: string; tag: string }>;
  }
> = {
  openai: {
    label: "OpenAI",
    keyPlaceholder: "sk-proj-...",
    models: [
      { id: "gpt-4.1", label: "GPT-4.1", tag: "Flagship" },
      { id: "gpt-4.1-mini", label: "GPT-4.1 Mini", tag: "Fast" },
      { id: "o4-mini", label: "o4-mini", tag: "Reasoning" },
      { id: "o3-mini", label: "o3-mini", tag: "Reasoning" },
    ],
  },
  anthropic: {
    label: "Anthropic",
    keyPlaceholder: "sk-ant-...",
    models: [
      { id: "claude-sonnet-4", label: "Claude Sonnet 4", tag: "Balanced" },
      { id: "claude-opus-4", label: "Claude Opus 4", tag: "Deep" },
      { id: "claude-3.5-haiku", label: "Claude 3.5 Haiku", tag: "Fast" },
    ],
  },
  google: {
    label: "Google Gemini",
    keyPlaceholder: "AIza...",
    models: [
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro", tag: "Deep" },
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", tag: "Fast" },
      { id: "gemma-4-31b-it:free", label: "Gemma 4 31B", tag: "Free" },
    ],
  },
  rapidrouter: {
    label: "RapidRouter",
    keyPlaceholder: "rr-...",
    models: [
      {
        id: "google/gemma-4-31b-it:free",
        label: "google/gemma-4-31b-it:free",
        tag: "Default",
      },
      {
        id: "openai/gpt-4.1-mini",
        label: "openai/gpt-4.1-mini",
        tag: "Fast",
      },
      {
        id: "anthropic/claude-sonnet-4",
        label: "anthropic/claude-sonnet-4",
        tag: "Balanced",
      },
    ],
  },
};

const THINKING_POWER_OPTIONS: Array<{
  id: ThinkingPower;
  label: string;
  description: string;
}> = [
  { id: "low", label: "Low", description: "Fastest reviews, minimal tokens" },
  {
    id: "medium",
    label: "Medium",
    description: "Balanced depth and speed",
  },
  { id: "high", label: "High", description: "Thorough bug & security checks" },
  {
    id: "max",
    label: "Max",
    description: "Deepest reasoning for large PRs",
  },
];

const DEFAULT_AI_CONFIG: DummyAiConfig = {
  provider: "rapidrouter",
  model: "google/gemma-4-31b-it:free",
  thinkingPower: "medium",
  apiKey: DEFAULT_DUMMY_API_KEY,
};

function isAiProviderId(value: unknown): value is AiProviderId {
  return (
    value === "openai" ||
    value === "anthropic" ||
    value === "google" ||
    value === "rapidrouter"
  );
}

function isThinkingPower(value: unknown): value is ThinkingPower {
  return (
    value === "low" || value === "medium" || value === "high" || value === "max"
  );
}

const themeOptions = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
] as const;

export function SettingsView({
  user,
  installation,
  installUrl,
  usage,
}: SettingsViewProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [savedAiConfig, setSavedAiConfig] =
    useState<DummyAiConfig>(DEFAULT_AI_CONFIG);
  const [aiConfig, setAiConfig] = useState<DummyAiConfig>(DEFAULT_AI_CONFIG);
  const [showApiKey, setShowApiKey] = useState(false);

  useEffect(() => {
    setMounted(true);

    const storedConfig = window.localStorage.getItem(DUMMY_AI_CONFIG_STORAGE);
    if (storedConfig) {
      try {
        const parsed = JSON.parse(storedConfig) as Partial<DummyAiConfig>;
        const provider = isAiProviderId(parsed.provider)
          ? parsed.provider
          : DEFAULT_AI_CONFIG.provider;
        const providerModels = AI_PROVIDERS[provider].models;
        const model = providerModels.some((item) => item.id === parsed.model)
          ? (parsed.model as string)
          : providerModels[0].id;
        const thinkingPower = isThinkingPower(parsed.thinkingPower)
          ? parsed.thinkingPower
          : DEFAULT_AI_CONFIG.thinkingPower;
        const apiKey =
          typeof parsed.apiKey === "string" && parsed.apiKey.trim()
            ? parsed.apiKey.trim()
            : DEFAULT_DUMMY_API_KEY;

        const hydrated: DummyAiConfig = {
          provider,
          model,
          thinkingPower,
          apiKey,
        };
        setSavedAiConfig(hydrated);
        setAiConfig(hydrated);
        return;
      } catch {
        // Ignore malformed localStorage entry and fall through
      }
    }

    const legacyKey = window.localStorage.getItem(DUMMY_API_KEY_STORAGE);
    if (legacyKey) {
      const migrated: DummyAiConfig = {
        ...DEFAULT_AI_CONFIG,
        apiKey: legacyKey,
      };
      setSavedAiConfig(migrated);
      setAiConfig(migrated);
    }
  }, []);

  const activeProvider = AI_PROVIDERS[aiConfig.provider];
  const activeThinking =
    THINKING_POWER_OPTIONS.find((item) => item.id === aiConfig.thinkingPower) ??
    THINKING_POWER_OPTIONS[1];

  const hasAiChanges =
    aiConfig.provider !== savedAiConfig.provider ||
    aiConfig.model !== savedAiConfig.model ||
    aiConfig.thinkingPower !== savedAiConfig.thinkingPower ||
    aiConfig.apiKey.trim() !== savedAiConfig.apiKey;

  function handleProviderChange(provider: AiProviderId) {
    setAiConfig((prev) => ({
      ...prev,
      provider,
      model: AI_PROVIDERS[provider].models[0].id,
    }));
  }

  function handleSaveAiConfig() {
    const trimmedKey = aiConfig.apiKey.trim();
    if (!trimmedKey) {
      toast.add({
        type: "error",
        title: "API key cannot be empty",
        description: "Enter a dummy AI API key before saving.",
      });
      return;
    }

    const nextConfig: DummyAiConfig = {
      ...aiConfig,
      apiKey: trimmedKey,
    };

    setSavedAiConfig(nextConfig);
    setAiConfig(nextConfig);
    window.localStorage.setItem(
      DUMMY_AI_CONFIG_STORAGE,
      JSON.stringify(nextConfig)
    );
    toast.add({
      type: "success",
      title: "AI configuration saved (demo)",
      description: `${AI_PROVIDERS[nextConfig.provider].label} · ${nextConfig.model} · ${nextConfig.thinkingPower} thinking`,
    });
  }

  async function handleCopyApiKey() {
    try {
      await navigator.clipboard.writeText(savedAiConfig.apiKey);
      toast.add({
        type: "success",
        title: "Copied to clipboard",
        description: "Your demo AI API key has been copied.",
      });
    } catch {
      toast.add({
        type: "error",
        title: "Copy failed",
        description: "Could not access clipboard.",
      });
    }
  }

  function handleResetAiConfig() {
    setSavedAiConfig(DEFAULT_AI_CONFIG);
    setAiConfig(DEFAULT_AI_CONFIG);
    window.localStorage.removeItem(DUMMY_AI_CONFIG_STORAGE);
    window.localStorage.removeItem(DUMMY_API_KEY_STORAGE);
    toast.add({
      type: "info",
      title: "AI settings reset",
      description: "Restored the default demo provider, model, and API key.",
    });
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push(SIGN_IN_PATH);
        },
        onError: () => {
          setIsSigningOut(false);
        },
      },
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Profile Card */}
      <Card className="border-border/70">
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserIcon className="size-4 text-blue-500" />
            <CardTitle className="text-base">Profile</CardTitle>
          </div>
          <CardDescription>
            Your account details synced from your sign-in provider.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="size-14 border border-border/70">
                {user.image ? (
                  <AvatarImage src={user.image} alt={user.name ?? user.email} />
                ) : null}
                <AvatarFallback className="text-sm font-semibold">
                  {getInitials(user.name, user.email)}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 space-y-1">
                <p className="truncate text-sm font-semibold">
                  {user.name || user.email.split("@")[0]}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {user.emailVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      <ShieldCheck className="size-3" />
                      Verified
                    </span>
                  ) : null}
                  <Badge variant="secondary" className="text-[11px]">
                    ID: {user.id.slice(0, 8)}...
                  </Badge>
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={isSigningOut}
              onClick={handleSignOut}
              className="w-fit gap-2 border-red-500/30 text-red-700 hover:bg-red-500/10 hover:text-red-700 dark:text-red-400"
            >
              <LogOut className="size-3.5" />
              {isSigningOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Appearance Card */}
      <Card className="border-border/70">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="size-4 text-purple-500" />
            <CardTitle className="text-base">Appearance</CardTitle>
          </div>
          <CardDescription>
            Choose how the dashboard looks on your device.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-3 gap-3 sm:max-w-md">
            {themeOptions.map((option) => {
              const Icon = option.icon;
              const isActive = mounted && theme === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setTheme(option.id)}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-xl border p-3 text-xs font-medium transition-all",
                    isActive
                      ? "border-blue-500/60 bg-blue-500/10 text-blue-700 shadow-xs dark:text-blue-300"
                      : "border-border/70 bg-muted/20 text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* GitHub Integration Card */}
      <Card
        className={cn(
          "border-border/70",
          installation.connected && "border-emerald-500/30"
        )}
      >
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <FolderGit2 className="size-4 text-emerald-500" />
                <CardTitle className="text-base">GitHub App</CardTitle>
              </div>
              <CardDescription className="mt-1">
                Manage the GitHub App installation used to sync code and post PR
                reviews.
              </CardDescription>
            </div>

            <span
              className={statusBadge(
                installation.connected ? "success" : "neutral"
              )}
            >
              {installation.connected ? "Connected" : "Not connected"}
            </span>
          </div>
        </CardHeader>

        <CardContent>
          {installation.connected ? (
            <div className="space-y-1 text-xs text-muted-foreground">
              <p>
                Installed for{" "}
                <strong className="text-foreground">
                  @{installation.accountLogin ?? "GitHub account"}
                </strong>
                .
              </p>
              {installation.installedAt ? (
                <p>
                  Connected{" "}
                  {formatDistanceToNow(new Date(installation.installedAt), {
                    addSuffix: true,
                  })}
                  .
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No GitHub App installation is connected to your account yet.
            </p>
          )}
        </CardContent>

        <CardFooter className="flex flex-wrap items-center gap-3">
          {installation.connected ? (
            <>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href="/dashboard/Repos" />}
              >
                Manage repositories
              </Button>

              <form action={disconnectGithubApp}>
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  className={statusButtonClass.danger}
                >
                  <Unplug className="size-3.5" />
                  Disconnect
                </Button>
              </form>
            </>
          ) : (
            <Button
              size="sm"
              nativeButton={false}
              render={
                <a
                  href={installUrl}
                  className={cn(
                    "inline-flex items-center gap-2",
                    statusButtonClass.success
                  )}
                />
              }
              className={statusButtonClass.success}
            >
              Install GitHub App
              <ExternalLink className="size-3.5" />
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* AI Configuration Card (Dummy / Demo) */}
      <Card className="border-border/70">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Brain className="size-4 text-cyan-500" />
                <CardTitle className="text-base">
                  AI Model &amp; API Configuration
                </CardTitle>
              </div>
              <CardDescription className="mt-1">
                Pick an AI provider, model, thinking power, and API key for pull
                request reviews. Local demo placeholder only — does not change
                server environment variables.
              </CardDescription>
            </div>

            <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
              Demo only
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Provider & Model */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                AI Provider
              </label>
              <Select
                value={aiConfig.provider}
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
                  {Object.entries(AI_PROVIDERS).map(([id, provider]) => (
                    <SelectItem key={id} value={id}>
                      {provider.label}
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
                value={aiConfig.model}
                onValueChange={(value) => {
                  if (typeof value === "string") {
                    setAiConfig((prev) => ({ ...prev, model: value }));
                  }
                }}
              >
                <SelectTrigger className="h-9 w-full bg-background">
                  <SelectValue placeholder="Select model" />
                </SelectTrigger>
                <SelectContent>
                  {activeProvider.models.map((model) => (
                    <SelectItem key={model.id} value={model.id}>
                      <span className="flex w-full items-center justify-between gap-3">
                        <span className="font-mono text-xs">{model.label}</span>
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {model.tag}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Thinking Power */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-foreground">
                Thinking Power (Reasoning Effort)
              </label>
              <span className="text-xs text-muted-foreground">
                {activeThinking.description}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {THINKING_POWER_OPTIONS.map((option) => {
                const isActive = aiConfig.thinkingPower === option.id;

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() =>
                      setAiConfig((prev) => ({
                        ...prev,
                        thinkingPower: option.id,
                      }))
                    }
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
            <label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <KeyRound className="size-3.5 text-muted-foreground" />
              {activeProvider.label} API Key
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Input
                  type={showApiKey ? "text" : "password"}
                  value={aiConfig.apiKey}
                  onChange={(event) =>
                    setAiConfig((prev) => ({
                      ...prev,
                      apiKey: event.target.value,
                    }))
                  }
                  placeholder={activeProvider.keyPlaceholder}
                  autoComplete="off"
                  className="pr-20 font-mono text-xs"
                  aria-label="Dummy AI API Key"
                />
                <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setShowApiKey((prev) => !prev)}
                    aria-label={showApiKey ? "Hide API key" : "Show API key"}
                  >
                    {showApiKey ? (
                      <EyeOff className="size-3.5" />
                    ) : (
                      <Eye className="size-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={handleCopyApiKey}
                    aria-label="Copy API key"
                  >
                    <Copy className="size-3.5" />
                  </Button>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                disabled={!hasAiChanges || !aiConfig.apiKey.trim()}
                onClick={handleSaveAiConfig}
                className="gap-1.5"
              >
                <Save className="size-3.5" />
                Save configuration
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3 text-xs text-muted-foreground">
            <span>
              Active:{" "}
              <strong className="font-mono text-foreground">
                {activeProvider.label} / {aiConfig.model}
              </strong>{" "}
              · {activeThinking.label} thinking (saved in{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                localStorage
              </code>
              )
            </span>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetAiConfig}
              className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3" />
              Reset default
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Plan & Usage Card */}
      <Card className="border-border/70">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-amber-500" />
                <CardTitle className="text-base">Plan &amp; Usage</CardTitle>
              </div>
              <CardDescription className="mt-1">
                Snapshot of your indexed repositories and PR reviews.
              </CardDescription>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
              Pro plan
            </span>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <FolderGit2 className="size-3.5 text-blue-500" />
                Synced repos
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {usage.syncedRepos}
              </p>
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <GitPullRequest className="size-3.5 text-purple-500" />
                Tracked PRs
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {usage.totalPrs}
              </p>
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                PRs reviewed
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {usage.reviewedPrs}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
