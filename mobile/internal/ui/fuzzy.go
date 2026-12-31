package ui

import (
	"strings"
	"unicode"
)

// fuzzyScore scores how well query matches the given fields (higher is better, 0 = no match).
// Earlier fields carry higher weight (e.g. Title/Code before Summary/Tags).
// Supports exact/prefix matches, substring matches, and typo-tolerant word edit distance.
func fuzzyScore(query string, fields ...string) int {
	q := strings.ToLower(strings.TrimSpace(query))
	if q == "" {
		return 1
	}
	tokens := strings.Fields(q)
	if len(tokens) == 0 {
		return 1
	}

	lowerFields := make([]string, len(fields))
	fieldWords := make([][]string, len(fields))
	for i, f := range fields {
		lf := strings.ToLower(f)
		lowerFields[i] = lf
		fieldWords[i] = splitSearchWords(lf)
	}

	total := 0
	for _, tok := range tokens {
		bestTok := 0
		for fi, lf := range lowerFields {
			if lf == "" {
				continue
			}
			// Earlier fields (Title, Code) get a boost over trailing fields.
			weight := 1
			if fi == 0 {
				weight = 3
			} else if fi == 1 {
				weight = 2
			}

			if lf == tok {
				if s := 120 * weight; s > bestTok {
					bestTok = s
				}
				continue
			}
			if strings.HasPrefix(lf, tok) {
				if s := 95 * weight; s > bestTok {
					bestTok = s
				}
			} else if strings.Contains(lf, tok) {
				if s := 65 * weight; s > bestTok {
					bestTok = s
				}
			}

			for _, w := range fieldWords[fi] {
				if w == tok {
					if s := 105 * weight; s > bestTok {
						bestTok = s
					}
					break
				}
				if strings.HasPrefix(w, tok) {
					if s := 85 * weight; s > bestTok {
						bestTok = s
					}
					continue
				}
				// Typo tolerance for tokens of length >= 4.
				if len(tok) >= 4 {
					maxEdits := 1
					if len(tok) >= 7 {
						maxEdits = 2
					}
					if absInt(len(w)-len(tok)) <= maxEdits {
						if d := boundedLevenshtein(tok, w, maxEdits); d <= maxEdits {
							s := (45 - d*12) * weight
							if s > bestTok {
								bestTok = s
							}
						}
					}
				}
				// Prefix-typo match: e.g. "cheet" -> "cheatsheet", "githb" -> "github"
				if len(tok) >= 3 && len(w) >= len(tok) {
					pref1 := w[:len(tok)]
					if boundedLevenshtein(tok, pref1, 1) <= 1 {
						if s := 38 * weight; s > bestTok {
							bestTok = s
						}
					} else if len(w) > len(tok) {
						pref2 := w[:len(tok)+1]
						if boundedLevenshtein(tok, pref2, 1) <= 1 {
							if s := 34 * weight; s > bestTok {
								bestTok = s
							}
						}
					}
				}
			}
			// Subsequence match for short abbreviations/partial typing
			if bestTok == 0 && len(tok) >= 2 && len(tok) <= 8 && isSubsequence(tok, lf) {
				if s := 18 * weight; s > bestTok {
					bestTok = s
				}
			}
		}
		if bestTok == 0 {
			return 0
		}
		total += bestTok
	}
	return total
}

func isSubsequence(needle, haystack string) bool {
	ni := 0
	for hi := 0; hi < len(haystack) && ni < len(needle); hi++ {
		if haystack[hi] == needle[ni] {
			ni++
		}
	}
	return ni == len(needle)
}

func splitSearchWords(s string) []string {
	return strings.FieldsFunc(s, func(r rune) bool {
		return !unicode.IsLetter(r) && !unicode.IsDigit(r)
	})
}

func absInt(x int) int {
	if x < 0 {
		return -x
	}
	return x
}

func boundedLevenshtein(a, b string, maxDist int) int {
	ra := []rune(a)
	rb := []rune(b)
	la, lb := len(ra), len(rb)
	if absInt(la-lb) > maxDist {
		return maxDist + 1
	}
	prev := make([]int, lb+1)
	curr := make([]int, lb+1)
	for j := 0; j <= lb; j++ {
		prev[j] = j
	}
	for i := 1; i <= la; i++ {
		curr[0] = i
		rowMin := curr[0]
		for j := 1; j <= lb; j++ {
			cost := 1
			if ra[i-1] == rb[j-1] {
				cost = 0
			}
			del := prev[j] + 1
			ins := curr[j-1] + 1
			sub := prev[j-1] + cost
			m := del
			if ins < m {
				m = ins
			}
			if sub < m {
				m = sub
			}
			curr[j] = m
			if m < rowMin {
				rowMin = m
			}
		}
		if rowMin > maxDist {
			return maxDist + 1
		}
		prev, curr = curr, prev
	}
	return prev[lb]
}
