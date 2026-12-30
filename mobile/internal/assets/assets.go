package assets

import (
	"embed"
)

//go:embed thumbs/*.jpg
var thumbFS embed.FS

//go:embed campushive-logo-light.png
var brandLogoLightPNG []byte

//go:embed campushive-logo-dark.png
var brandLogoDarkPNG []byte

//go:embed campushive-mark-light.png
var brandMarkLightPNG []byte

//go:embed campushive-mark-dark.png
var brandMarkDarkPNG []byte

//go:embed NotoEmoji.ttf
var notoEmojiTTF []byte

// GetEmojiFont returns the embedded NotoEmoji TrueType font bytes.
func GetEmojiFont() []byte {
	return notoEmojiTTF
}

// GetBrandLogo returns the embedded transparent PNG bytes for the full CampusHive wordmark.
func GetBrandLogo(dark bool) []byte {
	if dark {
		return brandLogoDarkPNG
	}
	return brandLogoLightPNG
}

// GetBrandMark returns the embedded transparent PNG bytes for the square CampusHive icon mark.
func GetBrandMark(dark bool) []byte {
	if dark {
		return brandMarkDarkPNG
	}
	return brandMarkLightPNG
}

// GetThumb returns the embedded JPEG bytes for the given key (without .jpg extension).
func GetThumb(key string) ([]byte, bool) {
	if key == "" {
		return nil, false
	}
	b, err := thumbFS.ReadFile("thumbs/" + key + ".jpg")
	if err != nil {
		return nil, false
	}
	return b, true
}
