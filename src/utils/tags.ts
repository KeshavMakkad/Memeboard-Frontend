/** "Dank, #Animals, dank" -> ["dank", "animals"] (max 5, lowercased). */
export function parseTags(raw: string): string[] {
  const seen: string[] = [];
  for (const part of raw.split(',')) {
    const tag = part.trim().toLowerCase().replace(/^#/, '').slice(0, 32);
    if (tag && !seen.includes(tag)) seen.push(tag);
  }
  return seen.slice(0, 5);
}
