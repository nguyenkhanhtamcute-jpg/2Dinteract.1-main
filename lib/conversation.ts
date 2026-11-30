import type { Prompt } from "./topics";

export type ConversationMode = "turn" | "step" | "part2";

export const CONVERSATION_MODES: {
  id: ConversationMode;
  label: string;
  hint: string;
  description: string;
}[] = [
  {
    id: "turn",
    label: "Luân phiên",
    hint: "Turn-based",
    description:
      "Back-and-forth. Answer, then respond to a short follow-up based on what you said.",
  },
  {
    id: "step",
    label: "Phát từng câu",
    hint: "One-by-one",
    description:
      "One question at a time. Answer in a single sentence, then stop before the next question.",
  },
  {
    id: "part2",
    label: "Speaking Part 2",
    hint: "Topic card",
    description:
      "Read the topic card and cue points, speak a longer answer, then get a structured summary.",
  },
];

export function isConversationMode(value: unknown): value is ConversationMode {
  return value === "turn" || value === "step" || value === "part2";
}

/** Unknown or missing history values fall back to turn-based. */
export function conversationModeLabel(value: unknown): string {
  if (!isConversationMode(value)) return "Luân phiên";
  return CONVERSATION_MODES.find((mode) => mode.id === value)?.label ?? "Luân phiên";
}

export function part2Cues(prompt: Prompt): string[] {
  const [first, second, third] = prompt.keyPhrases;
  return [
    "Open with a direct answer to the topic",
    first ? `Develop the idea with “${first}”` : "Add a clear reason",
    second ? `Give an example using “${second}”` : "Add one short example",
    third ? `Close naturally with “${third}”` : "End with a short conclusion",
  ];
}

/** A light follow-up that stays on the student's own reply. */
export function followUpFor(prompt: Prompt, transcript: string): string {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const used = prompt.keyPhrases.find((phrase) =>
    transcript.toLowerCase().includes(phrase.toLowerCase())
  );
  if (words.length < 6) {
    return "Could you add one short reason?";
  }
  if (used) {
    return `You used “${used}”. Can you give one example?`;
  }
  const snippet = words.slice(0, 5).join(" ");
  return `You said “${snippet}…”. What is one more detail?`;
}
