"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Info, Mic, Monitor, Moon, Sun } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

function ThemeOption({
  value,
  label,
  icon: Icon,
  current,
  onSelect,
}: {
  value: string;
  label: string;
  icon: typeof Sun;
  current: string;
  onSelect: (v: string) => void;
}) {
  const active = current === value;
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={`flex flex-col items-center gap-2 rounded-2xl border p-4 transition-all ${
        active
          ? "border-teal-600 bg-teal-600/5 text-teal-700 dark:border-teal-400 dark:bg-teal-400/5 dark:text-teal-300"
          : "border-border text-muted-foreground hover:border-teal-600/40 hover:text-foreground"
      }`}
    >
      <Icon className="h-6 w-6" />
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const w = window as unknown as Record<string, unknown>;
      setSpeechSupported(
        Boolean(w.SpeechRecognition || w.webkitSpeechRecognition)
      );
    }
  }, []);

  if (!mounted) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Personalize how SpeakEase looks and works.
        </p>
      </div>

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Appearance</CardTitle>
        </CardHeader>
        <CardContent>
          <Label className="text-sm text-muted-foreground">Theme</Label>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <ThemeOption
              value="light"
              label="Light"
              icon={Sun}
              current={theme ?? "system"}
              onSelect={setTheme}
            />
            <ThemeOption
              value="dark"
              label="Dark"
              icon={Moon}
              current={theme ?? "system"}
              onSelect={setTheme}
            />
            <ThemeOption
              value="system"
              label="System"
              icon={Monitor}
              current={theme ?? "system"}
              onSelect={setTheme}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Microphone & speech</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-border/60 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600/10 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300">
                <Mic className="h-5 w-5" />
              </span>
              <div>
                <p className="font-medium text-foreground">
                  Speech recognition
                </p>
                <p className="text-sm text-muted-foreground">
                  {speechSupported
                    ? "Available in this browser."
                    : "Not supported here — use Chrome or Edge."}
                </p>
              </div>
            </div>
            <Switch checked={speechSupported} disabled aria-readonly />
          </div>
          <div className="flex items-start gap-2.5 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            Your browser will ask for microphone permission the first time you
            record. Speech is transcribed by your browser and only your final
            transcript is saved to your history.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
