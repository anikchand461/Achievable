package assets

import (
	"embed"
)

//go:embed thumbs/*.jpg
var thumbFS embed.FS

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
