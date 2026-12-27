package ui

import (
	"image"
	"net/url"

	"campushive/mobile/internal/platform"
	"gioui.org/op/clip"
	"gioui.org/unit"
)

// dockClearance is the bottom padding needed so the last item in a scrollable
// list can be scrolled above the floating bottom navigation dock.
const dockClearance unit.Dp = 96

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
	if platform.HasEmbeddedWebView() {
		a.OpenWebView(rawURL, extractDomain(rawURL))
		return
	}
	if err := platform.OpenInApp(rawURL); err != nil {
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
