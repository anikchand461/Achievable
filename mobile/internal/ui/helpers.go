package ui

import (
	"fmt"
	"image"
	"net/url"
	"strings"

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

func toInAppViewerURL(a *App, rawURL string) string {
	u, err := url.Parse(rawURL)
	if err != nil {
		return rawURL
	}
	host := strings.ToLower(u.Hostname())
	if host == "localhost" || host == "127.0.0.1" || host == "docs.google.com" || host == "mozilla.github.io" {
		return rawURL
	}
	if (host == "github.com" || host == "www.github.com") && strings.HasSuffix(strings.ToLower(u.Path), ".pdf") {
		parts := strings.Split(strings.TrimPrefix(u.Path, "/"), "/")
		if len(parts) >= 5 && parts[2] == "blob" {
			rawPDF := fmt.Sprintf("https://raw.githubusercontent.com/%s/%s/%s", parts[0], parts[1], strings.Join(parts[3:], "/"))
			return "https://mozilla.github.io/pdf.js/web/viewer.html?file=" + url.QueryEscape(rawPDF)
		}
	}
	if strings.HasSuffix(strings.ToLower(u.Path), ".pdf") {
		if host == "raw.githubusercontent.com" {
			return "https://mozilla.github.io/pdf.js/web/viewer.html?file=" + url.QueryEscape(rawURL)
		}
		backend := strings.TrimRight(a.store.Get().BackendURL, "/")
		if backend != "" {
			proxied := backend + "/api/pdf?url=" + url.QueryEscape(rawURL)
			return "https://mozilla.github.io/pdf.js/web/viewer.html?file=" + url.QueryEscape(proxied)
		}
		return "https://mozilla.github.io/pdf.js/web/viewer.html?file=" + url.QueryEscape(rawURL)
	}
	return rawURL
}

func openExternal(a *App, rawURL string) {
	if rawURL == "" {
		return
	}
	targetURL := toInAppViewerURL(a, rawURL)
	if platform.HasEmbeddedWebView() {
		a.OpenWebView(targetURL, extractDomain(rawURL))
		return
	}
	if err := platform.OpenInApp(targetURL); err != nil {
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
