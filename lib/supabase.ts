import { createClient } from "@supabase/supabase-js";
import { isConversationMode, type ConversationMode } from "./conversation";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && key);

export const supabase = isSupabaseConfigured ? createClient(url!, key!) : null;

export interface PracticeSessionInsert {
  topic: string;
  prompt: string;
  transcript: string;
  score: number;
  fluency_wpm: number;
  word_count: number;
  filler_count: number;
  duration_seconds: number;
  conversation_mode?: ConversationMode | null;
}

function missingModeColumn(error: {
  message?: string;
  code?: string;
  details?: string | null;
} | null) {
  if (!error) return false;
  const blob = `${error.code ?? ""} ${error.message ?? ""} ${error.details ?? ""}`.toLowerCase();
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    blob.includes("conversation_mode")
  );
}

/**
 * Saves a practice row. If the database has not picked up conversation_mode
 * yet, retries without that column so older projects still store the session.
 */
export async function insertPracticeSession(row: PracticeSessionInsert): Promise<boolean> {
  if (!supabase) return false;
  const score = Math.round(row.score);
  const base = {
    topic: row.topic,
    prompt: row.prompt,
    transcript: row.transcript.trim().slice(0, 4000),
    score: Math.min(100, Math.max(0, Number.isFinite(score) ? score : 0)),
    fluency_wpm: row.fluency_wpm,
    word_count: row.word_count,
    filler_count: row.filler_count,
    duration_seconds: row.duration_seconds,
  };
  const mode = isConversationMode(row.conversation_mode) ? row.conversation_mode : "turn";
  const withMode = await supabase
    .from("practice_sessions")
    .insert({ ...base, conversation_mode: mode });
  if (!withMode.error) return true;
  if (!missingModeColumn(withMode.error)) return false;
  const legacy = await supabase.from("practice_sessions").insert(base);
  return !legacy.error;
}
