import type { CSSProperties } from "react";
import type { ProblemId } from "@/lib/site";

/**
 * One animated SVG scene per problem. Decorative only (aria-hidden): the
 * text next to it carries the meaning. All motion is CSS in globals.css
 * (.sc-*), and only runs under <html class="motion-ok">; without it each
 * scene shows its finished state.
 */

const d = (i: number, step = 0.32, base = 0.1): CSSProperties =>
  ({ "--d": `${(base + i * step).toFixed(2)}s` }) as CSSProperties;

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 360 240" className="sc h-full w-full" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** 1. Idea -> product: building blocks drop into a browser frame. */
function MvpScene() {
  return (
    <Frame>
      <rect x="20" y="16" width="320" height="208" rx="16" className="sc-card" />
      <circle cx="40" cy="34" r="4" className="sc-dot" />
      <circle cx="54" cy="34" r="4" className="sc-dot" />
      <circle cx="68" cy="34" r="4" className="sc-dot" />
      <path d="M20 50h320" className="sc-hair" />
      <g className="sc-drop" style={d(0)}>
        <rect x="36" y="64" width="96" height="58" rx="10" className="sc-acc" />
        <text x="84" y="98" textAnchor="middle" className="sc-label sc-on-acc">Accounts</text>
      </g>
      <g className="sc-drop" style={d(1)}>
        <rect x="144" y="64" width="96" height="58" rx="10" className="sc-card2" />
        <text x="192" y="98" textAnchor="middle" className="sc-label">Billing</text>
      </g>
      <g className="sc-drop" style={d(2)}>
        <rect x="252" y="64" width="72" height="58" rx="10" className="sc-card2" />
        <text x="288" y="98" textAnchor="middle" className="sc-label">Admin</text>
      </g>
      <g className="sc-drop" style={d(3)}>
        <rect x="36" y="134" width="288" height="72" rx="10" className="sc-card2" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <rect
            key={i}
            x={56 + i * 38}
            y={196 - [20, 34, 26, 44, 38, 52, 46][i]}
            width="20"
            height={[20, 34, 26, 44, 38, 52, 46][i]}
            rx="4"
            className="sc-bar"
            style={d(i, 0.08, 1.4)}
          />
        ))}
      </g>
      <g className="sc-pop" style={d(0, 0, 2.2)}>
        <circle cx="318" cy="34" r="9" className="sc-acc" />
        <path d="M313.5 34.2l3.2 3.2 5.2-6" className="sc-tick" />
      </g>
    </Frame>
  );
}

/** 2. Bookings: calendar slots fill, then a confirmation slides in. */
function BookingsScene() {
  const taken = [2, 5, 8, 10, 13, 17, 19, 22, 25];
  return (
    <Frame>
      <rect x="20" y="14" width="320" height="212" rx="16" className="sc-card" />
      {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => (
        <text key={i} x={54 + i * 42} y="40" textAnchor="middle" className="sc-label sc-mute">{l}</text>
      ))}
      {Array.from({ length: 28 }, (_, i) => {
        const x = 36 + (i % 7) * 42;
        const y = 50 + Math.floor(i / 7) * 34;
        const k = taken.indexOf(i);
        return k >= 0 ? (
          <rect key={i} x={x} y={y} width="36" height="28" rx="7" className="sc-acc sc-pop" style={d(k, 0.22, 0.2)} />
        ) : (
          <rect key={i} x={x} y={y} width="36" height="28" rx="7" className="sc-card2" />
        );
      })}
      <g className="sc-slide" style={d(0, 0, 2.5)}>
        <rect x="120" y="190" width="170" height="28" rx="14" className="sc-chip" />
        <circle cx="138" cy="204" r="7" className="sc-acc" />
        <path d="M134.5 204.2l2.6 2.6 4.2-4.8" className="sc-tick" />
        <text x="152" y="208" className="sc-label sc-on-chip">Booking confirmed</text>
      </g>
    </Frame>
  );
}

/** 3. Slow product: the response-time line drops once the bottleneck is fixed. */
function SlowScene() {
  return (
    <Frame>
      <rect x="20" y="14" width="320" height="212" rx="16" className="sc-card" />
      <path d="M48 196h280M48 36v160" className="sc-axis" />
      {[84, 124, 164].map((y) => (
        <path key={y} d={`M48 ${y}h280`} className="sc-hair" />
      ))}
      <text x="56" y="34" className="sc-label sc-mute">response time</text>
      <path d="M48 128C100 116 140 96 190 78S290 52 328 46" className="sc-ghost" />
      <path d="M190 40v156" className="sc-marker" />
      <text x="196" y="56" className="sc-label">the fix</text>
      <path
        d="M48 128C100 116 140 96 190 78S228 166 262 170 308 172 328 172"
        pathLength="1"
        className="sc-draw sc-acct"
        style={d(0, 0, 0.2)}
      />
      <circle cx="328" cy="172" r="6" className="sc-acc sc-pop" style={d(0, 0, 1.6)} />
      <text x="56" y="214" className="sc-label sc-mute">time</text>
    </Frame>
  );
}

/** 4. Manual work: a scan line scores each row. */
function ManualScene() {
  const rows = [
    { y: 28, w: 78 },
    { y: 88, w: 46 },
    { y: 148, w: 64 },
  ];
  return (
    <Frame>
      <rect x="20" y="14" width="320" height="212" rx="16" className="sc-card" />
      {rows.map((r, i) => (
        <g key={r.y}>
          <rect x="34" y={r.y} width="292" height="48" rx="10" className="sc-card2" />
          <circle cx="58" cy={r.y + 24} r="11" className="sc-dot" />
          <rect x="80" y={r.y + 14} width="84" height="7" rx="3.5" className="sc-line" />
          <rect x="80" y={r.y + 28} width="56" height="6" rx="3" className="sc-line2" />
          <rect x="196" y={r.y + 20} width="90" height="8" rx="4" className="sc-track" />
          <rect
            x="196"
            y={r.y + 20}
            width={(90 * r.w) / 100}
            height="8"
            rx="4"
            className="sc-fill"
            style={d(i, 0.9, 0.5)}
          />
          <g className="sc-pop" style={d(i, 0.9, 1.1)}>
            <circle cx="308" cy={r.y + 24} r="8" className="sc-acc" />
            <path d={`M304.4 ${r.y + 24.2}l2.4 2.4 4-4.6`} className="sc-tick" />
          </g>
        </g>
      ))}
      <rect x="26" y="24" width="308" height="4" rx="2" className="sc-scan" />
    </Frame>
  );
}

/** 5. Website that converts: visitors funnel into one clear action. */
function ConvertScene() {
  const xs = [70, 105, 140, 180, 215, 250, 285];
  return (
    <Frame>
      <path d="M36 28H324L222 152V184H138V152Z" className="sc-funnel" />
      {xs.map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy={36}
          r="5"
          className="sc-visitor"
          style={{ ...d(i, 0.38, 0), "--dx": `${180 - x}px` } as CSSProperties}
        />
      ))}
      <g className="sc-cta">
        <rect x="120" y="194" width="120" height="30" rx="15" className="sc-acc" />
        <text x="180" y="213" textAnchor="middle" className="sc-label sc-on-acc">Enquire</text>
      </g>
    </Frame>
  );
}

/** 6. Rescue: tangled code straightens into a clean structure. */
function RescueScene() {
  return (
    <Frame>
      <rect x="20" y="14" width="320" height="212" rx="16" className="sc-card" />
      <g className="sc-tangle">
        <path d="M40 150C62 60 92 200 118 84S150 170 168 70" />
        <path d="M40 68C84 148 104 34 146 150S160 96 168 188" />
        <path d="M44 112C80 96 110 150 168 118" />
        <circle cx="40" cy="150" r="5" />
        <circle cx="40" cy="68" r="5" />
        <circle cx="168" cy="188" r="5" />
      </g>
      <path d="M182 120h20M196 112l8 8-8 8" className="sc-hair2" />
      <g>
        {[
          [236, 58],
          [236, 120],
          [236, 182],
        ].map(([x, y], i) => (
          <path key={y} d={`M${x} ${y}L308 120`} pathLength="1" className="sc-draw sc-acct" style={d(i, 0.3, 0.5)} />
        ))}
        {[
          [236, 58],
          [236, 120],
          [236, 182],
        ].map(([x, y], i) => (
          <circle key={`n${y}`} cx={x} cy={y} r="9" className="sc-card2 sc-pop" style={d(i, 0.3, 0.3)} />
        ))}
        <circle cx="308" cy="120" r="14" className="sc-acc sc-pop" style={d(0, 0, 1.4)} />
        <path d="M301.5 120.4l4.6 4.6 8-9" className="sc-tick" />
      </g>
    </Frame>
  );
}

export function Scene({ id }: { id: ProblemId }) {
  switch (id) {
    case "mvp":
      return <MvpScene />;
    case "bookings":
      return <BookingsScene />;
    case "slow":
      return <SlowScene />;
    case "manual":
      return <ManualScene />;
    case "convert":
      return <ConvertScene />;
    case "rescue":
      return <RescueScene />;
  }
}
