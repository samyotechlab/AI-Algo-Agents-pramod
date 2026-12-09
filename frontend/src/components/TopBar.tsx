import { motion } from "framer-motion";
import { Wordmark } from "./Logo";
import { Magnetic } from "./Magnetic";
import { SOCIAL, openSocial } from "../config/social";
import { useStore } from "../store/useStore";
import { post } from "../lib/api";

const MODE_STYLE: Record<string, string> = {
  DEMO: "border-indigo-neon/50 text-indigo-200 bg-indigo-500/10",
  PAPER: "border-violet-neon/50 text-violet-200 bg-violet-500/10",
  "MT5 DEMO": "border-profit/60 text-emerald-200 bg-emerald-500/10",
  "MT5 LIVE": "border-loss text-white bg-loss/70 shadow-loss",
};

export function ModePill() {
  const mode = useStore((s) => s.mode);
  return (
    <span data-cursor="Mode" className={`chip font-mono tracking-widest ${MODE_STYLE[mode] ?? MODE_STYLE.DEMO}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${mode === "MT5 LIVE" ? "bg-white animate-pulse" : "bg-current"}`} />
      {mode}
    </span>
  );
}

/** Session badge with a day/night arc: the sun travels across the UTC day. */
export function SessionBadge() {
  const s = useStore((st) => st.session);
  if (!s) return <div className="skeleton h-9 w-40 rounded-xl" />;
  const p = s.day_progress;
  const ang = Math.PI * (1 - p);
  const cx = 22 + Math.cos(ang) * 18;
  const cy = 22 - Math.sin(ang) * 14;
  const night = p < 0.25 || p > 0.875;
  const color = s.session === "LONDON" ? "#818cf8" : s.session === "NEW_YORK" ? "#8b5cf6" : s.session === "ASIAN" ? "#f59e0b" : "#64748b";
  return (
    <div data-cursor="Session" className="glass flex items-center gap-2 rounded-xl px-2.5 py-1">
      <svg width="44" height="26" viewBox="0 0 44 26" aria-hidden>
        <path d="M4 22 A18 14 0 0 1 40 22" fill="none" stroke="rgba(255,255,255,.15)" strokeDasharray="2 3" />
        <circle cx={cx} cy={cy} r="4" fill={night ? "#c7d2fe" : "#fcd34d"} style={{ filter: `drop-shadow(0 0 4px ${night ? "#a5b4fc" : "#fbbf24"})` }} />
        <line x1="2" x2="42" y1="22.5" y2="22.5" stroke="rgba(255,255,255,.2)" />
      </svg>
      <div className="leading-tight">
        <div className="text-[11px] font-semibold" style={{ color }}>{s.session.replace("_", " ")}</div>
        <div className="num text-[10px] text-slate-400">{s.utc} UTC · {s.ist} IST</div>
      </div>
    </div>
  );
}

export function SocialPills({ small = false }: { small?: boolean }) {
  const pad = small ? "px-3 py-1 text-xs" : "px-3.5 py-1.5 text-xs";
  return (
    <div className="flex items-center gap-2">
      <Magnetic
        cursor="Join"
        onClick={() => openSocial("telegram")}
        className={`btn rounded-full border border-indigo-400/50 bg-indigo-500/15 text-indigo-100 shadow-[0_0_18px_rgba(99,102,241,.45)] hover:bg-indigo-500/30 ${pad}`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M21 3 3 10.5l6 2.5L11.5 20l3-4.500L19 19z" /></svg>
        {SOCIAL.telegram.label}
      </Magnetic>
      <Magnetic
        cursor="Visit"
        onClick={() => openSocial("website")}
        className={`btn rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-[0_0_18px_rgba(124,58,237,.45)] hover:brightness-110 ${pad}`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
        {SOCIAL.website.label}
      </Magnetic>
    </div>
  );
}

export function TopBar() {
  const { beginner, sound, toggle, set, wsConnected, dataSource } = useStore();
  const runScenario = async () => {
    const r = await post<{ ok: boolean; message?: string; instrument?: string }>("/api/demo/scenario", {});
    if (!r.ok) useStore.getState().pushToast({ level: "warning", title: "Scenario", message: r.message ?? "Unavailable" });
    else useStore.getState().set({ instrument: (r.instrument as never) ?? "XAUUSD" });
  };
  return (
    <header className="relative z-40 flex h-14 items-center gap-3 border-b border-white/[0.06] bg-space-900/70 px-4 backdrop-blur-xl">
      <Wordmark compact />
      <div className="ml-2 hidden items-center gap-2 md:flex">
        <ModePill />
        <span title={wsConnected ? "Live stream connected" : "Reconnecting"} className={`h-2 w-2 rounded-full ${wsConnected ? "bg-profit shadow-profit" : "bg-warn animate-pulse"}`} />
      </div>
      <div className="mx-auto hidden lg:block"><SessionBadge /></div>
      <div className="ml-auto flex items-center gap-2">
        <motion.button
          data-tour="scenario"
          data-cursor="Play"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          disabled={dataSource !== "demo"}
          onClick={runScenario}
          className="btn-primary px-3 py-1.5 text-xs"
        >
          ▶ Run Demo Scenario
        </motion.button>
        <div className="hidden xl:block"><SocialPills small /></div>
        <button onClick={() => toggle("beginner")} data-cursor="Toggle" className="btn-ghost px-2.5 py-1.5 text-xs">
          <span className={beginner ? "text-indigo-200" : "text-slate-500"}>Beginner</span>
          <span className="text-slate-600">/</span>
          <span className={!beginner ? "text-violet-200" : "text-slate-500"}>Pro</span>
        </button>
        <button onClick={() => toggle("sound")} data-cursor={sound ? "Mute" : "Sound"} aria-label="Toggle sound" className="btn-ghost px-2.5 py-1.5 text-xs">
          {sound ? "🔊" : "🔇"}
        </button>
        <button onClick={() => set({ paletteOpen: true })} data-cursor="Search" className="btn-ghost hidden px-2.5 py-1.5 font-mono text-[11px] md:inline-flex">
          Ctrl K
        </button>
      </div>
    </header>
  );
}
