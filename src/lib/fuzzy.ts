/**
 * Scores how well `query` matches `fields` (higher = more relevant, 0 = no match).
 * Earlier fields (e.g. title/code) carry higher weight than later fields (summary/subtitle).
 * Supports exact, prefix, substring, and typo-tolerant word matching.
 */
export function fuzzyScore(query: string, fields: string[]): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 1;

  const lowerFields = fields.map((f) => (f ?? "").toLowerCase());
  const fieldWords = lowerFields.map((lf) =>
    lf.split(/[^a-z0-9]+/).filter(Boolean)
  );

  let total = 0;
  for (const tok of tokens) {
    let bestTok = 0;
    for (let fi = 0; fi < lowerFields.length; fi++) {
      const lf = lowerFields[fi];
      if (!lf) continue;
      const weight = fi === 0 ? 3 : fi === 1 ? 2 : 1;

      if (lf === tok) {
        bestTok = Math.max(bestTok, 120 * weight);
        continue;
      }
      if (lf.startsWith(tok)) {
        bestTok = Math.max(bestTok, 95 * weight);
      } else if (lf.includes(tok)) {
        bestTok = Math.max(bestTok, 65 * weight);
      }

      for (const w of fieldWords[fi]) {
        if (w === tok) {
          bestTok = Math.max(bestTok, 105 * weight);
          break;
        }
        if (w.startsWith(tok)) {
          bestTok = Math.max(bestTok, 85 * weight);
          continue;
        }
        if (tok.length >= 4) {
          const maxEdits = tok.length >= 7 ? 2 : 1;
          if (Math.abs(w.length - tok.length) <= maxEdits) {
            const d = boundedLevenshtein(tok, w, maxEdits);
            if (d <= maxEdits) {
              bestTok = Math.max(bestTok, (45 - d * 12) * weight);
            }
          }
        }
        // Prefix-typo match: e.g. "cheet" -> "cheatsheet", "githb" -> "github"
        if (tok.length >= 3 && w.length >= tok.length) {
          const pref1 = w.slice(0, tok.length);
          const d1 = boundedLevenshtein(tok, pref1, 1);
          if (d1 <= 1) {
            bestTok = Math.max(bestTok, 38 * weight);
          } else if (w.length > tok.length) {
            const pref2 = w.slice(0, tok.length + 1);
            const d2 = boundedLevenshtein(tok, pref2, 1);
            if (d2 <= 1) {
              bestTok = Math.max(bestTok, 34 * weight);
            }
          }
        }
      }
      // Subsequence match for short abbreviations/partial typing (e.g. "ggh" -> "git and github")
      if (bestTok === 0 && tok.length >= 2 && tok.length <= 8 && isSubsequence(tok, lf)) {
        bestTok = Math.max(bestTok, 18 * weight);
      }
    }
    if (bestTok === 0) return 0;
    total += bestTok;
  }
  return total;
}

function isSubsequence(needle: string, haystack: string): boolean {
  let ni = 0;
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
    if (haystack[hi] === needle[ni]) ni++;
  }
  return ni === needle.length;
}

function boundedLevenshtein(a: string, b: string, maxDist: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  let prev = Array.from({ length: lb + 1 }, (_, j) => j);
  let curr = new Array<number>(lb + 1);
  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const m = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = m;
      if (m < rowMin) rowMin = m;
    }
    if (rowMin > maxDist) return maxDist + 1;
    [prev, curr] = [curr, prev];
  }
  return prev[lb];
}
