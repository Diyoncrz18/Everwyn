/** The saved name, or the part of the email before the @ when there is none. */
export const displayName = (fullName: unknown, email: string) =>
  (typeof fullName === "string" && fullName.trim()) || email.split("@")[0];

/** First letter of the first and last word, with an emoji kept whole. */
export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return ends
    .map((word) => [...word][0])
    .join("")
    .toUpperCase();
}
