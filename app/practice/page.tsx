"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Info,
  Mic,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from "lucide-react";
import { Image as ImageIcon, Type as TypeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  CONVERSATION_MODES,
  followUpFor,
  part2Cues,
  type ConversationMode,
} from "@/lib/conversation";
import { computeScore, type ScoreResult } from "@/lib/scoring";
import { StickFigureScene } from "@/components/stick-figure-scene";
import { getTopic, topics } from "@/lib/topics";
import { insertPracticeSession } from "@/lib/supabase";

type Phase = "idle" | "recording" | "review";

// Minimal typings for the Web Speech API which TypeScript's DOM lib omits.
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    item(index: number): { isFinal: boolean; 0: { transcript: string } };
    [index: number]: { isFinal: boolean; 0: { transcript: string } };
  };
}

type RecognitionCtor = (new () => SpeechRecognitionLike) | undefined;

function getRecognitionCtor(): RecognitionCtor {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, unknown>;
  return (
    (w.SpeechRecognition as RecognitionCtor) ??
    (w.webkitSpeechRecognition as RecognitionCtor)
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
      <PracticeInner />
    </Suspense>
  );
}

function PracticeInner() {
  const searchParams = useSearchParams();

  const [topicId, setTopicId] = useState(() => {
    const fromUrl = searchParams.get("topic");
    return topics.some((t) => t.id === fromUrl) ? fromUrl! : topics[0].id;
  });
  const [promptIndex, setPromptIndex] = useState(0);
  const topic = useMemo(() => getTopic(topicId), [topicId]);
  const prompt = topic.prompts[promptIndex];
  const cues = useMemo(() => part2Cues(prompt), [prompt]);

  const [phase, setPhase] = useState<Phase>("idle");
  const [mode, setMode] = useState<ConversationMode>("turn");
  const [asked, setAsked] = useState(prompt.question);
  const [exchange, setExchange] = useState<{ question: string; answer: string }[]>([]);
  const [queuedFollowUp, setQueuedFollowUp] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [supported, setSupported] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [showSimulation, setShowSimulation] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTranscriptRef = useRef("");
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopRecordingRef = useRef<(() => void) | null>(null);
  const askedRef = useRef(prompt.question);
  const modeRef = useRef<ConversationMode>(mode);
  const phaseRef = useRef<Phase>("idle");
  const resetLock = useRef(false);
  const finalizingRef = useRef(false);
  modeRef.current = mode;

  useEffect(() => {
    setSupported(getRecognitionCtor() !== undefined);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recognitionRef.current?.stop();
    };
  }, []);

  const saveSession = useCallback(
    async (
      finalTranscript: string,
      duration: number,
      scoreResult: ScoreResult,
      askedPrompt: string
    ) => {
      if (finalTranscript.trim().length === 0) return;
      setSaving(true);
      setSaveError(false);
      try {
        const ok = await insertPracticeSession({
          topic: `Unit ${topic.unit}: ${topic.name}`,
          prompt: askedPrompt || prompt.question,
          transcript: finalTranscript,
          score: scoreResult.score,
          fluency_wpm: scoreResult.wpm,
          word_count: scoreResult.wordCount,
          filler_count: scoreResult.fillerCount,
          duration_seconds: Math.round(duration),
          conversation_mode: scoreResult.conversationMode ?? "turn",
        });
        if (!ok) setSaveError(true);
      } catch {
        setSaveError(true);
      } finally {
        setSaving(false);
      }
    },
    [topic, prompt.question]
  );

  const stopRecording = useCallback(() => {
    if (resetLock.current || finalizingRef.current) return;
    finalizingRef.current = true;
    recognitionRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    const duration = (Date.now() - startedAtRef.current) / 1000;
    setElapsed(duration);
    const finalTranscript = finalTranscriptRef.current.trim();
    const activeMode = modeRef.current;
    const askedPrompt = askedRef.current || prompt.question;
    const scoreResult = computeScore(
      finalTranscript,
      duration,
      prompt,
      activeMode,
      askedPrompt
    );
    setResult(scoreResult);
    phaseRef.current = "review";
    setPhase("review");
    setQueuedFollowUp(
      activeMode === "turn" && finalTranscript
        ? followUpFor(prompt, finalTranscript)
        : null
    );
    saveSession(finalTranscript, duration, scoreResult, askedPrompt);
  }, [prompt, saveSession]);

  useEffect(() => {
    stopRecordingRef.current = () => {
      if (phaseRef.current === "recording") stopRecording();
    };
  }, [stopRecording]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const startRecording = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      return;
    }
    finalizingRef.current = false;
    resetLock.current = false;
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    finalTranscriptRef.current = "";
    setTranscript("");
    setResult(null);
    setElapsed(0);

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0].transcript;
        if (res.isFinal) {
          finalTranscriptRef.current += text;
        } else {
          interim += text;
        }
      }
      setTranscript(finalTranscriptRef.current + interim);
    };
    recognition.onerror = (event) => {
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        setSupported(false);
      }
    };
    recognition.onend = () => {
      // Ignore a late end event from a recognizer we already replaced.
      if (recognitionRef.current !== recognition) return;
      if (stopRecordingRef.current) stopRecordingRef.current();
    };

    recognitionRef.current = recognition;
    startedAtRef.current = Date.now();
    phaseRef.current = "recording";
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      phaseRef.current = "idle";
      return;
    }
    if (phaseRef.current !== "recording") return;
    setPhase("recording");
    timerRef.current = setInterval(
      () => setElapsed((Date.now() - startedAtRef.current) / 1000),
      200
    );
  }, []);

  const tryAgain = useCallback(() => {
    resetLock.current = true;
    finalizingRef.current = true;
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    setQueuedFollowUp(null);
    phaseRef.current = "idle";
    setPhase("idle");
    setTranscript("");
    setResult(null);
    setElapsed(0);
    finalTranscriptRef.current = "";
    window.setTimeout(() => {
      resetLock.current = false;
      finalizingRef.current = false;
    }, 80);
  }, []);

  const resetKey = `${topicId}|${promptIndex}|${mode}`;
  const resetKeyRef = useRef(resetKey);
  useEffect(() => {
    if (resetKeyRef.current === resetKey) return;
    resetKeyRef.current = resetKey;
    resetLock.current = true;
    finalizingRef.current = true;
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    askedRef.current = prompt.question;
    setAsked(prompt.question);
    setExchange([]);
    setQueuedFollowUp(null);
    phaseRef.current = "idle";
    setPhase("idle");
    setTranscript("");
    setResult(null);
    setElapsed(0);
    finalTranscriptRef.current = "";
    const timer = window.setTimeout(() => {
      resetLock.current = false;
      finalizingRef.current = false;
    }, 80);
    return () => window.clearTimeout(timer);
  }, [resetKey, prompt.question]);

  const handleMic = useCallback(() => {
    if (phaseRef.current === "recording") {
      stopRecording();
      return;
    }
    if (
      phaseRef.current === "review" &&
      modeRef.current === "turn" &&
      queuedFollowUp
    ) {
      const answer = (finalTranscriptRef.current || transcript).trim();
      if (answer) {
        const question = askedRef.current;
        setExchange((prev) => [...prev, { question, answer }]);
      }
      askedRef.current = queuedFollowUp;
      setAsked(queuedFollowUp);
      setQueuedFollowUp(null);
    }
    startRecording();
  }, [queuedFollowUp, startRecording, stopRecording, transcript]);

  const nextTopic = useCallback(() => {
    setTopicId((prev) => {
      const idx = topics.findIndex((t) => t.id === prev);
      return topics[(idx + 1) % topics.length].id;
    });
    setPromptIndex(0);
  }, []);

  const switchTopic = useCallback((id: string) => {
    setTopicId(id);
    setPromptIndex(0);
  }, []);

  const nextPrompt = useCallback(() => {
    setPromptIndex((i) => (i + 1) % topic.prompts.length);
  }, [topic.prompts.length]);

  const spokenPrompt =
    phase === "review" && mode === "turn" && queuedFollowUp
      ? queuedFollowUp
      : mode === "turn"
        ? asked || prompt.question
        : prompt.question;

  const replayPrompt = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spokenPrompt);
      utterance.lang = "en-US";
      utterance.onend = () => setPlaying(false);
      utterance.onerror = () => setPlaying(false);
      setPlaying(true);
      window.speechSynthesis.speak(utterance);
    }
  }, [spokenPrompt]);

  const replayRecording = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(transcript);
      utterance.lang = "en-US";
      utterance.onend = () => setPlaying(false);
      utterance.onerror = () => setPlaying(false);
      setPlaying(true);
      window.speechSynthesis.speak(utterance);
    }
  }, [transcript]);

  const maxDuration = mode === "part2" ? 120 : mode === "step" ? 25 : 45;
  const recordingProgress = Math.min((elapsed / maxDuration) * 100, 100);
  const modeInfo =
    CONVERSATION_MODES.find((item) => item.id === mode) ?? CONVERSATION_MODES[0];
  const activeQuestion = mode === "turn" ? asked || prompt.question : prompt.question;

  return (
    <div className="flex flex-col lg:h-[calc(100dvh-8rem)] lg:overflow-hidden">
      {/* Compact top bar: title + unit selector + prompt */}
      <div className="shrink-0 border-b border-border/60 pb-4 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Practice speaking
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Feedback display mode"
              className="flex rounded-full border border-border/60 bg-muted/60 p-0.5"
            >
              <button
                type="button"
                onClick={() => setShowSimulation(true)}
                aria-pressed={showSimulation}
                className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                  showSimulation
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Text and Illustrate
              </button>
              <button
                type="button"
                onClick={() => setShowSimulation(false)}
                aria-pressed={!showSimulation}
                className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                  !showSimulation
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <TypeIcon className="h-3.5 w-3.5" />
                Text Only
              </button>
            </div>
            <Select
              value={topicId}
              onValueChange={switchTopic}
              disabled={phase === "recording"}
            >
              <SelectTrigger className="h-9 w-52 text-sm">
                <SelectValue placeholder="Select a unit" />
              </SelectTrigger>
              <SelectContent>
                {topics.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    Unit {t.unit}: {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              className="h-9 rounded-full"
              onClick={nextPrompt}
              disabled={phase === "recording"}
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              {mode === "step" ? "Next sentence" : "Next question"}
            </Button>
          </div>
        </div>
        <div
          role="radiogroup"
          aria-label="Conversation mode"
          className="mt-3 flex flex-wrap gap-1.5"
        >
          {CONVERSATION_MODES.map((item) => {
            const selected = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setMode(item.id)}
                disabled={phase === "recording"}
                className={`flex h-9 max-w-full items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  selected
                    ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                    : "border-border/60 bg-muted/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`hidden font-normal sm:inline ${
                    selected ? "text-white/80" : ""
                  }`}
                >
                  {item.hint}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {modeInfo.description}
        </p>
        <div className="mt-2.5 rounded-xl bg-muted/60 px-4 py-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-snug text-foreground">
                <span className="mr-2 rounded-full bg-teal-600/10 px-2 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-400/10 dark:text-teal-300">
                  {mode === "part2"
                    ? "Topic card"
                    : mode === "turn" && activeQuestion !== prompt.question
                      ? "Follow-up"
                      : `Q${promptIndex + 1}/${topic.prompts.length}`}
                </span>
                {activeQuestion}
              </p>
              {mode === "step" ? (
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Answer in one sentence, then stop. The next question stays
                  here until this turn is finished.
                </p>
              ) : null}
              {mode === "part2" ? (
                <div className="mt-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                    Cue points
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs leading-relaxed text-foreground">
                    {cues.map((cue) => (
                      <li key={cue}>{cue}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {mode === "turn" && phase === "review" && queuedFollowUp ? (
                <p className="mt-2 rounded-lg bg-background/80 px-2.5 py-1.5 text-xs leading-relaxed text-foreground">
                  <span className="mr-1.5 rounded-full bg-teal-600/10 px-2 py-0.5 font-semibold text-teal-700 dark:text-teal-300">
                    Follow-up
                  </span>
                  {queuedFollowUp}
                </p>
              ) : null}
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Listen to the prompt"
              onClick={replayPrompt}
              className="h-8 w-8 shrink-0 rounded-full"
            >
              <Volume2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="mt-2 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
          {prompt.keyPhrases.map((phrase) => (
            <Badge
              key={phrase}
              variant="outline"
              className="shrink-0 whitespace-nowrap rounded-full border-teal-600/30 text-[11px] text-teal-700 dark:border-teal-400/30 dark:text-teal-300"
            >
              {phrase}
            </Badge>
          ))}
        </div>
      </div>

      {!supported && (
        <div className="mt-3 flex shrink-0 items-start gap-2 rounded-xl border border-amber-600/30 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Live speech recognition is not available in this browser. It works
          best in Chrome or Edge.
        </div>
      )}

      {/* Single-screen workspace on desktop; vertical flow on mobile */}
      <div
        className={`grid grid-cols-1 gap-4 py-4 lg:min-h-0 lg:flex-1 ${
          showSimulation
            ? "lg:grid-cols-[5fr_4fr] lg:grid-rows-[auto_minmax(0,1fr)]"
            : ""
        }`}
      >
        {/* Record controls: pinned near the thumb on mobile, top-left on desktop */}
        <Card className="sticky bottom-2 z-10 order-3 shrink-0 border-border/60 shadow-lg lg:static lg:z-auto lg:col-start-1 lg:row-start-1 lg:shadow-sm">
          <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  aria-label={
                    phase === "recording" ? "Stop recording" : "Start recording"
                  }
                  onClick={handleMic}
                  disabled={!supported}
                  className={`relative flex h-16 w-16 items-center justify-center rounded-full text-white shadow-md transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/40 disabled:cursor-not-allowed disabled:opacity-50 ${
                    phase === "recording"
                      ? "bg-gradient-to-br from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700"
                      : "bg-gradient-to-br from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700"
                  }`}
                >
                  {phase === "recording" && (
                    <span className="absolute inset-0 animate-ping rounded-full bg-rose-500/30" />
                  )}
                  {phase === "recording" ? (
                    <Square className="h-6 w-6" />
                  ) : (
                    <Mic className="h-7 w-7" />
                  )}
                </button>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {phase === "recording"
                      ? "Recording…"
                      : phase === "review"
                        ? mode === "turn" && queuedFollowUp
                          ? "Follow-up ready"
                          : "Recording finished"
                        : mode === "step"
                          ? "Record one sentence"
                          : mode === "part2"
                            ? "Record your talk"
                            : "Record your answer"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {phase === "recording"
                      ? `${Math.floor(elapsed / 60)}:${String(
                          Math.floor(elapsed % 60)
                        ).padStart(2, "0")} — tap the red button to stop`
                      : phase === "review" && mode === "turn" && queuedFollowUp
                        ? "Tap the microphone for the follow-up, or Try again to redo this turn."
                        : mode === "step"
                          ? "Say one sentence, then stop. Next sentence waits until you finish."
                          : mode === "part2"
                            ? "Speak for about one to two minutes, then stop for a summary."
                            : "Tap the microphone and answer in your own words."}
                  </p>
                  <Progress
                    value={
                      phase === "recording" ? recordingProgress : result ? 100 : 0
                    }
                    className="mt-2 h-1.5 w-40 [&>div]:bg-teal-600"
                  />
                </div>
              </div>
              <div className="flex gap-2 sm:flex-col">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-full text-xs lg:h-8"
                  onClick={replayRecording}
                  disabled={phase !== "review" || !transcript || playing}
                >
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  Play back
                </Button>
                {phase === "review" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-full text-xs lg:h-8"
                    onClick={tryAgain}
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    Try again
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>

        <div className="order-2 flex min-h-0 flex-col gap-4 lg:col-start-1 lg:row-start-2">
          <Card className="flex h-64 flex-col border-border/60 sm:h-72 lg:h-auto lg:min-h-0 lg:flex-1">
            <CardHeader className="pb-2 pt-4">
              <CardTitle className="text-sm">Transcript</CardTitle>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col pb-4">
              {mode === "turn" && exchange.length > 0 ? (
                <div className="mb-2 max-h-24 space-y-1 overflow-y-auto text-xs leading-relaxed text-muted-foreground">
                  {exchange.slice(-2).map((turn, index) => (
                    <div key={`${turn.question}-${index}`}>
                      <p className="line-clamp-1">
                        <span className="font-medium text-teal-700 dark:text-teal-300">
                          Q:{" "}
                        </span>
                        {turn.question}
                      </p>
                      <p className="line-clamp-2">
                        <span className="font-medium text-foreground">You: </span>
                        {turn.answer}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
              {transcript ? (
                <p className="min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl bg-muted/50 p-3 text-sm leading-relaxed text-foreground">
                  {transcript}
                </p>
              ) : (
                <p className="min-h-0 flex-1 rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground">
                  Your spoken words will appear here in real time while you
                  record.
                </p>
              )}
            </CardContent>
          </Card>

          {phase === "review" && result && (
            <Card className="shrink-0 border-border/60">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-full border-4 text-lg font-extrabold ${
                        result.score >= 80
                          ? "border-emerald-500 text-emerald-600 dark:text-emerald-400"
                          : result.score >= 60
                            ? "border-amber-500 text-amber-600 dark:text-amber-400"
                            : "border-rose-500 text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {result.score}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {result.wordCount} words · {result.wpm} wpm ·{" "}
                        {result.fillerCount} filler
                        {result.fillerCount === 1 ? "" : "s"}
                      </p>
                      {saving ? (
                        <p className="text-xs text-muted-foreground">
                          Saving to history…
                        </p>
                      ) : saveError ? (
                        <p className="text-xs text-amber-600 dark:text-amber-400">
                          Not saved — check your connection.
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Saved to your history
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="h-9 rounded-full bg-teal-600 text-xs hover:bg-teal-700"
                    onClick={nextTopic}
                  >
                    Next topic
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {(result.conversationMode ?? mode) === "part2"
                    ? "Development, coherence, and collocations"
                    : "Naturalness, context, and collocations"}
                </p>
                <ul className="space-y-1.5">
                  {result.feedback.map((item, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs leading-relaxed"
                    >
                      <span
                        className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                          item.tone === "good"
                            ? "bg-emerald-500"
                            : item.tone === "ok"
                              ? "bg-amber-500"
                              : "bg-rose-500"
                        }`}
                      />
                      <span className="text-foreground">{item.text}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Simulation stage: first on mobile, right column on desktop */}
        {showSimulation ? (
          <Card className="order-1 flex max-h-[52dvh] min-h-0 flex-col border-border/60 bg-gradient-to-br from-teal-50/60 to-emerald-50/40 dark:from-teal-950/20 dark:to-emerald-950/10 sm:max-h-[56dvh] lg:max-h-none lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <CardHeader className="pb-2 pt-4">
              <CardTitle className="text-base font-semibold">
                Mô phỏng ngữ nghĩa 2D
              </CardTitle>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col items-center justify-center pb-4">
              <StickFigureScene phase={phase} result={result} />
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
