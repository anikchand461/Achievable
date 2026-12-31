//go:build !android

package platform

import (
	"fmt"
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

// OpenInApp opens the given URL in the host OS's default browser on desktop.
func OpenInApp(rawURL string) error {
	return OpenURL(rawURL)
}

// HasEmbeddedWebView reports whether the platform supports an embedded WebView frame.
func HasEmbeddedWebView() bool { return false }

// ShowEmbeddedWebView is a no-op on desktop platforms.
func ShowEmbeddedWebView(_ string, _, _, _, _ int) bool { return false }

// HideEmbeddedWebView is a no-op on desktop platforms.
func HideEmbeddedWebView() {}

// WebViewGoBack is a no-op on desktop platforms.
func WebViewGoBack() bool { return false }

// WebViewHeader is a no-op on desktop platforms.
func WebViewHeader() string { return "" }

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

// ProductionFrontendURL is the deployed web app URL for share links.
var ProductionFrontendURL = "https://campushivee.vercel.app"

// DefaultFrontendURL returns the canonical web URL for sharing resources.
func DefaultFrontendURL() string {
	return ProductionFrontendURL
}

// ShareText is a no-op fallback on desktop platforms (clipboard handled in UI).
func ShareText(_ string) error { return nil }

// ConsumePendingDeepLink is a no-op on desktop platforms.
func ConsumePendingDeepLink() string { return "" }

// PickAvatarImage is unsupported on desktop platforms.
func PickAvatarImage() error {
	return fmt.Errorf("photo picker is available on Android")
}

// ConsumePickedAvatar is a no-op on desktop platforms.
func ConsumePickedAvatar() string { return "" }

// InstallAPK opens the downloaded APK path or fallback release URL on desktop.
func InstallAPK(apkPath, fallbackURL string) error {
	if fallbackURL != "" {
		return OpenURL(fallbackURL)
	}
	return OpenURL("file://" + apkPath)
}
