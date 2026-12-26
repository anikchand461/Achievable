package updater

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	"campushive/mobile/internal/platform"
	"campushive/mobile/internal/store"
)

// AppVersion is injected at build time via -ldflags.
var AppVersion = "v1.0.0"

// CheckInterval controls how often automatic background checks run (every 2 days).
const CheckInterval = 48 * time.Hour

var releaseRepos = []string{
	"sujitkr268/Achievable",
	"anikchand461/Achievable",
}

type Status string

const (
	StatusIdle      Status = "idle"
	StatusChecking  Status = "checking"
	StatusAvailable Status = "available"
	StatusUpToDate  Status = "uptodate"
	StatusError     Status = "error"
)

type State struct {
	Status        Status
	LatestVersion string
	DownloadURL   string
	Error         string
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

// Check queries GitHub Releases for a newer APK version without double-downloading.
func (u *Updater) Check(manual bool) {
	u.mu.Lock()
	if u.state.Status == StatusChecking {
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

		u.mu.Lock()
		u.state = State{
			Status:        StatusAvailable,
			LatestVersion: ver,
			DownloadURL:   dlURL,
		}
		u.mu.Unlock()
		u.notify()
	}()
}

// Install opens the GitHub Release APK download URL once in Android's downloader/installer.
func (u *Updater) Install() error {
	st := u.State()
	if st.DownloadURL == "" {
		return fmt.Errorf("no update URL available")
	}
	return platform.OpenURL(st.DownloadURL)
}

func (u *Updater) fetchLatestRelease() (string, string, error) {
	var lastErr error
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
				return payload.TagName, a.BrowserDownloadURL, nil
			}
		}
	}
	if lastErr == nil {
		lastErr = fmt.Errorf("no APK release found")
	}
	return "", "", lastErr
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
