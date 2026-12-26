package ui

import (
	"image"
	"net/url"

	"campushive/mobile/internal/platform"
	"gioui.org/op/clip"
	"gioui.org/unit"
)

func bottomPad(idx, total int) unit.Dp {
	if idx == total {
		return 148
	}
	return 6
}

func clipRect(sz image.Point) clip.Op {
	return clip.Rect{Max: sz}.Op()
}

func openExternal(a *App, rawURL string) {
	if rawURL == "" {
		return
	}
	if err := platform.OpenURL(rawURL); err != nil {
		a.Toast("Could not open link: " + err.Error())
	}
}

func extractDomain(rawURL string) string {
	u, err := url.Parse(rawURL)
	if err != nil || u.Host == "" {
		return "community"
	}
	return u.Host
}
