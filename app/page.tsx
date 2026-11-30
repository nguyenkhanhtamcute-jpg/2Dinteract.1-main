"use client";

import Link from "next/link";
import { ArrowRight, Sparkles, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { topics } from "@/lib/topics";
import { useEffect, useState } from "react";

export default function HomePage() {
  const [sessions, setSessions] = useState<number | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const { supabase } = await import("@/lib/supabase");
        if (!supabase) return;
        const { count } = await supabase
          .from("practice_sessions")
          .select("id", { count: "exact", head: true });
        setSessions(count ?? 0);
      } catch {
        setSessions(null);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-teal-50 via-emerald-50 to-background px-6 py-14 text-center sm:px-12 sm:py-20 dark:from-teal-950/40 dark:via-emerald-950/20 dark:to-background">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-600/20 bg-white/70 px-3 py-1 text-xs font-medium text-teal-700 shadow-sm dark:border-teal-400/20 dark:bg-teal-950/50 dark:text-teal-300">
            <Sparkles className="h-3.5 w-3.5" />
            Improve your spoken English every day
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl">
            Speak English with{" "}
            <span className="bg-gradient-to-r from-teal-600 to-emerald-500 bg-clip-text text-transparent dark:from-teal-400 dark:to-emerald-400">
              confidence
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Answer real conversation prompts out loud, see your words appear
            live on screen, and get an instant score with personal feedback.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="h-12 w-full rounded-full bg-teal-600 px-8 text-base font-semibold text-white shadow-md transition-all hover:bg-teal-700 hover:shadow-lg sm:w-auto"
            >
              <Link href="/practice">
                Start Practicing
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 w-full rounded-full px-8 text-base font-medium sm:w-auto"
            >
              <Link href="/history">
                <TrendingUp className="mr-2 h-5 w-5" />
                View Progress
              </Link>
            </Button>
          </div>
          {sessions !== null && sessions > 0 && (
            <p className="mt-6 text-sm text-muted-foreground">
              You have completed {sessions} practice session
              {sessions === 1 ? "" : "s"} so far.
            </p>
          )}
        </div>
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Grade 11 curriculum
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Practice speaking through the Global Success units — pick one to begin.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => {
            const Icon = topic.icon;
            return (
              <Link key={topic.id} href={`/practice?topic=${topic.id}`}>
                <Card className="group h-full cursor-pointer border-border/60 transition-all hover:-translate-y-0.5 hover:border-teal-600/40 hover:shadow-lg">
                  <CardContent className="flex h-full items-start gap-4 p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600/10 text-teal-700 transition-colors group-hover:bg-teal-600 group-hover:text-white dark:bg-teal-400/10 dark:text-teal-300 dark:group-hover:bg-teal-500 dark:group-hover:text-white">
                      <Icon className="h-5.5 w-5.5" />
                    </span>
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {topic.name}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {topic.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="rounded-3xl border border-border/60 bg-card p-8 sm:p-10">
        <h2 className="text-center text-2xl font-bold tracking-tight text-foreground">
          How it works
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
          {[
            {
              step: "1",
              title: "Choose a unit",
              text: "Pick a unit from your Grade 11 textbook and a question to answer.",
            },
            {
              step: "2",
              title: "Speak out loud",
              text: "Record your answer. Your speech is transcribed live.",
            },
            {
              step: "3",
              title: "Get your score",
              text: "Receive instant feedback on length, pace and vocabulary.",
            },
          ].map((item) => (
            <div key={item.step} className="text-center">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">
                {item.step}
              </span>
              <h3 className="mt-3 font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
