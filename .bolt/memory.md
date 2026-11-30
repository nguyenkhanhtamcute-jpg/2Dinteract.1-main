# Project memory

## Product intent & audience

- English speaking practice web app: users select topics, record audio, receive transcript + feedback.
- Feedback includes semantic/meaning error detection (not just grammar), with humorous visual reinforcement.
- Bilingual UI hints (Vietnamese labels like "Mô phỏng ngữ nghĩa 2D") suggest Vietnamese-speaking English learners as primary audience.

## Brand personality & voice

- Playful, humorous, encouraging — mistakes are shown via funny meme-style stick-figure scenes, not stern corrections.
- Plain-language captions accompany each joke so humor reinforces the lesson rather than replacing it.
- Celebration on success (confetti, clapping, jumping) keeps tone positive.

## Visual design & UX direction

- Clean, modern, production-quality UI; "beautiful, not cookie cutter" (per `.bolt/prompt`).
- Stack: Next.js + Tailwind CSS + shadcn/ui + Lucide React icons; no extra UI/icon packages.
- Practice page layout (top to bottom): topic selector → recording area → **2D semantic simulation card** → transcript → score.
- Stick-figure visualization is the primary visual feedback mechanism on the Practice page.
- Stick figures: hand-drawn-style SVG, simple black line drawings, expressive, with speech bubbles and captions.
- Visualization states: recording (attentive, listening), correct/score≥80 (celebrate: jump, clap, confetti), mistake (act out error as meme).
- Mistake scene types: missing key phrases (binoculars + sleeping baby), too short (tiny vs huge food), too many fillers (tangled speech), too fast (motion lines), too slow (snail overtaking figure).
- Each mistake scene has a humorous speech bubble + plain-language caption explaining the fix.
- "use client" required on components using hooks; avoid hydration attribute warnings.

## Decisions, constraints & rationale

- Integrated stick-figure system into existing Practice page without altering prior layout — feature added as a new prominent card between recording and transcript.
- SVG scenes are inline component-based (no external animation libraries); CSS animations used for movement/confetti/sound waves.
- Scoring threshold for "correct/celebrate" state is 80+.
- Build and type-check must pass after changes.
- `.bolt/prompt` is authoritative for global design/code rules; not restated here.

## Open questions & assumptions

- Mistake categories currently cover 5 types; more scene types may be needed as feedback logic expands.
- Exact scoring algorithm and how mistake type is determined from transcript is not yet documented.
- Audio recording implementation details (Web API, storage, transcription service) not yet captured.
- Language strategy (full Vietnamese UI vs mixed) not fully defined.