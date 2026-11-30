import type { ConversationMode } from "./conversation";
import type { Prompt } from "./topics";

export interface FeedbackItem {
  tone: "good" | "ok" | "bad";
  text: string;
}

export interface ScoreResult {
  score: number;
  wordCount: number;
  fillerCount: number;
  wpm: number;
  feedback: FeedbackItem[];
  phrasesUsed: string[];
  phrasesMissed: string[];
  /** Present on new results. Older callers can ignore it. */
  conversationMode: ConversationMode;
  sentenceCount: number;
}

const FILLER_PATTERN =
  /\b(um+|uh+|er+|ah+|hmm+|like,|you know|kind of|sort of|i mean|basically)\b/gi;

const LINK_PATTERN =
  /\b(because|for example|for instance|however|also|first|then|finally|in addition|as a result|on the other hand|in my opinion|such as|whereas|in contrast)\b/gi;

const STOP_WORDS = new Set([
  "what",
  "which",
  "when",
  "where",
  "who",
  "whom",
  "whose",
  "why",
  "how",
  "your",
  "yours",
  "you",
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "have",
  "has",
  "does",
  "did",
  "are",
  "was",
  "were",
  "can",
  "could",
  "should",
  "would",
  "about",
  "into",
  "them",
  "they",
  "their",
  "our",
  "his",
  "her",
  "not",
  "but",
  "any",
  "some",
  "like",
  "want",
  "give",
  "tell",
  "talk",
  "describe",
  "explain",
  "share",
  "discuss",
]);

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function countSentences(transcript: string): number {
  const trimmed = transcript.trim();
  if (!trimmed) return 0;
  const marked = trimmed
    .split(/[.!?]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (marked.length > 1) return marked.length;
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  if (words > 28) return Math.max(2, Math.round(words / 18));
  return 1;
}

function contentWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOP_WORDS.has(word));
}

function contextFitScore(
  transcript: string,
  questions: string[],
  phrasesUsed: number,
  wordCount: number
): number {
  if (wordCount === 0) return 0;
  const keywords = Array.from(new Set(questions.flatMap(contentWords)));
  if (keywords.length === 0) {
    return phrasesUsed > 0 || wordCount >= 8 ? 80 : 50;
  }
  const answer = transcript.toLowerCase();
  const hits = keywords.filter((word) => answer.includes(word)).length;
  let score = 35 + (hits / keywords.length) * 50;
  if (phrasesUsed > 0) score += 20;
  if (phrasesUsed > 0 && wordCount >= 6) score = Math.max(score, 80);
  if (wordCount < 4) score = Math.min(score, 40);
  return clamp(Math.round(score), 0, 100);
}

function collocationScore(
  used: number,
  total: number,
  mode: ConversationMode
): number {
  if (total === 0) return 70;
  if (mode === "part2") return (used / total) * 100;
  if (used === 0) return 28;
  if (used === 1) return 86;
  return 100;
}

/**
 * Mode-specific criteria:
 * - turn & step: naturalness, context fit, and accurate collocations on this turn
 * - part2: idea development and coherence, plus collocations and phrasing
 *
 * `mode` defaults to turn-based so older call sites keep a safe path.
 * `focusQuestion` is the line the student was actually answering (a follow-up
 * in turn-based mode). Key phrases still come from the unit prompt.
 */
export function computeScore(
  transcript: string,
  durationSeconds: number,
  prompt: Prompt,
  mode: ConversationMode = "turn",
  focusQuestion?: string
): ScoreResult {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const fillerMatches = transcript.match(FILLER_PATTERN) ?? [];
  const fillerCount = fillerMatches.length;
  const duration = Math.max(durationSeconds, 1);
  const wpm = Math.round((wordCount / duration) * 60);
  const sentenceCount = countSentences(transcript);

  const lower = ` ${transcript.toLowerCase()} `;
  const phrasesUsed: string[] = [];
  const phrasesMissed: string[] = [];
  for (const phrase of prompt.keyPhrases) {
    if (lower.includes(phrase.toLowerCase())) {
      phrasesUsed.push(phrase);
    } else {
      phrasesMissed.push(phrase);
    }
  }

  if (wordCount === 0) {
    return {
      score: 0,
      wordCount,
      fillerCount,
      wpm: 0,
      feedback: [
        {
          tone: "bad",
          text: "No words were caught. Move closer to the microphone and answer the question.",
        },
      ],
      phrasesUsed,
      phrasesMissed: prompt.keyPhrases,
      conversationMode: mode,
      sentenceCount: 0,
    };
  }

  const phraseScore = collocationScore(
    phrasesUsed.length,
    prompt.keyPhrases.length,
    mode
  );

  if (mode === "part2") {
    return scorePart2({
      transcript,
      wordCount,
      fillerCount,
      wpm,
      sentenceCount,
      phrasesUsed,
      phrasesMissed,
      phraseScore,
    });
  }

  return scoreTurn({
    mode,
    transcript,
    wordCount,
    fillerCount,
    wpm,
    sentenceCount,
    phrasesUsed,
    phrasesMissed,
    phraseScore,
    prompt,
    focusQuestion,
  });
}

function scoreTurn(input: {
  mode: "turn" | "step";
  transcript: string;
  wordCount: number;
  fillerCount: number;
  wpm: number;
  sentenceCount: number;
  phrasesUsed: string[];
  phrasesMissed: string[];
  phraseScore: number;
  prompt: Prompt;
  focusQuestion?: string;
}): ScoreResult {
  const {
    mode,
    wordCount,
    fillerCount,
    wpm,
    sentenceCount,
    phrasesUsed,
    phrasesMissed,
    phraseScore,
    prompt,
    focusQuestion,
  } = input;

  const fillerRatio = fillerCount / Math.max(wordCount, 1);
  const fillerScore = clamp(100 - fillerRatio * 500, 0, 100);

  let lengthScore = 70;
  if (mode === "step") {
    if (wordCount >= 6 && wordCount <= 24 && sentenceCount <= 1) lengthScore = 100;
    else if (sentenceCount > 1 || wordCount > 28) lengthScore = 48;
    else if (wordCount < 4) lengthScore = 32;
    else lengthScore = 78;
  } else if (wordCount >= 10 && wordCount <= 45) {
    lengthScore = 100;
  } else if (wordCount >= 6) {
    lengthScore = 76;
  } else {
    lengthScore = 36;
  }

  let paceScore = 72;
  if (wordCount >= 6 && wpm >= 90 && wpm <= 170) paceScore = 100;
  else if (wpm < 80) paceScore = 58;
  else if (wpm > 185) paceScore = 62;

  const naturalness = Math.round(
    lengthScore * 0.4 + paceScore * 0.25 + fillerScore * 0.35
  );
  const context = contextFitScore(
    input.transcript,
    [prompt.question, focusQuestion ?? ""],
    phrasesUsed.length,
    wordCount
  );
  let score = clamp(
    Math.round(naturalness * 0.4 + context * 0.3 + phraseScore * 0.3),
    0,
    100
  );
  if (mode === "step" && sentenceCount > 1) score = Math.min(score, 62);

  const feedback: FeedbackItem[] = [];

  if (mode === "step" && sentenceCount > 1) {
    feedback.push({
      tone: "bad",
      text: "Answer in one sentence, then stop so the next question does not overlap.",
    });
  } else if (naturalness >= 80) {
    feedback.push({
      tone: "good",
      text:
        mode === "step"
          ? "Natural one-sentence turn."
          : "Natural turn — length and pace fit a conversation.",
    });
  } else if (naturalness >= 55) {
    feedback.push({
      tone: "ok",
      text: "Keep this turn short and steady, with fewer fillers.",
    });
  } else {
    feedback.push({
      tone: "bad",
      text: "Use one clear idea, a calm pace, and no filler words.",
    });
  }

  if (context >= 75) {
    feedback.push({ tone: "good", text: "It fits the question." });
  } else if (context >= 50) {
    feedback.push({
      tone: "ok",
      text: "Stay closer to what was asked.",
    });
  } else {
    feedback.push({
      tone: "bad",
      text: "Answer the question more directly.",
    });
  }

  if (phrasesUsed.length > 0) {
    feedback.push({
      tone: "good",
      text: `Accurate combination: “${phrasesUsed[0]}”.`,
    });
  } else {
    feedback.push({
      tone: "bad",
      text: `Try a set phrase such as “${phrasesMissed[0] ?? prompt.keyPhrases[0]}”.`,
    });
  }

  return {
    score,
    wordCount,
    fillerCount,
    wpm,
    feedback: feedback.slice(0, 3),
    phrasesUsed,
    phrasesMissed,
    conversationMode: mode,
    sentenceCount,
  };
}

function scorePart2(input: {
  transcript: string;
  wordCount: number;
  fillerCount: number;
  wpm: number;
  sentenceCount: number;
  phrasesUsed: string[];
  phrasesMissed: string[];
  phraseScore: number;
}): ScoreResult {
  const {
    transcript,
    wordCount,
    fillerCount,
    wpm,
    sentenceCount,
    phrasesUsed,
    phrasesMissed,
    phraseScore,
  } = input;

  let development = 32;
  if (wordCount >= 70 && sentenceCount >= 4) development = 100;
  else if (wordCount >= 40 && sentenceCount >= 3) development = 88;
  else if (wordCount >= 25) development = 64;
  else if (wordCount >= 12) development = 46;

  const linkMatches = transcript.match(LINK_PATTERN) ?? [];
  let coherence = 42;
  if (linkMatches.length >= 3) coherence = 100;
  else if (linkMatches.length === 2) coherence = 86;
  else if (linkMatches.length === 1) coherence = 70;
  else if (sentenceCount >= 3) coherence = 56;

  const developmentCoherence = development * 0.6 + coherence * 0.4;

  let fluency = 74;
  if (wordCount >= 20 && wpm >= 95 && wpm <= 170 && fillerCount <= 2) fluency = 100;
  else if (fillerCount >= 4 || wpm > 190 || wpm < 80) fluency = 48;

  const score = clamp(
    Math.round(developmentCoherence * 0.5 + phraseScore * 0.35 + fluency * 0.15),
    0,
    100
  );

  const feedback: FeedbackItem[] = [];

  if (development >= 85) {
    feedback.push({
      tone: "good",
      text: `Development: ${wordCount} words across ${sentenceCount} sentences, with room for the main idea.`,
    });
  } else if (development >= 60) {
    feedback.push({
      tone: "ok",
      text: `Development: add one more example so the talk feels complete (${wordCount} words).`,
    });
  } else {
    feedback.push({
      tone: "bad",
      text: `Development: the talk is thin (${wordCount} words). Add a reason and an example.`,
    });
  }

  if (linkMatches.length >= 2) {
    const shown = Array.from(new Set(linkMatches.map((item) => item.toLowerCase()))).slice(0, 2);
    feedback.push({
      tone: "good",
      text: `Coherence: ideas connect with “${shown.join("” and “")}”.`,
    });
  } else if (linkMatches.length === 1) {
    feedback.push({
      tone: "ok",
      text: `Coherence: “${linkMatches[0].toLowerCase()}” helps. Add one more linker such as for example.`,
    });
  } else {
    feedback.push({
      tone: "bad",
      text: "Coherence: join the ideas with because, for example, or as a result.",
    });
  }

  if (phrasesUsed.length > 0 && phrasesMissed.length === 0) {
    feedback.push({
      tone: "good",
      text: "Collocations: the target phrases and wording fit the talk.",
    });
  } else if (phrasesUsed.length > 0) {
    feedback.push({
      tone: "ok",
      text: `Collocations: “${phrasesUsed[0]}” fits. Also try “${phrasesMissed[0]}”.`,
    });
  } else {
    feedback.push({
      tone: "bad",
      text: `Collocations: work in a phrase such as “${phrasesMissed[0]}”.`,
    });
  }

  if (fillerCount >= 3 || wpm > 180 || (wordCount >= 12 && wpm < 90)) {
    feedback.push({
      tone: fillerCount >= 3 || wpm > 180 ? "bad" : "ok",
      text:
        fillerCount >= 3
          ? `Fluency: ${fillerCount} fillers. Pause quietly instead of saying um.`
          : wpm > 180
            ? `Fluency: ${wpm} words per minute is too fast to follow.`
            : `Fluency: ${wpm} words per minute. Keep the ideas moving.`,
    });
  }

  return {
    score,
    wordCount,
    fillerCount,
    wpm,
    feedback,
    phrasesUsed,
    phrasesMissed,
    conversationMode: "part2",
    sentenceCount,
  };
}
