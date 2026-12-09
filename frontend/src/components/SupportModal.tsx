import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { useStore } from "../store/useStore";
import { LogoMark } from "./Logo";
import { SOCIAL, SUPPORT_SEEN_KEY, openSocial, safeStorage } from "../config/social";

/** "Join the Rytclouds community" modal: optional, never gates features, never verifies follows. */
export function SupportModal() {
  const open = useStore((s) => s.supportOpen);
  const set = useStore((s) => s.set);
  const [thanks, setThanks] = useState(false);
  const close = () => {
    safeStorage()?.setItem(SUPPORT_SEEN_KEY, "1");
    set({ supportOpen: false });
    window.setTimeout(() => setThanks(false), 400);
    if (!safeStorage()?.getItem("qp_tour_done")) window.setTimeout(() => set({ tourOpen: true }), 450);
  };
  const click = (k: "telegram" | "website") => {
    openSocial(k);
    safeStorage()?.setItem(SUPPORT_SEEN_KEY, "1");
    setThanks(true);
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[96] flex items-center justify-center bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="glass-strong w-[440px] max-w-[calc(100vw-32px)] p-7 text-center">
            <div className="mx-auto mb-3 w-fit"><LogoMark size={56} /></div>
            <h2 className="font-display text-2xl font-bold text-white">Join the Rytclouds community</h2>
            <p className="mt-2 text-sm text-slate-300">
              Rytclouds runs your trading desk around the clock. Join our Telegram to share strategies and get help,
              or visit rytclouds.in. Everything in the app stays unlocked either way.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button onClick={() => click("telegram")} data-cursor="Join"
                className="btn rounded-xl border border-indigo-400/50 bg-indigo-500/20 py-3 text-indigo-50 shadow-[0_0_22px_rgba(99,102,241,.45)] hover:bg-indigo-500/35">
                ✈ {SOCIAL.telegram.label}
              </button>
              <button onClick={() => click("website")} data-cursor="Visit"
                className="btn rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3 text-white shadow-[0_0_22px_rgba(124,58,237,.45)]">
                ☁ {SOCIAL.website.label}
              </button>
            </div>
            <AnimatePresence>
              {thanks && (
                <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 text-sm font-medium text-emerald-300">
                  Thanks! The link opened in a new tab.
                </motion.p>
              )}
            </AnimatePresence>
            <button onClick={close} className="mt-4 text-xs text-slate-400 underline-offset-4 hover:text-slate-200 hover:underline">
              {thanks ? "Continue to the desk" : "Skip for now"}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
