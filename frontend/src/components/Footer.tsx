import { LogoMark } from "./Logo";
import { SOCIAL, openSocial } from "../config/social";

/** Footer on every screen: disclaimer, brand and social row. */
export function Footer() {
  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 flex h-8 items-center gap-3 border-t border-white/[0.06] bg-space-950/85 px-4 text-[11px] text-slate-400 backdrop-blur-xl">
      <LogoMark size={16} spin={false} />
      <span className="font-display font-semibold tracking-tight"><span className="text-white">Ryt</span><span className="grad-text">clouds</span></span>
      <span className="hidden sm:inline">{SOCIAL.brand}</span>
      <span className="mx-auto font-medium text-amber-200/90">Educational use only. Not financial advice. Trading involves risk of loss.</span>
      <button data-cursor="Join" onClick={() => openSocial("telegram")} className="hidden text-indigo-300 hover:text-indigo-200 md:inline">Telegram</button>
      <button data-cursor="Visit" onClick={() => openSocial("website")} className="hidden text-violet-300 hover:text-violet-200 md:inline">Website</button>
    </footer>
  );
}
