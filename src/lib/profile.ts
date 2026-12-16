type Names = { display_name?: unknown; full_name?: unknown };

/**
 * The name set in Everwyn, else the one from Google, else the start of the email.
 * Every Google login overwrites full_name, so Everwyn's own name is kept apart.
 */
export const displayName = (names: Names | undefined, email: string) =>
  [names?.display_name, names?.full_name]
    .map((name) => (typeof name === "string" ? name.trim() : ""))
    .find(Boolean) || email.split("@")[0];

/** First letter of the first and last word, with an emoji kept whole. */
export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return ends
    .map((word) => [...word][0])
    .join("")
    .toUpperCase();
}

/** Why the new password cannot be used, or null when it can. */
export function passwordProblem(
  current: string,
  next: string,
  repeat: string,
): string | null {
  if (next.length < 8) return "Password baru minimal 8 karakter.";
  if (next !== repeat) return "Ulangi password baru dengan sama persis.";
  if (next === current) return "Password baru harus berbeda dari yang lama.";
  return null;
}
