"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";
import {
  CalendarDays,
  Clock,
  Flame,
  Trash2,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isConversationMode, conversationModeLabel } from "@/lib/conversation";
import { supabase } from "@/lib/supabase";
import { getTopic } from "@/lib/topics";

interface SessionRow {
  id: string;
  topic: string;
  prompt: string;
  transcript: string;
  score: number;
  word_count: number | null;
  filler_count: number | null;
  duration_seconds: number | null;
  created_at: string;
  /** Null on sessions saved before conversation modes existed. */
  conversation_mode: string | null;
}

function scoreColor(score: number) {
  if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 60) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
}

function scoreBadgeClass(score: number) {
  if (score >= 80)
    return "bg-emerald-600/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300";
  if (score >= 60)
    return "bg-amber-600/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300";
  return "bg-rose-600/10 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300";
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SessionRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) {
      setError("History is unavailable because the database is not connected.");
      return;
    }
    try {
      const { data, error: err } = await supabase
        .from("practice_sessions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (err) throw err;
      setSessions(
        (data ?? []).map((row) => {
          const score = Number(row.score);
          const created = row.created_at ? new Date(row.created_at) : null;
          return {
            id: String(row.id ?? ""),
            topic: row.topic ?? "",
            prompt: row.prompt ?? "",
            transcript: row.transcript ?? "",
            score: Number.isFinite(score) ? score : 0,
            word_count: row.word_count ?? null,
            filler_count: row.filler_count ?? null,
            duration_seconds: row.duration_seconds ?? null,
            created_at:
              created && !Number.isNaN(created.getTime())
                ? created.toISOString()
                : new Date().toISOString(),
            conversation_mode: isConversationMode(row.conversation_mode)
              ? row.conversation_mode
              : null,
          };
        })
      );
    } catch {
      setError("Could not load your practice history. Please try again.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete() {
    if (!deleteTarget || !supabase) return;
    setDeleting(true);
    try {
      const { error: err } = await supabase
        .from("practice_sessions")
        .delete()
        .eq("id", deleteTarget.id);
      if (err) throw err;
      setSessions((prev) =>
        prev ? prev.filter((s) => s.id !== deleteTarget.id) : prev
      );
      setDeleteTarget(null);
    } catch {
      setError("Could not delete that session. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  const completed = sessions?.length ?? 0;
  const avgScore =
    sessions && sessions.length > 0
      ? Math.round(
          sessions.reduce((sum, s) => sum + s.score, 0) / sessions.length
        )
      : 0;
  const bestScore = sessions?.reduce((max, s) => Math.max(max, s.score), 0) ?? 0;
  const streakDays = (() => {
    if (!sessions || sessions.length === 0) return 0;
    const days = new Set(
      sessions.map((s) => format(new Date(s.created_at), "yyyy-MM-dd"))
    );
    let streak = 0;
    const cursor = new Date();
    while (days.has(format(cursor, "yyyy-MM-dd"))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  })();

  if (error) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardContent className="p-8">
          <p className="text-muted-foreground">{error}</p>
          <Button onClick={load} className="mt-4 rounded-full">
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (sessions === null) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl bg-muted" />
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Your progress
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track every practice session and watch your scores climb.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            icon: Trophy,
            label: "Sessions",
            value: String(completed),
          },
          {
            icon: TrendingUp,
            label: "Average score",
            value: avgScore > 0 ? String(avgScore) : "—",
          },
          {
            icon: Flame,
            label: "Day streak",
            value: String(streakDays),
          },
          {
            icon: CalendarDays,
            label: "Best score",
            value: bestScore > 0 ? String(bestScore) : "—",
          },
        ].map((stat) => (
          <Card key={stat.label} className="border-border/60">
            <CardContent className="p-5">
              <stat.icon className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              <p className="mt-3 text-2xl font-bold text-foreground">
                {stat.value}
              </p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {sessions.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center p-12 text-center">
            <TrendingUp className="h-10 w-10 text-muted-foreground/50" />
            <h2 className="mt-4 text-lg font-semibold text-foreground">
              No sessions yet
            </h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Complete your first speaking exercise and your history will show
              up here.
            </p>
            <Button asChild className="mt-6 rounded-full bg-teal-600 hover:bg-teal-700">
              <Link href="/practice">Start your first session</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-lg">Session history</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {sessions.map((s) => {
              const topic = getTopic(s.topic);
              return (
                <div
                  key={s.id}
                  className="rounded-2xl border border-border/60 bg-background p-4 transition-colors hover:border-teal-600/30"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="rounded-full">
                          {topic.name}
                        </Badge>
                        {s.conversation_mode ? (
                          <Badge variant="outline" className="rounded-full">
                            {conversationModeLabel(s.conversation_mode)}
                          </Badge>
                        ) : null}
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(s.created_at), {
                            addSuffix: true,
                          })}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm font-medium text-foreground">
                        {s.prompt}
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        “{s.transcript}”
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {Math.round(s.duration_seconds ?? 0)}s
                        </span>
                        <span>{s.word_count ?? 0} words</span>
                        <span>{s.filler_count ?? 0} fillers</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span
                        className={`inline-flex h-12 w-12 items-center justify-center rounded-full text-base font-bold ${scoreBadgeClass(
                          s.score
                        )}`}
                      >
                        {s.score}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Delete session"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => setDeleteTarget(s)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this session?</DialogTitle>
            <DialogDescription>
              This will permanently remove the session from your history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
