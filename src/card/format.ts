/** Locale-aware formatting for the card. Kept free of Lit so it is unit-testable. */

const LABELS: Record<string, Record<string, string>> = {
  cs: { daily: "Včera", weekly: "7 dní", monthly: "30 dní" },
  en: { daily: "Yesterday", weekly: "Last 7 days", monthly: "Last 30 days" },
};

/** Czech (and some others) separate thousands with a non-breaking space. */
function normalize(text: string): string {
  return text.replace(/\u00a0|\u202f/g, " ");
}

export function formatStars(count: number, locale: string): string {
  return normalize(new Intl.NumberFormat(locale).format(count));
}

export function formatDelta(delta: number | null, locale: string): string {
  if (delta === null || delta === undefined) {
    return "";
  }
  return "+" + normalize(new Intl.NumberFormat(locale).format(delta));
}

export function clip(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut) + "…";
}

export function windowLabel(key: string, lang: string): string {
  return LABELS[lang]?.[key] ?? key;
}
