package updater

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"campushive/mobile/internal/platform"
	"campushive/mobile/internal/store"
	"gioui.org/app"
)

// AppVersion is injected at build time via -ldflags.
var AppVersion = "v1.0.35"

// CheckInterval controls how often automatic background checks run (every 2 days).
const CheckInterval = 48 * time.Hour

var releaseRepos = []string{
	"sujitkr268/Achievable",
	"anikchand461/Achievable",
}

type Status string

const (
	StatusIdle        Status = "idle"
	StatusChecking    Status = "checking"
	StatusAvailable   Status = "available"
	StatusDownloading Status = "downloading"
	StatusReady       Status = "ready"
	StatusUpToDate    Status = "uptodate"
	StatusError       Status = "error"
)

type State struct {
	Status          Status
	LatestVersion   string
	DownloadURL     string
	LocalPath       string
	Progress        float32
	DownloadedBytes int64
	TotalBytes      int64
	Error           string
}

type Updater struct {
	store    *store.Store
	onChange func()
	http     *http.Client

	mu    sync.RWMutex
	state State
}

func New(st *store.Store, onChange func()) *Updater {
	return &Updater{
		store:    st,
		onChange: onChange,
		http:     &http.Client{Timeout: 20 * time.Second},
		state:    State{Status: StatusIdle},
	}
}

func (u *Updater) State() State {
	u.mu.RLock()
	defer u.mu.RUnlock()
	return u.state
}

func (u *Updater) notify() {
	if u.onChange != nil {
		u.onChange()
	}
}

// StartChecks runs a one-time check when the app opens and schedules
// periodic background checks every 2 days.
func (u *Updater) StartChecks() {
	u.Check(false)
	go func() {
		t := time.NewTicker(CheckInterval)
		defer t.Stop()
		for range t.C {
			u.Check(false)
		}
	}()
}

// MaybeAutoCheck checks GitHub Releases if 2 days have elapsed since the last check.
func (u *Updater) MaybeAutoCheck() {
	last := u.store.Get().LastUpdateCheck
	if last > 0 && time.Since(time.Unix(last, 0)) < CheckInterval {
		return
	}
	u.Check(false)
}

// Check queries GitHub Releases for a newer APK and silently downloads it in the background.
func (u *Updater) Check(manual bool) {
	u.mu.Lock()
	if u.state.Status == StatusChecking || u.state.Status == StatusDownloading {
		u.mu.Unlock()
		return
	}
	u.state = State{Status: StatusChecking}
	u.mu.Unlock()
	if manual {
		u.notify()
	}

	go func() {
		ver, dlURL, err := u.fetchLatestRelease()
		if err != nil {
			u.mu.Lock()
			if manual {
				u.state = State{Status: StatusError, Error: err.Error()}
			} else {
				u.state = State{Status: StatusIdle}
			}
			u.mu.Unlock()
			u.notify()
			return
		}

		u.store.SetLastUpdateCheck(time.Now().Unix())

		if !isNewerVersion(ver, AppVersion) || dlURL == "" {
			u.mu.Lock()
			u.state = State{Status: StatusUpToDate, LatestVersion: ver}
			u.mu.Unlock()
			if manual {
				u.notify()
			}
			return
		}

		// Never auto-download updates on background checks; only notify that an update is available.
		if !manual {
			u.mu.Lock()
			u.state = State{
				Status:        StatusAvailable,
				LatestVersion: ver,
				DownloadURL:   dlURL,
			}
			u.mu.Unlock()
			u.notify()
			return
		}

		u.mu.Lock()
		u.state = State{
			Status:        StatusDownloading,
			LatestVersion: ver,
			DownloadURL:   dlURL,
		}
		u.mu.Unlock()
		u.notify()

		localPath, err := u.downloadAPK(dlURL)
		u.mu.Lock()
		if err != nil {
			if manual {
				u.state = State{Status: StatusError, LatestVersion: ver, DownloadURL: dlURL, Error: err.Error()}
			} else {
				u.state = State{Status: StatusIdle}
			}
		} else {
			u.state = State{
				Status:        StatusReady,
				LatestVersion: ver,
				DownloadURL:   dlURL,
				LocalPath:     localPath,
				Progress:      1,
			}
		}
		u.mu.Unlock()
		u.notify()
	}()
}

// Install launches the Android package installer directly for the downloaded APK.
func (u *Updater) Install() error {
	st := u.State()
	return platform.InstallAPK(st.LocalPath, st.DownloadURL)
}

func (u *Updater) fetchLatestRelease() (string, string, error) {
	var lastErr error
	var bestVer, bestURL string
	for _, repo := range releaseRepos {
		url := fmt.Sprintf("https://api.github.com/repos/%s/releases/latest", repo)
		req, err := http.NewRequest(http.MethodGet, url, nil)
		if err != nil {
			lastErr = err
			continue
		}
		req.Header.Set("Accept", "application/vnd.github+json")
		req.Header.Set("User-Agent", "CampusHive-Android")

		resp, err := u.http.Do(req)
		if err != nil {
			lastErr = err
			continue
		}
		var payload struct {
			TagName string `json:"tag_name"`
			Assets  []struct {
				Name               string `json:"name"`
				BrowserDownloadURL string `json:"browser_download_url"`
			} `json:"assets"`
		}
		err = json.NewDecoder(resp.Body).Decode(&payload)
		resp.Body.Close()
		if resp.StatusCode != http.StatusOK || err != nil {
			lastErr = fmt.Errorf("release check failed (%d)", resp.StatusCode)
			continue
		}
		for _, a := range payload.Assets {
			if strings.HasSuffix(strings.ToLower(a.Name), ".apk") && a.BrowserDownloadURL != "" {
				if bestVer == "" || isNewerVersion(payload.TagName, bestVer) {
					bestVer = payload.TagName
					bestURL = a.BrowserDownloadURL
				}
				break
			}
		}
	}
	if bestVer != "" && bestURL != "" {
		return bestVer, bestURL, nil
	}
	if lastErr == nil {
		lastErr = fmt.Errorf("no APK release found")
	}
	return "", "", lastErr
}

func (u *Updater) downloadAPK(dlURL string) (string, error) {
	dlClient := &http.Client{Timeout: 5 * time.Minute}
	req, err := http.NewRequest(http.MethodGet, dlURL, nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("User-Agent", "CampusHive-Android")

	resp, err := dlClient.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return "", fmt.Errorf("download failed (HTTP %d)", resp.StatusCode)
	}

	dir, err := app.DataDir()
	if err != nil || dir == "" {
		dir = os.TempDir()
	}
	updDir := filepath.Join(dir, "campushive", "updates")
	_ = os.MkdirAll(updDir, 0o755)
	dstPath := filepath.Join(updDir, "CampusHive.apk")
	tmpPath := dstPath + ".tmp"

	f, err := os.Create(tmpPath)
	if err != nil {
		return "", err
	}

	total := resp.ContentLength
	buf := make([]byte, 32*1024)
	var downloaded int64
	lastNotify := time.Now()

	for {
		n, rerr := resp.Body.Read(buf)
		if n > 0 {
			if _, werr := f.Write(buf[:n]); werr != nil {
				f.Close()
				_ = os.Remove(tmpPath)
				return "", werr
			}
			downloaded += int64(n)
			if time.Since(lastNotify) > 100*time.Millisecond {
				lastNotify = time.Now()
				u.mu.Lock()
				u.state.DownloadedBytes = downloaded
				u.state.TotalBytes = total
				if total > 0 {
					u.state.Progress = float32(downloaded) / float32(total)
				}
				u.mu.Unlock()
				u.notify()
			}
		}
		if rerr == io.EOF {
			break
		}
		if rerr != nil {
			f.Close()
			_ = os.Remove(tmpPath)
			return "", rerr
		}
	}
	if err := f.Close(); err != nil {
		_ = os.Remove(tmpPath)
		return "", err
	}
	if err := os.Rename(tmpPath, dstPath); err != nil {
		_ = os.Remove(tmpPath)
		return "", err
	}
	return dstPath, nil
}

func parseSemver(v string) [3]int {
	v = strings.TrimPrefix(strings.TrimSpace(v), "v")
	if idx := strings.IndexAny(v, "-+"); idx >= 0 {
		v = v[:idx]
	}
	parts := strings.Split(v, ".")
	var out [3]int
	for i := 0; i < 3 && i < len(parts); i++ {
		n, _ := strconv.Atoi(parts[i])
		out[i] = n
	}
	return out
}

func isNewerVersion(latest, current string) bool {
	if strings.TrimSpace(latest) == "" {
		return false
	}
	l := parseSemver(latest)
	c := parseSemver(current)
	for i := 0; i < 3; i++ {
		if l[i] != c[i] {
			return l[i] > c[i]
		}
	}
	return false
}
