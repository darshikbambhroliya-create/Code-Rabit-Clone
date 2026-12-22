import { cn } from "@/lib/utils";

/**
 * Tiny traditional Japanese hanko (seal stamp) badge.
 */
export function HankoStamp({
  char,
  className,
}: {
  char: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "hanko-stamp inline-flex items-center justify-center rounded-[3px] font-bold leading-none select-none",
        className
      )}
    >
      {char}
    </span>
  );
}

/**
 * Delicate sumi-e ink sakura (cherry blossom) branch sweeping from the top-right.
 */
export function SakuraBranch({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      {/* Main sweeping branch */}
      <path
        d="M362 6C312 22 264 46 218 76C182 100 144 106 102 108C76 109 54 114 34 126"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Upper twig */}
      <path
        d="M258 50C240 28 214 18 184 14"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Lower left twig */}
      <path
        d="M198 86C180 112 162 126 138 138"
        stroke="currentColor"
        strokeOpacity="0.42"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Small right twig */}
      <path
        d="M294 34C284 56 268 74 246 86"
        stroke="currentColor"
        strokeOpacity="0.38"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Sakura blossoms */}
      <SakuraFlower cx={218} cy={74} r={14} rotate={12} />
      <SakuraFlower cx={182} cy={18} r={11} rotate={-20} />
      <SakuraFlower cx={252} cy={46} r={12} rotate={34} />
      <SakuraFlower cx={154} cy={104} r={10} rotate={-8} />
      <SakuraFlower cx={292} cy={38} r={13} rotate={24} />
      <SakuraFlower cx={112} cy={108} r={8.5} rotate={42} />
      <SakuraFlower cx={158} cy={128} r={9} rotate={-30} />
      <SakuraFlower cx={252} cy={82} r={8} rotate={18} />
      <SakuraFlower cx={322} cy={18} r={10} rotate={-14} />

      {/* Drifting petals */}
      <ellipse
        cx="96"
        cy="148"
        rx="5.5"
        ry="2.6"
        transform="rotate(-28 96 148)"
        className="fill-primary/55"
      />
      <ellipse
        cx="132"
        cy="176"
        rx="4.8"
        ry="2.2"
        transform="rotate(34 132 176)"
        className="fill-primary/40"
      />
      <ellipse
        cx="72"
        cy="86"
        rx="4.2"
        ry="2"
        transform="rotate(16 72 86)"
        className="fill-brand-gold/55"
      />
      <ellipse
        cx="204"
        cy="154"
        rx="4.6"
        ry="2.1"
        transform="rotate(-42 204 154)"
        className="fill-primary/35"
      />
      <ellipse
        cx="278"
        cy="118"
        rx="4"
        ry="1.9"
        transform="rotate(24 278 118)"
        className="fill-brand-gold/45"
      />
      <circle cx="192" cy="112" r="2.2" className="fill-primary/45" />
      <circle cx="232" cy="24" r="1.8" className="fill-brand-gold/50" />
    </svg>
  );
}

function SakuraFlower({
  cx,
  cy,
  r,
  rotate = 0,
}: {
  cx: number;
  cy: number;
  r: number;
  rotate?: number;
}) {
  const petals = [0, 72, 144, 216, 288];
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotate})`}>
      {petals.map((angle) => (
        <ellipse
          key={angle}
          cx="0"
          cy={-r * 0.56}
          rx={r * 0.36}
          ry={r * 0.5}
          transform={`rotate(${angle})`}
          className="fill-card stroke-primary/65"
          strokeWidth="1"
        />
      ))}
      <circle cx="0" cy="0" r={r * 0.24} className="fill-primary/80" />
      <circle cx="0" cy="0" r={r * 0.1} className="fill-brand-gold" />
    </g>
  );
}

/**
 * Minimalist 5-story Japanese pagoda tower in front of a burnt-orange sun / Enso ring.
 */
export function PagodaScene({
  variant = "sun",
  className,
}: {
  variant?: "sun" | "enso";
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      {/* Sun disc (light landing) or Enso moon ring (dark dashboard) */}
      {variant === "sun" ? (
        <>
          <circle cx="110" cy="112" r="56" className="fill-primary/85" />
          <circle
            cx="110"
            cy="112"
            r="68"
            className="stroke-primary/20"
            strokeWidth="1.2"
          />
        </>
      ) : (
        <>
          <circle
            cx="128"
            cy="116"
            r="64"
            className="fill-primary/10 stroke-primary/35"
            strokeWidth="5"
            strokeDasharray="340 48"
            strokeLinecap="round"
            transform="rotate(-35 128 116)"
          />
          <circle
            cx="128"
            cy="116"
            r="76"
            className="stroke-brand-gold/18"
            strokeWidth="1"
          />
        </>
      )}

      {/* Pagoda spire (sorin) */}
      <g className="fill-current">
        <rect x="136" y="42" width="2.8" height="28" rx="1" />
        <ellipse cx="137.4" cy="49" rx="4.2" ry="1.3" />
        <ellipse cx="137.4" cy="54" rx="5.2" ry="1.4" />
        <ellipse cx="137.4" cy="59" rx="6" ry="1.5" />

        {/* Tier 5 (top) */}
        <path d="M111 76 Q137.4 68 164 76 L158 80 Q137.4 76 117 80 Z" />
        <rect x="122" y="80" width="31" height="14" rx="0.5" />

        {/* Tier 4 */}
        <path d="M104 98 Q137.4 89 171 98 L163 103 Q137.4 98 112 103 Z" />
        <rect x="118" y="103" width="39" height="16" rx="0.5" />

        {/* Tier 3 */}
        <path d="M97 123 Q137.4 113 178 123 L169 128 Q137.4 123 106 128 Z" />
        <rect x="113" y="128" width="49" height="18" rx="0.5" />

        {/* Tier 2 */}
        <path d="M90 150 Q137.4 139 185 150 L175 156 Q137.4 150 100 156 Z" />
        <rect x="108" y="156" width="59" height="21" rx="0.5" />

        {/* Tier 1 (base) */}
        <path d="M81 181 Q137.4 169 194 181 L182 188 Q137.4 181 93 188 Z" />
        <rect x="103" y="188" width="69" height="28" rx="0.5" />

        {/* Subtle glowing paper windows */}
        <g className="fill-background/55">
          <rect x="134.5" y="85" width="6" height="6" rx="0.6" />
          <rect x="129" y="108" width="5" height="7" rx="0.6" />
          <rect x="141" y="108" width="5" height="7" rx="0.6" />
          <rect x="124" y="134" width="5.5" height="8" rx="0.6" />
          <rect x="134.7" y="134" width="5.5" height="8" rx="0.6" />
          <rect x="145.5" y="134" width="5.5" height="8" rx="0.6" />
          <rect x="120" y="162" width="6" height="9" rx="0.6" />
          <rect x="134.5" y="162" width="6" height="9" rx="0.6" />
          <rect x="149" y="162" width="6" height="9" rx="0.6" />
          <rect x="132" y="196" width="11" height="16" rx="0.8" />
        </g>

        {/* Ground plinth */}
        <rect x="92" y="216" width="91" height="5" rx="1" />
      </g>
    </svg>
  );
}

/**
 * Minimalist Japanese torii gate + git branch mark for onboarding cards.
 */
export function ToriiGitMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 72"
      fill="none"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      {/* Top curved beam (kasagi) */}
      <path
        d="M8 14 Q44 6 80 14 L77 20 Q44 13 11 20 Z"
        className="fill-current"
      />
      {/* Lower beam (nuki) */}
      <rect x="16" y="27" width="56" height="4.5" rx="1" className="fill-current" />
      {/* Center plaque */}
      <rect x="41.5" y="16" width="5" height="12" rx="0.8" className="fill-primary" />
      {/* Left pillar */}
      <rect x="23" y="18" width="5.5" height="46" rx="1" className="fill-current" />
      {/* Right pillar transforming gently into git branch feel */}
      <rect x="59.5" y="18" width="5.5" height="24" rx="1" className="fill-current" />
      <path
        d="M62.2 42 V54 C62.2 58 68 58 72 58"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="62.2" cy="59" r="3.4" className="fill-background stroke-primary" strokeWidth="2.2" />
      <circle cx="74" cy="58" r="3.4" className="fill-background stroke-current" strokeWidth="2.2" />
    </svg>
  );
}

/**
 * Small sakura blossom sprig for bento card corners.
 */
export function SakuraCorner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 110 88"
      fill="none"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      <path
        d="M110 8 C84 18 62 32 34 42"
        stroke="currentColor"
        strokeOpacity="0.5"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M78 24 C74 40 66 52 54 62"
        stroke="currentColor"
        strokeOpacity="0.4"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <SakuraFlower cx={76} cy={22} r={11} rotate={14} />
      <SakuraFlower cx={44} cy={38} r={8.5} rotate={-22} />
      <SakuraFlower cx={62} cy={54} r={7} rotate={30} />
      <ellipse
        cx="26"
        cy="60"
        rx="4"
        ry="1.9"
        transform="rotate(-30 26 60)"
        className="fill-primary/50"
      />
    </svg>
  );
}
