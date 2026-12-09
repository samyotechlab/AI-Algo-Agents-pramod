/** Rytclouds cloud mark: indigo→violet rounded tile with a white outlined cloud. */
export function LogoMark({ size = 36, spin = true }: { size?: number; spin?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id="ryt-g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#ryt-g)" />
      <path
        d="M22.5 18.5a3 3 0 0 0-3-3c-.15 0-.3.01-.44.04A4 4 0 0 0 11 17.5h-.25A2.75 2.75 0 1 0 10.75 23h11a2.5 2.5 0 0 0 .75-4.5z"
        fill="none"
        stroke="white"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={spin ? { animation: "ryt-float 4s ease-in-out infinite" } : undefined}
      />
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <LogoMark size={compact ? 30 : 40} />
      <div className="leading-none">
        <div className={`font-display font-bold tracking-tight ${compact ? "text-[17px]" : "text-2xl"}`}>
          <span className="text-white">Ryt</span>
          <span className="grad-text">clouds</span>
        </div>
        <div className={`text-slate-400 ${compact ? "text-[9.5px] mt-1" : "text-xs mt-1.5"}`}>
          Trade 24/7 without limits
        </div>
      </div>
    </div>
  );
}
