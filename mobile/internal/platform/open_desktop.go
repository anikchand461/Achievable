//go:build !android

package platform

import (
	"image/color"
	"os/exec"
	"runtime"
)

// HandleWindowEvent is a no-op on desktop platforms.
func HandleWindowEvent(any) {}

// SetSystemBars is a no-op on desktop platforms.
func SetSystemBars(_, _ color.NRGBA) bool { return true }

// OpenURL opens the given URL in the host OS's default browser.
func OpenURL(rawURL string) error {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "darwin":
		cmd = exec.Command("open", rawURL)
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", rawURL)
	default:
		cmd = exec.Command("xdg-open", rawURL)
	}
	return cmd.Start()
}

// ProductionBackendURL can be set at build time via:
// -ldflags "-X campushive/mobile/internal/platform.ProductionBackendURL=https://your-backend.com"
var ProductionBackendURL = ""

// DefaultBackendURL returns the production backend URL if configured, else local dev.
func DefaultBackendURL() string {
	if ProductionBackendURL != "" {
		return ProductionBackendURL
	}
	return "http://127.0.0.1:8000"
}

// InstallAPK opens the downloaded APK path or fallback release URL on desktop.
func InstallAPK(apkPath, fallbackURL string) error {
	if fallbackURL != "" {
		return OpenURL(fallbackURL)
	}
	return OpenURL("file://" + apkPath)
}
