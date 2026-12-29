package store

import (
	"encoding/json"
	"os"
	"path/filepath"
	"sync"
	"time"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/platform"
	"gioui.org/app"
)

// CgpaRow represents a single subject row in the MAKAUT SGPA calculator.
type CgpaRow struct {
	Name    string  `json:"name"`
	Credits float64 `json:"credits"`
	Grade   string  `json:"grade"`
}

// SavedBookmark represents a saved PYQ, hackathon, or other non-resource item.
type SavedBookmark struct {
	Key      string `json:"key"`
	Kind     string `json:"kind"` // "pyq" | "hackathon"
	Title    string `json:"title"`
	Subtitle string `json:"subtitle"`
	URL      string `json:"url"`
	Meta     string `json:"meta,omitempty"`
}

// AppState is persisted locally in app.DataDir().
type AppState struct {
	BackendURL        string          `json:"backendUrl"`
	SessionToken      string          `json:"sessionToken"`
	CachedUser        *api.AuthUser   `json:"cachedUser,omitempty"`
	LastActiveAt      int64           `json:"lastActiveAt,omitempty"`
	DarkMode          bool            `json:"darkMode"`
	ThemePreset       string          `json:"themePreset"`
	LastUpdateCheck   int64           `json:"lastUpdateCheck,omitempty"`
	SavedSlugs        []string        `json:"savedSlugs"`
	SavedBookmarks    []SavedBookmark `json:"savedBookmarks,omitempty"`
	PathStepsDone     []string  `json:"pathStepsDone,omitempty"`
	ResearchStepsDone []string  `json:"researchStepsDone,omitempty"`
	CgpaRows          []CgpaRow `json:"cgpaRows"`

	// Stale-while-revalidate offline cache
	CachedPyqs       []api.PyqPaper    `json:"cachedPyqs,omitempty"`
	CachedHackathons []api.Hackathon   `json:"cachedHackathons,omitempty"`
	CachedNews       []api.NewsArticle `json:"cachedNews,omitempty"`
}

// Store manages thread-safe persistent app state.
type Store struct {
	mu    sync.RWMutex
	path  string
	state AppState
}

func defaultCgpaRows() []CgpaRow {
	return []CgpaRow{
		{Name: "Data Structures / Core 1", Credits: 3, Grade: "E"},
		{Name: "Operating Systems / Core 2", Credits: 3, Grade: "O"},
		{Name: "DBMS / Core 3", Credits: 3, Grade: "A"},
		{Name: "Core Lab", Credits: 2, Grade: "O"},
	}
}

// Load reads or initializes the persistent AppState.
func Load() *Store {
	dir, err := app.DataDir()
	if err != nil || dir == "" {
		dir = os.TempDir()
	}
	dir = filepath.Join(dir, "campushive")
	_ = os.MkdirAll(dir, 0o755)
	p := filepath.Join(dir, "state.json")

	s := &Store{
		path: p,
		state: AppState{
			BackendURL:  platform.DefaultBackendURL(),
			DarkMode:    true,
			ThemePreset: "indigo",
			CgpaRows:    defaultCgpaRows(),
		},
	}

	if raw, err := os.ReadFile(p); err == nil && len(raw) > 0 {
		var loaded AppState
		if json.Unmarshal(raw, &loaded) == nil {
			if loaded.BackendURL != "" {
				if platform.ProductionBackendURL != "" && (loaded.BackendURL == "http://10.0.2.2:8000" || loaded.BackendURL == "http://127.0.0.1:8000") {
					s.state.BackendURL = platform.ProductionBackendURL
				} else {
					s.state.BackendURL = loaded.BackendURL
				}
			}
			s.state.SessionToken = loaded.SessionToken
			s.state.CachedUser = loaded.CachedUser
			s.state.LastActiveAt = loaded.LastActiveAt
			s.state.DarkMode = loaded.DarkMode
			if loaded.ThemePreset != "" {
				s.state.ThemePreset = loaded.ThemePreset
			}
			s.state.LastUpdateCheck = loaded.LastUpdateCheck
			s.state.SavedSlugs = loaded.SavedSlugs
			s.state.SavedBookmarks = loaded.SavedBookmarks
			s.state.PathStepsDone = loaded.PathStepsDone
			s.state.ResearchStepsDone = loaded.ResearchStepsDone
			if len(loaded.CgpaRows) > 0 {
				s.state.CgpaRows = loaded.CgpaRows
			}
			s.state.CachedPyqs = loaded.CachedPyqs
			s.state.CachedHackathons = loaded.CachedHackathons
			s.state.CachedNews = loaded.CachedNews
		}
	}
	return s
}

func (s *Store) saveLocked() {
	raw, err := json.MarshalIndent(s.state, "", "  ")
	if err != nil {
		return
	}
	_ = os.WriteFile(s.path, raw, 0o600)
}

func (s *Store) Get() AppState {
	s.mu.RLock()
	defer s.mu.RUnlock()
	cp := s.state
	cp.SavedSlugs = append([]string(nil), s.state.SavedSlugs...)
	cp.SavedBookmarks = append([]SavedBookmark(nil), s.state.SavedBookmarks...)
	cp.PathStepsDone = append([]string(nil), s.state.PathStepsDone...)
	cp.ResearchStepsDone = append([]string(nil), s.state.ResearchStepsDone...)
	cp.CgpaRows = append([]CgpaRow(nil), s.state.CgpaRows...)
	cp.CachedPyqs = append([]api.PyqPaper(nil), s.state.CachedPyqs...)
	cp.CachedHackathons = append([]api.Hackathon(nil), s.state.CachedHackathons...)
	cp.CachedNews = append([]api.NewsArticle(nil), s.state.CachedNews...)
	return cp
}

func (s *Store) SetBackendURL(u string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.state.BackendURL = u
	s.saveLocked()
}

func (s *Store) SetToken(tok string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.state.SessionToken = tok
	if tok == "" {
		s.state.CachedUser = nil
		s.state.LastActiveAt = 0
	} else {
		s.state.LastActiveAt = time.Now().Unix()
	}
	s.saveLocked()
}

func (s *Store) SetCachedUser(user *api.AuthUser) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if user == nil {
		s.state.CachedUser = nil
	} else {
		cp := *user
		s.state.CachedUser = &cp
		s.state.LastActiveAt = time.Now().Unix()
	}
	s.saveLocked()
}

func (s *Store) TouchActivity() {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.state.SessionToken == "" {
		return
	}
	s.state.LastActiveAt = time.Now().Unix()
	s.saveLocked()
}

func (s *Store) SetDarkMode(dark bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.state.DarkMode = dark
	s.saveLocked()
}

func (s *Store) SetThemePreset(preset string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.state.ThemePreset = preset
	s.saveLocked()
}

func (s *Store) SetLastUpdateCheck(ts int64) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.state.LastUpdateCheck = ts
	s.saveLocked()
}

func (s *Store) SetCachedPyqs(papers []api.PyqPaper) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.state.CachedPyqs = append([]api.PyqPaper(nil), papers...)
	s.saveLocked()
}

func (s *Store) SetCachedHackathons(hacks []api.Hackathon) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.state.CachedHackathons = append([]api.Hackathon(nil), hacks...)
	s.saveLocked()
}

func (s *Store) SetCachedNews(articles []api.NewsArticle) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.state.CachedNews = append([]api.NewsArticle(nil), articles...)
	s.saveLocked()
}

func (s *Store) IsSaved(slug string) bool {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, x := range s.state.SavedSlugs {
		if x == slug {
			return true
		}
	}
	return false
}

func (s *Store) ToggleSaved(slug string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, x := range s.state.SavedSlugs {
		if x == slug {
			s.state.SavedSlugs = append(s.state.SavedSlugs[:i], s.state.SavedSlugs[i+1:]...)
			s.saveLocked()
			return false
		}
	}
	s.state.SavedSlugs = append(s.state.SavedSlugs, slug)
	s.saveLocked()
	return true
}

func (s *Store) ClearSaved() {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.state.SavedSlugs = nil
	s.state.SavedBookmarks = nil
	s.saveLocked()
}

func (s *Store) IsBookmarked(key string) bool {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, b := range s.state.SavedBookmarks {
		if b.Key == key {
			return true
		}
	}
	return false
}

func (s *Store) ToggleBookmark(item SavedBookmark) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, b := range s.state.SavedBookmarks {
		if b.Key == item.Key {
			s.state.SavedBookmarks = append(s.state.SavedBookmarks[:i], s.state.SavedBookmarks[i+1:]...)
			s.saveLocked()
			return false
		}
	}
	s.state.SavedBookmarks = append([]SavedBookmark{item}, s.state.SavedBookmarks...)
	s.saveLocked()
	return true
}

func (s *Store) TotalSavedCount() int {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return len(s.state.SavedSlugs) + len(s.state.SavedBookmarks)
}

func (s *Store) SavedSnapshot() ([]string, []SavedBookmark) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	slugs := append([]string(nil), s.state.SavedSlugs...)
	bms := append([]SavedBookmark(nil), s.state.SavedBookmarks...)
	return slugs, bms
}

func (s *Store) CachedHackathons() []api.Hackathon {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return append([]api.Hackathon(nil), s.state.CachedHackathons...)
}

func hasStringID(slice []string, id string) bool {
	for _, x := range slice {
		if x == id {
			return true
		}
	}
	return false
}

func toggleStringID(slice []string, id string) ([]string, bool) {
	for i, x := range slice {
		if x == id {
			return append(slice[:i], slice[i+1:]...), false
		}
	}
	return append(slice, id), true
}

func (s *Store) IsPathStepDone(id string) bool {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return hasStringID(s.state.PathStepsDone, id)
}

func (s *Store) TogglePathStep(id string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	var added bool
	s.state.PathStepsDone, added = toggleStringID(s.state.PathStepsDone, id)
	s.saveLocked()
	return added
}

func (s *Store) IsResearchStepDone(id string) bool {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return hasStringID(s.state.ResearchStepsDone, id)
}

func (s *Store) ToggleResearchStep(id string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	var added bool
	s.state.ResearchStepsDone, added = toggleStringID(s.state.ResearchStepsDone, id)
	s.saveLocked()
	return added
}

func (s *Store) SetCgpaRows(rows []CgpaRow) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.state.CgpaRows = append([]CgpaRow(nil), rows...)
	s.saveLocked()
}
