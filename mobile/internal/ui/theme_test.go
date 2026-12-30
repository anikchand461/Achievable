package ui

import (
	"testing"

	"campushive/mobile/internal/assets"
	"gioui.org/font/opentype"
)

func TestEmojiFontEmbedded(t *testing.T) {
	faces, err := opentype.ParseCollection(assets.GetEmojiFont())
	if err != nil {
		t.Fatalf("failed to parse embedded NotoEmoji font: %v", err)
	}
	if len(faces) == 0 {
		t.Fatalf("expected at least 1 font face from NotoEmoji.ttf")
	}
	th := NewTheme(true)
	if th == nil || th.Mat == nil || th.Mat.Shaper == nil {
		t.Fatalf("expected valid theme with shaper")
	}
}
