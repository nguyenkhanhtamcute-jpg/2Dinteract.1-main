import type { ScoreResult } from "@/lib/scoring";

type Mood = "happy" | "excited" | "sad" | "flat" | "worried" | "sleep";
type ArmPose =
  | "sides"
  | "up"
  | "ear"
  | "clap"
  | "point"
  | "shield"
  | "hip"
  | "watch"
  | "plate"
  | "binoculars";
type LegPose = "stand" | "walk" | "jump";

type SceneKey =
  | "listening"
  | "neutral"
  | "celebrate"
  | "binoculars"
  | "fallback";

interface SceneContent {
  key: SceneKey;
  caption: string;
  phrase?: string;
}

const stroke = {
  stroke: "currentColor",
  strokeWidth: 4.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  fill: "none",
};
const thin = { ...stroke, strokeWidth: 2.5 };

const GROUND = 196;
// Enlarges each figure ~50% around its feet so characters fill the stage
// without overflowing the 240-high viewBox.
const SCALE = 1.5;

function scaleAround(x: number, extra?: string) {
  const t = `translate(${x} ${GROUND}) scale(${SCALE}) translate(${-x} ${-GROUND})`;
  return extra ? `${extra} ${t}` : t;
}

/* Soft accent palettes per scene — kept minimal: one accent per scene. */
const accent = {
  sky: "stroke-sky-500 dark:stroke-sky-400",
  amber: "stroke-amber-500 dark:stroke-amber-400",
  emerald: "stroke-emerald-500 dark:stroke-emerald-400",
  rose: "stroke-rose-500 dark:stroke-rose-400",
};
const accentText = {
  sky: "fill-sky-600 dark:fill-sky-400",
  amber: "fill-amber-600 dark:fill-amber-400",
  emerald: "fill-emerald-600 dark:fill-emerald-400",
};

function Face({ x, y, mood }: { x: number; y: number; mood: Mood }) {
  if (mood === "sleep") {
    return (
      <g>
        <path d={`M ${x - 7} ${y - 2} q 3 3 5.5 0`} {...thin} />
        <path d={`M ${x + 1.5} ${y - 2} q 3 3 5.5 0`} {...thin} />
        <circle cx={x} cy={y + 5} r={1.2} fill="currentColor" />
      </g>
    );
  }
  return (
    <g>
      <circle cx={x - 4.5} cy={y - 3} r={1.7} fill="currentColor" />
      <circle cx={x + 4.5} cy={y - 3} r={1.7} fill="currentColor" />
      {mood === "happy" && (
        <path d={`M ${x - 5} ${y + 3} q 5 5 10 0`} {...thin} />
      )}
      {mood === "excited" && (
        <ellipse cx={x} cy={y + 5} rx={3.5} ry={4.5} fill="currentColor" />
      )}
      {mood === "sad" && (
        <path d={`M ${x - 5} ${y + 7} q 5 -5 10 0`} {...thin} />
      )}
      {mood === "flat" && (
        <path d={`M ${x - 4} ${y + 5} L ${x + 4} ${y + 5}`} {...thin} />
      )}
      {mood === "worried" && (
        <path
          d={`M ${x - 5} ${y + 5} q 2.5 -3.5 5 0 q 2.5 3.5 5 0`}
          {...thin}
        />
      )}
    </g>
  );
}

function Arms({
  x,
  sh,
  pose,
  flip,
}: {
  x: number;
  sh: number;
  pose: ArmPose;
  flip: boolean;
}) {
  const f = flip ? -1 : 1;
  switch (pose) {
    case "up":
      return (
        <>
          <path d={`M ${x} ${sh} L ${x - 15} ${sh - 26}`} {...stroke} />
          <path d={`M ${x} ${sh} L ${x + 15} ${sh - 26}`} {...stroke} />
        </>
      );
    case "ear":
      return (
        <path
          d={`M ${x} ${sh} L ${x + 12 * f} ${sh + 8} L ${x + 14 * f} ${sh - 13}`}
          {...stroke}
        />
      );
    case "clap":
      return (
        <>
          <path
            d={`M ${x} ${sh} L ${x - 12} ${sh - 16}`}
            {...stroke}
            className="anim-clap-left"
          />
          <path
            d={`M ${x} ${sh} L ${x - 3} ${sh - 19}`}
            {...stroke}
            className="anim-clap-right"
          />
        </>
      );
    case "point":
      return <path d={`M ${x} ${sh} L ${x + 18 * f} ${sh + 6}`} {...stroke} />;
    case "shield":
      return (
        <>
          <path d={`M ${x} ${sh} L ${x - 9} ${sh - 10}`} {...stroke} />
          <path d={`M ${x} ${sh} L ${x + 9} ${sh - 10}`} {...stroke} />
        </>
      );
    case "hip":
      return (
        <path
          d={`M ${x} ${sh} L ${x - 13} ${sh + 9} L ${x - 6} ${sh + 14}`}
          {...stroke}
        />
      );
    case "watch":
      return (
        <>
          <path
            d={`M ${x} ${sh} L ${x + 11} ${sh + 4} L ${x + 9} ${sh - 8}`}
            {...stroke}
          />
          <circle cx={x + 9} cy={sh - 8} r={3.5} {...thin} />
        </>
      );
    case "plate":
      return <path d={`M ${x} ${sh} L ${x + 17} ${sh + 10}`} {...stroke} />;
    case "binoculars":
      return (
        <>
          <path d={`M ${x} ${sh} L ${x - 11} ${sh - 9}`} {...stroke} />
          <path d={`M ${x} ${sh} L ${x + 2} ${sh - 12}`} {...stroke} />
        </>
      );
    default:
      return (
        <>
          <path d={`M ${x} ${sh} L ${x - 13} ${sh + 16}`} {...stroke} />
          <path d={`M ${x} ${sh} L ${x + 13} ${sh + 16}`} {...stroke} />
        </>
      );
  }
}

function Person({
  x,
  mood = "happy",
  arms = "sides",
  legs = "stand",
  flip = false,
  lean = 0,
  className,
}: {
  x: number;
  mood?: Mood;
  arms?: ArmPose;
  legs?: LegPose;
  flip?: boolean;
  lean?: number;
  className?: string;
}) {
  const hy = GROUND - 76;
  const neck = GROUND - 64;
  const hip = GROUND - 36;
  const sh = GROUND - 58;

  const legsPaths =
    legs === "walk" ? (
      <>
        <path d={`M ${x} ${hip} L ${x - 16} ${GROUND}`} {...stroke} />
        <path d={`M ${x} ${hip} L ${x + 13} ${GROUND}`} {...stroke} />
      </>
    ) : legs === "jump" ? (
      <>
        <path d={`M ${x} ${hip} L ${x - 14} ${GROUND - 6}`} {...stroke} />
        <path d={`M ${x} ${hip} L ${x + 15} ${GROUND - 9}`} {...stroke} />
      </>
    ) : (
      <>
        <path d={`M ${x} ${hip} L ${x - 10} ${GROUND}`} {...stroke} />
        <path d={`M ${x} ${hip} L ${x + 10} ${GROUND}`} {...stroke} />
      </>
    );

  return (
    <g
      className={className}
      transform={scaleAround(
        x,
        lean !== 0 ? `rotate(${lean} ${x} ${GROUND})` : undefined
      )}
    >
      <path d={`M ${x} ${neck} L ${x} ${hip}`} {...stroke} />
      {legsPaths}
      <Arms x={x} sh={sh} pose={arms} flip={flip} />
      <circle cx={x} cy={hy} r={13.5} {...stroke} />
      <Face x={x} y={hy} mood={mood} />
    </g>
  );
}

function Bubble({
  x,
  y,
  w,
  lines,
  tailTo,
  accentClass = accent.sky,
}: {
  x: number;
  y: number;
  w: number;
  lines: string[];
  tailTo: { x: number; y: number };
  accentClass?: string;
}) {
  const h = lines.length * 19 + 12;
  const cx = x + w / 2;
  const ty = y + h;
  const dir = tailTo.x > cx ? 1 : -1;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        className={`fill-background ${accentClass}`}
        strokeWidth={2.5}
      />
      <path
        d={`M ${cx + dir * 10} ${ty - 1} L ${tailTo.x} ${tailTo.y} L ${
          cx + dir * 24
        } ${ty - 1}`}
        className={`fill-background ${accentClass}`}
        strokeWidth={2.5}
      />
      {lines.map((line, i) => (
        <text
          key={i}
          x={cx}
          y={y + 24 + i * 19}
          textAnchor="middle"
          fontSize={13.5}
          fontWeight={600}
          className="fill-foreground"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

function FloatText({
  x,
  y,
  children,
  delay = 0,
  size = 15,
  colorClass = accentText.amber,
}: {
  x: number;
  y: number;
  children: string;
  delay?: number;
  size?: number;
  colorClass?: string;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={600}
      fontStyle="italic"
      className={`anim-float ${colorClass}`}
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </text>
  );
}

function Confetti({
  x,
  y,
  color,
  delay,
}: {
  x: number;
  y: number;
  color: string;
  delay: number;
}) {
  return (
    <rect
      x={x}
      y={y}
      width={7}
      height={7}
      rx={1.5}
      fill={color}
      className="anim-float"
      style={{ animationDelay: `${delay}s` }}
    />
  );
}

function SceneFrame({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 420 240"
      className="mx-auto h-auto w-full max-w-lg text-foreground xl:max-w-xl"
      role="img"
      aria-label="Stick figure visualization of your answer"
    >
      <line
        x1={24}
        y1={GROUND}
        x2={396}
        y2={GROUND}
        {...thin}
        strokeDasharray="1 9"
      />
      {children}
    </svg>
  );
}

/* ---------------- Scenes ---------------- */

function ListeningScene({ recording }: { recording: boolean }) {
  return (
    <SceneFrame>
      <Person x={175} arms="ear" mood="happy" lean={6} />
      <Person x={262} arms="sides" mood="happy" />
      <Bubble
        x={92}
        y={26}
        w={210}
        lines={[recording ? "Listening..." : "Ready when you are!"]}
        tailTo={{ x: 182, y: 104 }}
      />
    </SceneFrame>
  );
}

function NeutralScene() {
  return (
    <SceneFrame>
      <Person x={175} arms="sides" mood="flat" />
      <Person x={262} arms="point" mood="happy" flip />
      <Bubble
        x={80}
        y={26}
        w={170}
        lines={["Noted. Keep going!"]}
        tailTo={{ x: 262, y: 104 }}
        accentClass={accent.emerald}
      />
    </SceneFrame>
  );
}

function CelebrateScene() {
  return (
    <SceneFrame>
      <g className="anim-jump">
        <Person x={172} arms="up" legs="jump" mood="excited" />
      </g>
      <Person x={266} arms="clap" legs="stand" mood="happy" />
      {/* cheer marks near the clapping figure's raised hands */}
      <path
        d={`M 236 106 q -6 -4 -8 -10`}
        {...thin}
        className={accent.emerald}
      />
      <path
        d={`M 228 114 q -8 -2 -12 -6`}
        {...thin}
        className={accent.emerald}
      />
      <Confetti x={110} y={92} color="#14b8a6" delay={0} />
      <Confetti x={210} y={70} color="#f59e0b" delay={0.35} />
      <Confetti x={320} y={96} color="#10b981" delay={0.7} />
      <Confetti x={140} y={140} color="#f43f5e" delay={1.05} />
      <Confetti x={300} y={140} color="#14b8a6" delay={1.4} />
      <Bubble
        x={120}
        y={18}
        w={180}
        lines={["Woohoo! Nailed it!"]}
        tailTo={{ x: 182, y: 100 }}
        accentClass={accent.emerald}
      />
    </SceneFrame>
  );
}

function BinocularsScene() {
  return (
    <SceneFrame>
      <Person x={150} arms="binoculars" legs="stand" mood="worried" flip />
      {/* binocular lenses + sight line scale with the searcher's head */}
      <g transform={scaleAround(150)} className={accent.sky}>
        <circle cx={140} cy={GROUND - 79} r={5.5} {...thin} />
        <circle cx={151} cy={GROUND - 79} r={5.5} {...thin} />
        <path
          d={`M 124 ${GROUND - 79} L 74 ${GROUND - 79}`}
          {...thin}
          strokeDasharray="3 6"
        />
        <text
          x={62}
          y={GROUND - 74}
          fontSize={16}
          fontWeight={700}
          className={accentText.sky}
        >
          ?
        </text>
      </g>
      {/* baby sleeping right next to the searcher */}
      <g transform={scaleAround(204)}>
        <circle cx={204} cy={GROUND - 8} r={6.5} {...stroke} />
        <Face x={204} y={GROUND - 8} mood="sleep" />
        <path d={`M 211 ${GROUND - 7} L 232 ${GROUND - 5}`} {...stroke} />
        <path
          d={`M 232 ${GROUND - 5} L 242 ${GROUND - 1}`}
          {...thin}
          className={accent.emerald}
        />
        <path
          d={`M 218 ${GROUND - 6} L 220 ${GROUND - 12}`}
          {...thin}
          className={accent.emerald}
        />
      </g>
      <FloatText x={212} y={GROUND - 26} delay={0}>
        z
      </FloatText>
      <FloatText x={224} y={GROUND - 40} delay={0.8} size={18}>
        z
      </FloatText>
      <FloatText x={238} y={GROUND - 56} delay={1.6} size={21}>
        z
      </FloatText>
      <Bubble
        x={196}
        y={16}
        w={206}
        lines={["The baby is RIGHT HERE!"]}
        tailTo={{ x: 158, y: 106 }}
        accentClass={accent.amber}
      />
    </SceneFrame>
  );
}

/* Fallback for a missed phrase with no custom-drawn scene yet:
   the figure scratches their head at an empty picture frame —
   the idea is missing from the picture. */
function FallbackScene({ phrase }: { phrase: string }) {
  return (
    <SceneFrame>
      <Person x={160} arms="ear" mood="worried" />
      <path
        d={`M 166 ${GROUND - 88} q 6 -6 10 1`}
        {...thin}
        className={accent.amber}
      />
      <text
        x={186}
        y={GROUND - 84}
        fontSize={17}
        fontWeight={700}
        className={accentText.amber}
      >
        ?
      </text>
      {/* empty dashed frame where the meaning should be */}
      <g transform={scaleAround(302)} className={accent.sky}>
        <rect
          x={266}
          y={GROUND - 78}
          width={72}
          height={56}
          rx={8}
          {...thin}
          strokeDasharray="5 6"
        />
        <path d={`M 288 ${GROUND - 44} L 300 ${GROUND - 58} L 314 ${GROUND - 44}`} {...thin} />
        <circle cx={322} cy={GROUND - 64} r={4} {...thin} />
        <path
          d={`M 246 ${GROUND - 50} L 266 ${GROUND - 50}`}
          {...thin}
          strokeDasharray="3 5"
        />
      </g>
      <Bubble
        x={70}
        y={20}
        w={200}
        lines={[`"${phrase}"... it's just gone!`]}
        tailTo={{ x: 166, y: 104 }}
        accentClass={accent.amber}
      />
    </SceneFrame>
  );
}

/* ---------------- Scene selection ---------------- */

function selectScene(
  phase: "idle" | "recording" | "review",
  result: ScoreResult | null
): SceneContent {
  if (phase === "recording") {
    return {
      key: "listening",
      caption: "The figures are all ears — speak clearly and naturally.",
    };
  }
  if (phase !== "review" || !result) {
    return {
      key: "listening",
      caption: "The figures are waiting for your answer.",
    };
  }

  if (result.wordCount === 0) {
    return {
      key: "listening",
      caption:
        "We didn't catch any words. Try speaking a little louder and closer to the microphone.",
    };
  }

  if (result.score >= 80) {
    return {
      key: "celebrate",
      caption: "Your meaning came across perfectly — the figures are celebrating!",
    };
  }

  const mode = result.conversationMode ?? "part2";
  const sentences = result.sentenceCount ?? 1;

  // Delivery-only issues stay calm: the funny scenes are reserved for
  // semantic/phrase mismatches. Length expectations follow the conversation mode.
  if (mode === "step" && sentences > 1) {
    return {
      key: "neutral",
      caption:
        "One sentence at a time. Finish this sentence before the next question so the turns do not overlap.",
    };
  }
  if (mode === "part2" && result.wordCount < 15) {
    return {
      key: "neutral",
      caption: `Your answer was only ${result.wordCount} words — add more reasons, examples and details.`,
    };
  }
  if (mode === "turn" && result.wordCount < 6) {
    return {
      key: "neutral",
      caption:
        "That turn was very short. Answer in a natural sentence that fits the question.",
    };
  }
  if (mode === "step" && result.wordCount < 4) {
    return {
      key: "neutral",
      caption: "Say one clear sentence that answers the question, then stop.",
    };
  }
  if (result.fillerCount >= 3) {
    return {
      key: "neutral",
      caption: `${result.fillerCount} filler words weakened your answer. Pause silently instead of saying "um".`,
    };
  }
  if (result.wpm > 170) {
    return {
      key: "neutral",
      caption: `${result.wpm} words per minute is too fast to follow. Slow down and pronounce each word clearly.`,
    };
  }
  if (result.wpm < 95) {
    return {
      key: "neutral",
      caption: `${result.wpm} words per minute is quite slow. Keep the ideas flowing with fewer long pauses.`,
    };
  }

  // Semantic / collocation / phrasing mismatch: act out the literal,
  // illogical meaning. Scenes are looked up per missed phrase; a phrase
  // without a custom-drawn scene falls back to the generic missing-meaning
  // visual so it never errors or freezes.
  if (result.phrasesMissed.length > 0) {
    const phraseKey = result.phrasesMissed
      .map((p) => p.toLowerCase().trim())
      .find((p) => p in SEMANTIC_SCENES);
    const semantic = phraseKey
      ? SEMANTIC_SCENES[phraseKey as keyof typeof SEMANTIC_SCENES]
      : undefined;
    return {
      key: phraseKey ? "binoculars" : "fallback",
      phrase: phraseKey
        ? undefined
        : result.phrasesMissed[0],
      caption: semantic
        ? `${semantic.caption} You missed the key phrase: "${phraseKey}".`
        : `We searched everywhere for the meaning of "${result.phrasesMissed[0]}" — even the picture frame is empty. Try working it into your answer.`,
    };
  }
  return {
    key: "celebrate",
    caption: "Good answer overall — one more polish and it will be excellent!",
  };
}

/* Registry mapping a missed key phrase to its literal-meaning scene.
   Phrases not listed here use the fallback scene. */
const SEMANTIC_SCENES: Record<string, { caption: string }> = {
  "cut down on": {
    caption:
      '"Cut down on" means to reduce something — nothing to do with cutting!',
  },
};

function renderScene(scene: SceneContent, recording: boolean) {
  switch (scene.key) {
    case "celebrate":
      return <CelebrateScene />;
    case "binoculars":
      return <BinocularsScene />;
    case "fallback":
      return <FallbackScene phrase={scene.phrase ?? "that idea"} />;
    case "neutral":
      return <NeutralScene />;
    default:
      return <ListeningScene recording={recording} />;
  }
}

export function StickFigureScene({
  phase,
  result,
}: {
  phase: "idle" | "recording" | "review";
  result: ScoreResult | null;
}) {
  const scene = selectScene(phase, result);
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border/60 bg-muted/30 p-2 sm:p-4">
        {renderScene(scene, phase === "recording")}
      </div>
      <p className="text-center text-sm leading-relaxed text-muted-foreground">
        {scene.caption}
      </p>
    </div>
  );
}
