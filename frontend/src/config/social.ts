/** Rytclouds brand + community links. Edit here only; every button in the app reads from this file. */
export const SOCIAL = {
  telegram: {
    label: "Join us on Telegram",
    url: "https://t.me/rytcloud",
  },
  website: {
    label: "Visit rytclouds.in",
    url: "https://rytclouds.in",
  },
  brand: "rytclouds.in",
  creator: "Rytclouds",
} as const;

export const SUPPORT_SEEN_KEY = "qp_support_seen";
export const SOCIAL_TOAST_KEY = "qp_social_toast_seen";

/** Open a brand link in a new tab. We never verify joins and never gate features. */
export function openSocial(kind: "telegram" | "website"): void {
  window.open(SOCIAL[kind].url, "_blank", "noopener,noreferrer");
}

export function safeStorage(): Storage | null {
  try {
    const s = window.localStorage;
    s.setItem("__qp", "1");
    s.removeItem("__qp");
    return s;
  } catch {
    return null;
  }
}
