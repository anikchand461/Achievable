package ui

import "testing"

func TestFuzzyScore(t *testing.T) {
	exact := fuzzyScore("operating", "Operating Systems", "Core OS concepts")
	prefix := fuzzyScore("oper", "Operating Systems", "Core OS concepts")
	typo := fuzzyScore("operting", "Operating Systems", "Core OS concepts")
	miss := fuzzyScore("quantum", "Operating Systems", "Core OS concepts")

	if exact <= prefix || prefix <= typo || typo <= 0 {
		t.Fatalf("unexpected ranking order: exact=%d prefix=%d typo=%d", exact, prefix, typo)
	}
	if miss != 0 {
		t.Fatalf("expected 0 for non-matching query, got %d", miss)
	}
	if fuzzyScore("", "Anything") == 0 {
		t.Fatalf("expected empty query to match")
	}
	if fuzzyScore("data struct", "Data Structures & Algorithms", "CS core") == 0 {
		t.Fatalf("expected multi-token query to match")
	}
	if fuzzyScore("data missing", "Data Structures & Algorithms", "CS core") != 0 {
		t.Fatalf("expected missing second token to return 0")
	}
}
