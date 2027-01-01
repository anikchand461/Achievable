package ui

import (
	"bytes"
	"context"
	"encoding/base64"
	"fmt"
	"image"
	"image/color"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"net/http"
	"net/url"
	"runtime"
	"strings"
	"sync"
	"time"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/data"
	"campushive/mobile/internal/platform"
	"campushive/mobile/internal/store"
	"campushive/mobile/internal/updater"
	"gioui.org/app"
	"gioui.org/font"
	"gioui.org/io/clipboard"
	"gioui.org/io/event"
	"gioui.org/io/key"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/op/clip"
	"gioui.org/op/paint"
	"gioui.org/unit"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type Tab int

const (
	TabExplore Tab = iota
	TabPaths
	TabSearch
	TabCampus
	TabMore
)

type SubScreen int

const (
	SubNone SubScreen = iota
	SubResourceDetail
	SubNews
	SubThisWeek
	SubSemesterMaterials
	SubSaved
	SubSubmit
	SubFeedback
	SubPrograms
	SubDeals
	SubAbout
	SubAdmin
	SubResearch
	SubSGPA
	SubLibrary
	SubCheatSheets
	SubTimer
	SubFun
	SubHackathons
	SubWebView
	SubAccount
)

type navEntry struct {
	tab       Tab
	sub       SubScreen
	detailRes data.Resource
	webURL    string
	webTitle  string
}

type App struct {
	win     *app.Window
	store   *store.Store
	client  *api.Client
	updater *updater.Updater
	th      *Theme

	mu          sync.Mutex
	user        *api.AuthUser
	checking    bool
	statusToast string
	toastStart  time.Time
	toastUntil  time.Time

	tab       Tab
	sub       SubScreen
	tabSub    [5]SubScreen
	detailRes data.Resource
	webURL     string
	webTitle   string
	webShowing bool
	webLastURL string
	webLastL   int
	webLastT   int
	webLastR   int
	webLastB   int
	lastInsets app.Insets
	history   []navEntry
	animStart     time.Time
	animDir       int // 1 = forward/right, -1 = back/left
	dockAnimStart  time.Time
	dockPrevTab    Tab
	dockHidden     bool
	dockSlideStart time.Time
	scrollAccum    int

	navBtns   [5]widget.Clickable
	backBtn   widget.Clickable
	avatarBtn widget.Clickable

	avatarMu     sync.Mutex
	avatarURL    string
	avatarImg    paint.ImageOp
	avatarLoaded bool

	login      *LoginScreen
	explore    *ExploreScreen
	paths      *PathsScreen
	search     *SearchScreen
	campus     *CampusScreen
	hackathons *HackathonsScreen
	more       *MoreScreen
	admin      *AdminScreen
	extras     *ExtrasScreen

	detailOpenBtn         widget.Clickable
	detailSaveBtn         widget.Clickable
	detailShareBtn        widget.Clickable
	detailList            widget.List
	detailRevMu           sync.Mutex
	detailReviews         []api.ResourceReview
	detailReviewsSlug     string
	detailReviewsLoading  bool
	detailRating          int
	detailStarBtns        [5]widget.Clickable
	detailReviewEd        widget.Editor
	detailReviewSubmitBtn widget.Clickable
	detailReviewDelBtns   []widget.Clickable
	topUpdBtn             widget.Clickable
	installUpdBtn         widget.Clickable
	dismissUpdBtn   widget.Clickable
	hideUpdBanner   bool
	barsSynced      bool
	lastStatusColor color.NRGBA
	lastNavColor    color.NRGBA
	miniGame        *MiniGame

	confirmOpen      bool
	confirmTitle     string
	confirmMsg       string
	confirmBtnLbl    string
	confirmOnOK      func()
	confirmStart     time.Time
	confirmOKBtn     widget.Clickable
	confirmCancelBtn widget.Clickable
	confirmBackdrop  widget.Clickable

	hbCancel context.CancelFunc
}

func NewApp(w *app.Window) *App {
	st := store.Load()
	cfg := st.Get()
	cl := api.NewClient(cfg.BackendURL, cfg.SessionToken)

	a := &App{
		win:          w,
		store:        st,
		client:       cl,
		th:           NewThemeFromPreset(cfg.ThemePreset, cfg.DarkMode),
		detailList:   widget.List{List: layout.List{Axis: layout.Vertical}},
		detailRating: 5,
		miniGame:     NewMiniGame(),
	}
	a.login = NewLoginScreen(a)
	a.explore = NewExploreScreen(a)
	a.paths = NewPathsScreen(a)
	a.search = NewSearchScreen(a)
	a.campus = NewCampusScreen(a)
	a.hackathons = NewHackathonsScreen(a)
	a.more = NewMoreScreen(a)
	a.admin = NewAdminScreen(a)
	a.extras = NewExtrasScreen(a)
	a.updater = updater.New(st, a.Invalidate)
	a.th.Thumbs = NewThumbCache(a.Invalidate)
	a.th.OnScroll = a.onListScroll

	a.checkSession()
	// Pre-warm the backend in background so cold-start latency is hidden.
	go func() { _, _ = cl.Health() }()
	a.updater.StartChecks()
	return a
}

func (a *App) SetTheme(m ThemeMode) {
	a.store.SetThemePreset(m.Preset)
	a.store.SetDarkMode(m.Dark)
	thumbs := a.th.Thumbs
	a.th = NewThemeFromPreset(m.Preset, m.Dark)
	a.th.Thumbs = thumbs
	a.th.OnScroll = a.onListScroll
	a.barsSynced = false
	a.Toast("Theme: " + m.Label)
}

func (a *App) onListScroll(delta int) {
	if a.sub == SubWebView {
		return
	}
	if delta <= -100 {
		if a.dockHidden && time.Since(a.dockSlideStart) > 180*time.Millisecond {
			a.dockHidden = false
			a.dockSlideStart = time.Now()
			a.Invalidate()
		}
		a.scrollAccum = 0
		return
	}
	if (delta > 0 && a.scrollAccum < 0) || (delta < 0 && a.scrollAccum > 0) {
		a.scrollAccum = 0
	}
	a.scrollAccum += delta
	if a.scrollAccum > 28 {
		a.scrollAccum = 0
		if !a.dockHidden && time.Since(a.dockSlideStart) > 180*time.Millisecond {
			a.dockHidden = true
			a.dockSlideStart = time.Now()
			a.Invalidate()
		}
	} else if a.scrollAccum < -18 {
		a.scrollAccum = 0
		if a.dockHidden && time.Since(a.dockSlideStart) > 180*time.Millisecond {
			a.dockHidden = false
			a.dockSlideStart = time.Now()
			a.Invalidate()
		}
	}
}

func (a *App) showDock() {
	a.scrollAccum = 0
	if a.dockHidden {
		a.dockHidden = false
		a.dockSlideStart = time.Now()
	}
}

func (a *App) CycleTheme() {
	a.SetTheme(NextThemeMode(a.th.Preset, a.th.Dark))
}

func (a *App) Invalidate() {
	a.win.Invalidate()
}

func (a *App) Toast(msg string) {
	now := time.Now()
	a.mu.Lock()
	a.statusToast = msg
	a.toastStart = now
	a.toastUntil = now.Add(2 * time.Second)
	a.mu.Unlock()
	a.Invalidate()
}

func (a *App) User() *api.AuthUser {
	a.mu.Lock()
	defer a.mu.Unlock()
	return a.user
}

func (a *App) SetUser(u *api.AuthUser) {
	a.mu.Lock()
	if u == nil {
		a.user = nil
	} else {
		cp := *u
		a.user = &cp
	}
	a.mu.Unlock()
	a.store.SetCachedUser(u)
	a.Invalidate()
}

func (a *App) HasAvatarImg() (paint.ImageOp, bool) {
	a.mu.Lock()
	defer a.mu.Unlock()
	return a.avatarImg, a.avatarLoaded
}

func (a *App) UpdateAvatarDataURL(dataURL string) {
	if strings.TrimSpace(dataURL) == "" {
		return
	}
	a.Toast("Updating profile photo...")
	go func() {
		savedURL, err := a.client.UpdateAvatar(dataURL)
		if err != nil {
			a.Toast(err.Error())
			return
		}
		if savedURL == "" {
			savedURL = dataURL
		}
		if cur := a.User(); cur != nil {
			next := *cur
			imgCopy := savedURL
			next.Image = &imgCopy
			a.SetUser(&next)
		}
		a.mu.Lock()
		a.avatarLoaded = false
		a.mu.Unlock()
		a.loadAvatar(savedURL)
		a.Toast("Profile photo updated")
	}()
}

const sessionInactivityTTL = 5 * 24 * time.Hour

func (a *App) checkSession() {
	cfg := a.store.Get()
	tok := cfg.SessionToken
	if tok == "" {
		return
	}

	// Require re-login after 5 days of inactivity.
	if cfg.LastActiveAt > 0 && time.Since(time.Unix(cfg.LastActiveAt, 0)) > sessionInactivityTTL {
		a.client.SetToken("")
		a.store.SetToken("")
		return
	}

	hadCachedUser := false
	if cfg.CachedUser != nil && cfg.CachedUser.Email != "" {
		cp := *cfg.CachedUser
		a.mu.Lock()
		a.user = &cp
		a.mu.Unlock()
		hadCachedUser = true
		a.store.TouchActivity()
		a.onAuthenticated()
	} else {
		a.mu.Lock()
		a.checking = true
		a.mu.Unlock()
	}

	go func() {
		u, err := a.client.Me()
		if err != nil && !api.IsAuthRejectedError(err) {
			// Retry once in case the backend was waking up from a cold start.
			time.Sleep(2 * time.Second)
			u, err = a.client.Me()
		}

		a.mu.Lock()
		a.checking = false
		if err == nil && u != nil {
			a.user = u
			a.mu.Unlock()
			a.store.SetCachedUser(u)
			if !hadCachedUser {
				a.onAuthenticated()
			}
			a.Invalidate()
			return
		}

		// Only log out if the backend explicitly rejected/invalidated the session.
		if (err == nil && u == nil) || api.IsAuthRejectedError(err) {
			a.user = nil
			a.mu.Unlock()
			a.client.SetToken("")
			a.store.SetToken("")
			a.Invalidate()
			return
		}

		// Transient network/server error: keep the cached session active.
		a.mu.Unlock()
		a.Invalidate()
	}()
}

func (a *App) onAuthenticated() {
	if u := a.User(); u != nil && u.Image != nil && *u.Image != "" {
		a.loadAvatar(*u.Image)
	}
	a.startHeartbeat()
	a.syncSavedFromCloud()
	a.explore.LoadSubmissions()
	a.campus.LoadAll()
	a.hackathons.LoadLive()
}

func (a *App) syncSavedFromCloud() {
	go func() {
		res, err := a.client.GetSaved()
		if err != nil || res == nil {
			return
		}
		hasRemote := res.UpdatedAt != nil && *res.UpdatedAt != ""
		mergedSlugs, mergedBookmarks, localHadExtra := a.store.MergeRemoteSaved(res.SavedSlugs, res.SavedBookmarks, hasRemote)
		if localHadExtra {
			_, _ = a.client.PutSaved(mergedSlugs, mergedBookmarks)
		}
		a.Invalidate()
	}()
}

func (a *App) PushSavedToCloud() {
	if a.User() == nil {
		return
	}
	slugs, bookmarks := a.store.SavedSnapshot()
	go func() {
		_, _ = a.client.PutSaved(slugs, bookmarks)
	}()
}

func (a *App) loadAvatar(rawURL string) {
	a.avatarMu.Lock()
	if rawURL == "" || a.avatarURL == rawURL {
		a.avatarMu.Unlock()
		return
	}
	a.avatarURL = rawURL
	a.avatarMu.Unlock()

	if strings.HasPrefix(rawURL, "data:image/") {
		if idx := strings.Index(rawURL, ";base64,"); idx != -1 {
			if raw, err := base64.StdEncoding.DecodeString(rawURL[idx+8:]); err == nil {
				if img, _, err := image.Decode(bytes.NewReader(raw)); err == nil {
					a.avatarMu.Lock()
					a.avatarImg = paint.NewImageOp(img)
					a.avatarLoaded = true
					a.avatarMu.Unlock()
					a.Invalidate()
					return
				}
			}
		}
	}

	go func() {
		cl := &http.Client{Timeout: 10 * time.Second}
		resp, err := cl.Get(rawURL)
		if err != nil {
			return
		}
		defer resp.Body.Close()
		img, _, err := image.Decode(resp.Body)
		if err != nil {
			return
		}
		a.avatarMu.Lock()
		a.avatarImg = paint.NewImageOp(img)
		a.avatarLoaded = true
		a.avatarMu.Unlock()
		a.Invalidate()
	}()
}

func (a *App) startHeartbeat() {
	if a.hbCancel != nil {
		a.hbCancel()
	}
	ctx, cancel := context.WithCancel(context.Background())
	a.hbCancel = cancel
	go func() {
		t := time.NewTicker(30 * time.Second)
		defer t.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-t.C:
				if a.User() != nil {
					_ = a.client.Heartbeat(30)
				}
			}
		}
	}()
}

func (a *App) SignOut() {
	if a.hbCancel != nil {
		a.hbCancel()
	}
	go func() { _ = a.client.Logout() }()
	a.client.SetToken("")
	a.store.SetToken("")
	a.mu.Lock()
	a.user = nil
	a.tab = TabExplore
	a.sub = SubNone
	a.tabSub = [5]SubScreen{}
	a.mu.Unlock()
	a.Invalidate()
}

func (a *App) triggerAnim(dir int) {
	a.animStart = time.Now()
	a.animDir = dir
	a.showDock()
	a.Invalidate()
}

// SelectTab switches to a top-level tab with dock/screen animation and redraws immediately.
func (a *App) SelectTab(tab Tab) {
	a.pushHistory()
	dir := 1
	if tab < a.tab {
		dir = -1
	}
	a.dockPrevTab = a.tab
	a.dockAnimStart = time.Now()
	a.tabSub[a.tab] = a.sub
	a.tab = tab
	a.sub = SubNone
	a.tabSub[tab] = SubNone
	a.triggerAnim(dir)
}

func (a *App) pushHistory() {
	cur := navEntry{tab: a.tab, sub: a.sub, detailRes: a.detailRes, webURL: a.webURL, webTitle: a.webTitle}
	if n := len(a.history); n > 0 && a.history[n-1].tab == cur.tab && a.history[n-1].sub == cur.sub && a.history[n-1].detailRes.Slug == cur.detailRes.Slug && a.history[n-1].webURL == cur.webURL {
		return
	}
	a.history = append(a.history, cur)
	if len(a.history) > 32 {
		a.history = a.history[len(a.history)-32:]
	}
}

func (a *App) Confirm(title, message, confirmLabel string, onConfirm func()) {
	a.confirmOpen = true
	a.confirmTitle = title
	a.confirmMsg = message
	a.confirmBtnLbl = confirmLabel
	a.confirmOnOK = onConfirm
	a.confirmStart = time.Now()
	a.Invalidate()
}

func (a *App) GoBack() bool {
	if a.confirmOpen {
		a.confirmOpen = false
		return true
	}
	if a.login != nil && a.login.showMenu {
		a.login.showMenu = false
		return true
	}
	if a.explore != nil && a.explore.showFilters {
		a.explore.showFilters = false
		return true
	}
	if a.campus != nil && a.campus.showAdd {
		a.campus.showAdd = false
		return true
	}
	if a.more != nil && a.more.themeSheet {
		a.more.themeSheet = false
		return true
	}
	if a.more != nil && a.more.pickerKind != "" {
		a.more.pickerKind = ""
		return true
	}
	if a.sub == SubWebView && platform.WebViewGoBack() {
		return true
	}
	if len(a.history) > 0 {
		prev := a.history[len(a.history)-1]
		a.history = a.history[:len(a.history)-1]
		a.tab = prev.tab
		a.sub = prev.sub
		a.tabSub[a.tab] = a.sub
		a.detailRes = prev.detailRes
		a.webURL = prev.webURL
		a.webTitle = prev.webTitle
		a.triggerAnim(-1)
		return true
	}
	if a.sub != SubNone {
		a.sub = SubNone
		a.tabSub[a.tab] = SubNone
		a.triggerAnim(-1)
		return true
	}
	if a.tab != TabExplore {
		a.tab = TabExplore
		a.triggerAnim(-1)
		return true
	}
	return false
}

func (a *App) OpenWebView(rawURL, title string) {
	a.pushHistory()
	a.webURL = rawURL
	a.webTitle = title
	a.sub = SubWebView
	a.tabSub[a.tab] = SubWebView
	a.triggerAnim(1)
	a.Invalidate()
}

func (a *App) loadDetailReviews(slug string) {
	a.detailRevMu.Lock()
	a.detailReviewsSlug = slug
	a.detailReviewsLoading = true
	a.detailReviews = nil
	a.detailRevMu.Unlock()
	go func() {
		revs, err := a.client.ListReviews(slug)
		a.detailRevMu.Lock()
		if a.detailReviewsSlug == slug {
			a.detailReviewsLoading = false
			if err == nil {
				a.detailReviews = revs
			}
		}
		a.detailRevMu.Unlock()
		a.Invalidate()
	}()
}

func (a *App) OpenResource(r data.Resource) {
	a.pushHistory()
	a.detailRes = r
	a.detailRating = 5
	a.detailReviewEd.SetText("")
	a.loadDetailReviews(r.Slug)
	a.sub = SubResourceDetail
	a.tabSub[a.tab] = SubResourceDetail
	a.triggerAnim(1)
	a.Invalidate()
}

func (a *App) OpenSub(sub SubScreen) {
	a.pushHistory()
	a.sub = sub
	a.tabSub[a.tab] = sub
	a.triggerAnim(1)
	switch sub {
	case SubSaved:
		a.syncSavedFromCloud()
	case SubNews:
		a.more.LoadNews()
	case SubPrograms:
		a.more.LoadPrograms()
		a.more.LoadIssues()
	case SubSubmit:
		a.explore.LoadSubmissions()
	case SubAdmin:
		a.admin.LoadAll()
	case SubAccount:
		a.more.InitAccountForm()
	}
	a.Invalidate()
}

func (a *App) CheckPendingDeepLink() {
	if pending := platform.ConsumePendingDeepLink(); pending != "" {
		a.handleDeepLink(pending)
	}
}

func (a *App) Layout(gtx layout.Context, insets app.Insets) layout.Dimensions {
	a.CheckPendingDeepLink()
	if picked := platform.ConsumePickedAvatar(); picked != "" {
		a.UpdateAvatarDataURL(picked)
	}
	statusCol := a.th.P.Bg
	navCol := a.th.P.Bg
	if !a.barsSynced || a.lastStatusColor != statusCol || a.lastNavColor != navCol {
		a.win.Option(
			app.StatusColor(statusCol),
			app.NavigationColor(navCol),
		)
		if platform.SetSystemBars(statusCol, navCol) {
			a.barsSynced = true
			a.lastStatusColor = statusCol
			a.lastNavColor = navCol
		}
	}
	// app.NewContext already offsets the ops and shrinks the layout constraints
	// by the system bar insets (e.Insets). Applying them again here created a
	// double status-bar gap above the top bar.
	paint.Fill(gtx.Ops, a.th.P.Bg)
	a.lastInsets = insets
	keyboardOpen := insets.Bottom > unit.Dp(80) || gtx.Constraints.Max.Y < gtx.Dp(520)
	if a.User() == nil || a.sub != SubWebView || a.bottomSheetOpen() || keyboardOpen {
		if a.webShowing {
			platform.HideEmbeddedWebView()
			a.webShowing = false
		}
	}
	return a.layoutRoot(gtx, keyboardOpen)
}

func (a *App) ShareLink(gtx layout.Context, title, shareURL string) {
	sharePayload := fmt.Sprintf("Check out %q on CampusHive:\n%s", title, shareURL)
	if err := platform.ShareText(sharePayload); err != nil || runtime.GOOS != "android" {
		gtx.Execute(clipboard.WriteCmd{
			Type: "text",
			Data: io.NopCloser(strings.NewReader(shareURL)),
		})
		a.Toast("Share link copied")
	}
}

func (a *App) handleDeepLink(rawURI string) {
	u, err := url.Parse(strings.TrimSpace(rawURI))
	if err != nil {
		return
	}
	if a.webShowing {
		platform.HideEmbeddedWebView()
		a.webShowing = false
	}
	if (u.Scheme == "campushive" && u.Host == "campus") || u.Path == "/campus" || strings.HasPrefix(u.Path, "/campus/") {
		pyqID := strings.TrimSpace(u.Query().Get("pyq"))
		a.pushHistory()
		a.tab = TabCampus
		a.sub = SubNone
		a.tabSub[TabCampus] = SubNone
		a.campus.OpenDeepLinkPyq(pyqID)
		a.triggerAnim(1)
		a.Invalidate()
		return
	}
	if (u.Scheme == "campushive" && u.Host == "hackathons") || u.Path == "/hackathons" || strings.HasPrefix(u.Path, "/hackathons/") {
		hackID := strings.TrimSpace(u.Query().Get("id"))
		a.pushHistory()
		a.tab = TabMore
		a.sub = SubHackathons
		a.tabSub[TabMore] = SubHackathons
		a.hackathons.OpenDeepLinkHackathon(hackID)
		a.triggerAnim(1)
		a.Invalidate()
		return
	}
	var slug string
	if u.Scheme == "campushive" && u.Host == "r" {
		slug = strings.Trim(u.Path, "/")
	} else if strings.HasPrefix(u.Path, "/r/") {
		slug = strings.Trim(strings.TrimPrefix(u.Path, "/r/"), "/")
	}
	if slug == "" {
		return
	}
	if idx := strings.IndexByte(slug, '/'); idx != -1 {
		slug = slug[:idx]
	}
	for _, res := range a.explore.combinedResources() {
		if res.Slug == slug {
			a.OpenResource(res)
			return
		}
	}
	if strings.HasPrefix(slug, "sub-") {
		a.explore.LoadSubmissions()
		go func() {
			subs, err := a.client.ListSubmissions()
			if err != nil {
				return
			}
			for _, s := range subs {
				if "sub-"+s.ID == slug {
					domain := s.URL
					if parsed, perr := url.Parse(s.URL); perr == nil && parsed.Host != "" {
						domain = strings.TrimPrefix(parsed.Host, "www.")
					}
					noteStr := ""
					if s.Note != nil {
						noteStr = *s.Note
					}
					addedBy := ""
					if s.SubmittedBy != nil {
						addedBy = *s.SubmittedBy
					}
					thumbStr := ""
					if s.ThumbnailURL != nil {
						thumbStr = *s.ThumbnailURL
					}
					a.OpenResource(data.Resource{
						Slug:         slug,
						Title:        s.Title,
						URL:          s.URL,
						Domain:       domain,
						Shelf:        s.Shelf,
						Type:         s.Type,
						Pricing:      s.Pricing,
						Summary:      noteStr,
						Review:       noteStr,
						Score:        8,
						AddedAt:      s.CreatedAt,
						AddedBy:      addedBy,
						ThumbnailURL: thumbStr,
					})
					return
				}
			}
		}()
	}
}

func (a *App) layoutRoot(gtx layout.Context, keyboardOpen bool) layout.Dimensions {

	// Intercept Android hardware back button and Escape key
	event.Op(gtx.Ops, a)
	for {
		ev, ok := gtx.Event(
			key.Filter{Name: key.NameBack},
			key.Filter{Name: key.NameEscape},
		)
		if !ok {
			break
		}
		if ke, ok := ev.(key.Event); ok && ke.State == key.Press {
			a.GoBack()
		}
	}

	if a.avatarBtn.Clicked(gtx) {
		if a.sub != SubAccount {
			a.OpenSub(SubAccount)
		}
	}
	if a.backBtn.Clicked(gtx) {
		a.GoBack()
	}
	for i := range a.navBtns {
		if a.navBtns[i].Clicked(gtx) {
			newTab := Tab(i)
			if newTab != a.tab {
				a.pushHistory()
				a.dockPrevTab = a.tab
				a.dockAnimStart = gtx.Now
				a.tabSub[a.tab] = a.sub
				dir := 1
				if newTab < a.tab {
					dir = -1
				}
				a.tab = newTab
				a.sub = a.tabSub[newTab]
				if a.sub == SubAccount {
					a.sub = SubNone
					a.tabSub[newTab] = SubNone
				}
				a.triggerAnim(dir)
			} else if a.sub != SubNone {
				a.pushHistory()
				a.dockPrevTab = a.tab
				a.dockAnimStart = gtx.Now
				a.sub = SubNone
				a.tabSub[a.tab] = SubNone
				a.triggerAnim(-1)
			}
		}
	}

	u := a.User()
	a.mu.Lock()
	checking := a.checking
	toast := a.statusToast
	toastStart := a.toastStart
	toastUntil := a.toastUntil
	toastValid := !toastUntil.IsZero() && time.Now().Before(toastUntil)
	a.mu.Unlock()

	if u == nil {
		if checking {
			return layout.Inset{Top: 48, Bottom: 24, Left: 20, Right: 20}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return a.th.BrandMark(gtx, 56)
					}),
					layout.Rigid(layout.Spacer{Height: 14}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return a.th.H2(gtx, "Connecting to CampusHive...")
					}),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return a.th.Caption(gtx, "Waking up the backend server — play while you wait!")
					}),
					layout.Rigid(layout.Spacer{Height: 20}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return a.miniGame.Layout(gtx, a.th)
					}),
				)
			})
		}
		return a.login.Layout(gtx)
	}

	if a.installUpdBtn.Clicked(gtx) {
		if err := a.updater.Install(); err != nil {
			a.Toast("Install error: " + err.Error())
		}
	}
	if a.dismissUpdBtn.Clicked(gtx) {
		a.hideUpdBanner = true
	}

	if !a.bottomSheetOpen() {
		a.th.ResetSheetAnim()
	}

	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return a.layoutTopBar(gtx, u)
				}),
				layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
					const animDur = 260 * time.Millisecond
					var offX int
					if !a.animStart.IsZero() {
						elapsed := gtx.Now.Sub(a.animStart)
						if elapsed < 0 {
							elapsed = 0
						}
						if elapsed < animDur {
							p := easeOutQuint(float32(elapsed) / float32(animDur))
							dist := gtx.Dp(36)
							if a.animDir < 0 {
								dist = -dist
							}
							offX = int(float32(dist) * (1 - p))
							gtx.Execute(op.InvalidateCmd{})
						}
					}
					tr := op.Offset(image.Pt(offX, 0)).Push(gtx.Ops)
					dims := a.layoutBody(gtx)
					tr.Pop()
					return dims
				}),
			)
		}),
		// Floating Pill Bottom Navigation Dock (hidden when soft keyboard or a bottom sheet is open)
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			if keyboardOpen || a.bottomSheetOpen() {
				return layout.Dimensions{}
			}
			gtx.Constraints.Min = gtx.Constraints.Max
			return layout.S.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return a.layoutFloatingDock(gtx)
			})
		}),
		layout.Stacked(func(gtx layout.Context) layout.Dimensions {
			if !toastValid || toast == "" {
				return layout.Dimensions{}
			}
			const anim = 220 * time.Millisecond
			sinceStart := gtx.Now.Sub(toastStart)
			if sinceStart < 0 {
				sinceStart = 0
			}
			untilEnd := toastUntil.Sub(gtx.Now)
			var alpha float32 = 1
			var slideY int
			if sinceStart < anim {
				p := easeOutQuint(float32(sinceStart) / float32(anim))
				alpha = p
				slideY = -int(float32(gtx.Dp(14)) * (1 - p))
				gtx.Execute(op.InvalidateCmd{})
			} else if untilEnd < anim {
				p := easeOutCubic(float32(untilEnd) / float32(anim))
				alpha = p
				slideY = -int(float32(gtx.Dp(14)) * (1 - p))
				gtx.Execute(op.InvalidateCmd{})
			} else {
				gtx.Execute(op.InvalidateCmd{At: toastUntil.Add(-anim)})
			}
			bg := a.th.P.Surface2
			bg.A = uint8(float32(bg.A) * alpha)
			border := a.th.P.Brand
			border.A = uint8(float32(border.A) * alpha)
			fg := a.th.P.Text
			fg.A = uint8(float32(fg.A) * alpha)

			tr := op.Offset(image.Pt(0, slideY)).Push(gtx.Ops)
			dims := layout.Inset{Top: 62, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return a.th.CardBg(gtx, 11, bg, border, func(gtx layout.Context) layout.Dimensions {
					l := material.Label(a.th.Mat, unit.Sp(13), toast)
					l.Color = fg
					return l.Layout(gtx)
				})
			})
			tr.Pop()
			return dims
		}),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return a.layoutConfirmDialog(gtx)
		}),
	)
}

func (a *App) layoutConfirmDialog(gtx layout.Context) layout.Dimensions {
	if !a.confirmOpen {
		return layout.Dimensions{}
	}
	if a.confirmCancelBtn.Clicked(gtx) || a.confirmBackdrop.Clicked(gtx) {
		a.confirmOpen = false
		return layout.Dimensions{}
	}
	if a.confirmOKBtn.Clicked(gtx) {
		fn := a.confirmOnOK
		a.confirmOpen = false
		a.confirmOnOK = nil
		if fn != nil {
			fn()
		}
		return layout.Dimensions{}
	}

	const animDur = 210 * time.Millisecond
	elapsed := gtx.Now.Sub(a.confirmStart)
	if elapsed < 0 {
		elapsed = 0
	}
	p := float32(1.0)
	if elapsed < animDur {
		p = easeOutQuint(float32(elapsed) / float32(animDur))
		gtx.Execute(op.InvalidateCmd{})
	}
	bgAlpha := uint8(150 * p)
	slideY := int(float32(gtx.Dp(26)) * (1 - p))
	th := a.th

	if !a.bottomSheetOpen() {
		a.th.ResetSheetAnim()
	}

	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return a.confirmBackdrop.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				fillBox(gtx, gtx.Constraints.Max, 0, color.NRGBA{A: bgAlpha})
				return layout.Dimensions{Size: gtx.Constraints.Max}
			})
		}),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			gtx.Constraints.Min = gtx.Constraints.Max
			return layout.Center.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				defer op.Offset(image.Pt(0, slideY)).Push(gtx.Ops).Pop()
				maxW := gtx.Dp(340)
				if gtx.Constraints.Max.X-gtx.Dp(32) < maxW {
					maxW = gtx.Constraints.Max.X - gtx.Dp(32)
				}
				gtx.Constraints.Max.X = maxW
				return th.Card(gtx, 20, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.H2(gtx, a.confirmTitle)
						}),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Muted(gtx, a.confirmMsg)
						}),
						layout.Rigid(layout.Spacer{Height: 16}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
								layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
									return th.SecondaryBtn(gtx, &a.confirmCancelBtn, "Cancel")
								}),
								layout.Rigid(layout.Spacer{Width: 10}.Layout),
								layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
									return th.DangerBtn(gtx, &a.confirmOKBtn, a.confirmBtnLbl)
								}),
							)
						}),
					)
				})
			})
		}),
	)
}

func userInitials(name, email string) string {
	parts := strings.Fields(strings.TrimSpace(name))
	if len(parts) >= 2 {
		return strings.ToUpper(parts[0][:1] + parts[1][:1])
	}
	if len(parts) == 1 && len(parts[0]) >= 1 {
		return strings.ToUpper(parts[0][:1])
	}
	if email != "" {
		return strings.ToUpper(email[:1])
	}
	return "U"
}

func (a *App) bottomSheetOpen() bool {
	if a.explore != nil && a.explore.showFilters {
		return true
	}
	if a.campus != nil && a.campus.showAdd {
		return true
	}
	if a.more != nil && (a.more.themeSheet || a.more.pickerKind != "") {
		return true
	}
	return false
}

func (a *App) tabAccent(tab Tab) color.NRGBA {
	switch tab {
	case TabPaths:
		return a.th.P.Success
	case TabSearch:
		return a.th.P.Cyan
	case TabCampus:
		return a.th.P.Warn
	default:
		return a.th.P.BrandText
	}
}

func (a *App) sectionAccent() color.NRGBA {
	switch a.sub {
	case SubHackathons, SubDeals:
		return a.th.P.Warn
	case SubNews, SubLibrary, SubResearch:
		return a.th.P.Cyan
	case SubTimer, SubSGPA, SubCheatSheets, SubPrograms, SubFun:
		return a.th.P.Success
	case SubNone:
		return a.tabAccent(a.tab)
	default:
		return a.th.P.BrandText
	}
}

// dockSlideFrac returns 0 when chrome is visible and 1 when hidden, easing across 240ms.
func (a *App) dockSlideFrac(gtx layout.Context) float32 {
	const slideDur = 240 * time.Millisecond
	slideFrac := float32(0.0)
	if a.dockHidden {
		slideFrac = 1.0
	}
	if !a.dockSlideStart.IsZero() {
		elapsed := gtx.Now.Sub(a.dockSlideStart)
		if elapsed < 0 {
			elapsed = 0
		}
		if elapsed < slideDur {
			t := float32(elapsed) / float32(slideDur)
			if a.dockHidden {
				slideFrac = easeOutQuint(t)
			} else {
				slideFrac = 1.0 - easeOutQuint(t)
			}
			gtx.Execute(op.InvalidateCmd{})
		}
	}
	return slideFrac
}

func (a *App) layoutTopBar(gtx layout.Context, u *api.AuthUser) layout.Dimensions {
	barH := gtx.Dp(56)
	slideFrac := a.dockSlideFrac(gtx)
	if a.sub == SubWebView {
		slideFrac = 0
	}
	visibleH := int(float32(barH) * (1.0 - slideFrac))
	if visibleH <= 0 {
		return layout.Dimensions{Size: image.Pt(gtx.Constraints.Max.X, 0)}
	}
	secAccent := a.sectionAccent()
	cl := clip.Rect{Max: image.Pt(gtx.Constraints.Max.X, visibleH)}.Push(gtx.Ops)
	off := op.Offset(image.Pt(0, visibleH-barH)).Push(gtx.Ops)
	dims := layout.Background{}.Layout(gtx,
		func(gtx layout.Context) layout.Dimensions {
			sz := image.Pt(gtx.Constraints.Max.X, barH)
			fillBox(gtx, sz, 0, blendColor(a.th.P.Surface, secAccent, 5))
			return layout.Dimensions{Size: sz}
		},
		func(gtx layout.Context) layout.Dimensions {
			gtx.Constraints.Min.Y = barH
			gtx.Constraints.Max.Y = barH
			return layout.Inset{Left: 16, Right: 12}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Center.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					gtx.Constraints.Min.Y = 0
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							if a.sub != SubNone {
								return a.backBtn.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									return layout.UniformInset(10).Layout(gtx, func(gtx layout.Context) layout.Dimensions {
										return a.th.BackArrow(gtx, a.th.P.Text, 22)
									})
								})
							}
							return a.th.BrandWordmark(gtx, 28)
						}),
						layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
							if a.sub == SubNone {
								return layout.Dimensions{Size: image.Pt(gtx.Constraints.Max.X, 0)}
							}
							title := "CampusHive"
							switch a.sub {
							case SubResourceDetail:
								title = "Resource"
							case SubNews:
								title = "Tech Feed"
							case SubThisWeek:
								title = "This Week"
							case SubSemesterMaterials:
								title = "Semester Materials"
							case SubSaved:
								title = "Saved"
							case SubSubmit:
								title = "Submit Resource"
							case SubFeedback:
								title = "Send Feedback"
							case SubPrograms:
								title = "Open Source"
							case SubDeals:
								title = "Student Deals"
							case SubAbout:
								title = "About"
							case SubAdmin:
								title = "Admin Console"
							case SubResearch:
								title = "Research Desk"
							case SubSGPA:
								title = "SGPA & Attendance"
							case SubLibrary:
								title = "Engineering Library"
							case SubCheatSheets:
								title = "Cheat Sheets"
							case SubTimer:
								title = "Study Timer"
							case SubFun:
								title = "Break Zone"
							case SubHackathons:
								title = "Hackathons"
							case SubAccount:
								title = "Account"
							case SubWebView:
								if hdr := platform.WebViewHeader(); hdr != "" {
									a.webTitle = hdr
								}
								if a.webTitle != "" {
									title = a.webTitle
								} else {
									title = "Web Viewer"
								}
							}
							l := material.Label(a.th.Mat, unit.Sp(17), title)
							l.Color = a.th.P.Text
							l.Font.Weight = font.Bold
							l.MaxLines = 1
							return l.Layout(gtx)
						}),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							updSt := a.updater.State()
							if updSt.Status != updater.StatusAvailable &&
								updSt.Status != updater.StatusDownloading &&
								updSt.Status != updater.StatusReady {
								return layout.Dimensions{}
							}
							if a.topUpdBtn.Clicked(gtx) {
								switch updSt.Status {
								case updater.StatusReady:
									if err := a.updater.Install(); err != nil {
										a.Toast("Install error: " + err.Error())
									}
								case updater.StatusAvailable:
									a.updater.Check(true)
								case updater.StatusDownloading:
									if a.sub != SubAccount {
										a.OpenSub(SubAccount)
									}
								}
							}
							lbl := "Update now"
							progress := float32(0)
							if updSt.Status == updater.StatusDownloading {
								progress = updSt.Progress
								if progress < 0 {
									progress = 0
								} else if progress > 1 {
									progress = 1
								}
								lbl = fmt.Sprintf("Updating %d%%", int(progress*100))
							} else if updSt.Status == updater.StatusReady {
								progress = 1
								lbl = "Install update"
							}
							fg := a.th.P.BrandText
							if progress >= 0.55 {
								fg = a.th.P.White
							}
							return layout.Inset{Right: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return a.topUpdBtn.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									return layout.Background{}.Layout(gtx,
										func(gtx layout.Context) layout.Dimensions {
											sz := gtx.Constraints.Min
											rad := sz.Y / 2
											defer clip.UniformRRect(image.Rectangle{Max: sz}, rad).Push(gtx.Ops).Pop()
											paint.Fill(gtx.Ops, a.th.P.BrandSoft)
											if progress > 0 {
												fillW := int(float32(sz.X) * progress)
												if fillW > 0 {
													paint.FillShape(gtx.Ops, a.th.P.Brand, clip.Rect{Max: image.Pt(fillW, sz.Y)}.Op())
												}
											}
											return layout.Dimensions{Size: sz}
										},
										func(gtx layout.Context) layout.Dimensions {
											return layout.Inset{Top: 5, Bottom: 5, Left: 10, Right: 10}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
												l := material.Caption(a.th.Mat, lbl)
												l.Color = fg
												l.Font.Weight = font.SemiBold
												return l.Layout(gtx)
											})
										},
									)
								})
							})
						}),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							initials := userInitials(u.Name, u.Email)
							a.avatarMu.Lock()
							hasImg := a.avatarLoaded
							imgOp := a.avatarImg
							a.avatarMu.Unlock()

							return a.avatarBtn.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								touch := gtx.Dp(48)
								circ := gtx.Dp(34)
								return layout.Stack{Alignment: layout.Center}.Layout(gtx,
									layout.Expanded(func(gtx layout.Context) layout.Dimensions {
										return layout.Dimensions{Size: image.Pt(touch, touch)}
									}),
									layout.Stacked(func(gtx layout.Context) layout.Dimensions {
										if hasImg {
											cl := clip.Ellipse{Max: image.Pt(circ, circ)}.Push(gtx.Ops)
											dims := widget.Image{Src: imgOp, Fit: widget.Cover}.Layout(layout.Context{
												Ops:         gtx.Ops,
												Now:         gtx.Now,
												Metric:      gtx.Metric,
												Constraints: layout.Exact(image.Pt(circ, circ)),
											})
											cl.Pop()
											strokeBox(gtx, image.Pt(circ, circ), 17, hairlineBorder(a.th.P.Line), 1)
											return dims
										}
										return layout.Stack{Alignment: layout.Center}.Layout(gtx,
											layout.Expanded(func(gtx layout.Context) layout.Dimensions {
												paint.FillShape(gtx.Ops, a.th.P.BrandSoft, clip.Ellipse{Max: image.Pt(circ, circ)}.Op(gtx.Ops))
												return layout.Dimensions{Size: image.Pt(circ, circ)}
											}),
											layout.Stacked(func(gtx layout.Context) layout.Dimensions {
												l := material.Caption(a.th.Mat, initials)
												l.Color = a.th.P.BrandText
												l.Font.Weight = font.Bold
												return l.Layout(gtx)
											}),
										)
									}),
									layout.Stacked(func(gtx layout.Context) layout.Dimensions {
										if u.College == nil || strings.TrimSpace(*u.College) == "" ||
											u.RollNumber == nil || strings.TrimSpace(*u.RollNumber) == "" {
											return layout.Dimensions{}
										}
										// Small verified tick badge anchored at the bottom-right corner of the avatar.
										badgeWrap := gtx.Dp(16)
										off := op.Offset(image.Pt(gtx.Dp(11), gtx.Dp(11))).Push(gtx.Ops)
										paint.FillShape(gtx.Ops, a.th.P.Surface, clip.Ellipse{Max: image.Pt(badgeWrap, badgeWrap)}.Op(gtx.Ops))
										bOff := op.Offset(image.Pt(gtx.Dp(1), gtx.Dp(1))).Push(gtx.Ops)
										a.th.VerifiedBadge(gtx, 14)
										bOff.Pop()
										off.Pop()
										return layout.Dimensions{}
									}),
								)
							})
						}),
					)
				})
			})
		},
	)
	off.Pop()
	cl.Pop()
	return layout.Dimensions{Size: image.Pt(dims.Size.X, visibleH)}
}

func (a *App) layoutBody(gtx layout.Context) layout.Dimensions {
	switch a.sub {
	case SubResourceDetail:
		return a.layoutResourceDetail(gtx)
	case SubNews:
		return a.more.LayoutNews(gtx)
	case SubThisWeek:
		return a.more.LayoutThisWeek(gtx)
	case SubSemesterMaterials:
		return a.more.LayoutSemesterMaterials(gtx)
	case SubSaved:
		return a.more.LayoutSaved(gtx)
	case SubSubmit:
		return a.more.LayoutSubmit(gtx)
	case SubFeedback:
		return a.more.LayoutFeedback(gtx)
	case SubPrograms:
		return a.more.LayoutPrograms(gtx)
	case SubDeals:
		return a.more.LayoutDeals(gtx)
	case SubAbout:
		return a.more.LayoutAbout(gtx)
	case SubAdmin:
		return a.admin.Layout(gtx)
	case SubResearch:
		return a.extras.LayoutResearch(gtx)
	case SubSGPA:
		return a.extras.LayoutSGPA(gtx)
	case SubLibrary:
		return a.extras.LayoutLibrary(gtx)
	case SubCheatSheets:
		return a.extras.LayoutCheatSheets(gtx)
	case SubTimer:
		return a.extras.LayoutTimer(gtx)
	case SubFun:
		return a.extras.LayoutFun(gtx)
	case SubHackathons:
		return a.hackathons.Layout(gtx)
	case SubAccount:
		return a.more.LayoutAccount(gtx)
	case SubWebView:
		if !a.bottomSheetOpen() {
			left := gtx.Dp(a.lastInsets.Left) + gtx.Dp(10)
			top := gtx.Dp(a.lastInsets.Top) + gtx.Dp(56) + gtx.Dp(6)
			right := gtx.Dp(a.lastInsets.Left) + gtx.Constraints.Max.X - gtx.Dp(10)
			bottom := gtx.Dp(a.lastInsets.Top) + gtx.Dp(56) + gtx.Constraints.Max.Y - gtx.Dp(78)
			if right > left && bottom > top {
				if !a.webShowing || a.webLastURL != a.webURL || a.webLastL != left || a.webLastT != top || a.webLastR != right || a.webLastB != bottom {
					if platform.ShowEmbeddedWebView(a.webURL, left, top, right, bottom) {
						a.webShowing = true
						a.webLastURL = a.webURL
						a.webLastL, a.webLastT, a.webLastR, a.webLastB = left, top, right, bottom
					}
				}
			}
		}
		return layout.Dimensions{Size: gtx.Constraints.Max}
	}

	switch a.tab {
	case TabExplore:
		return a.explore.Layout(gtx)
	case TabPaths:
		return a.paths.Layout(gtx)
	case TabSearch:
		return a.search.Layout(gtx)
	case TabCampus:
		return a.campus.Layout(gtx)
	case TabMore:
		return a.more.LayoutHub(gtx)
	}
	return layout.Dimensions{}
}

func easeOutBack(t float32) float32 {
	if t <= 0 {
		return 0
	}
	if t >= 1 {
		return 1
	}
	const c1 = 1.15
	const c3 = c1 + 1
	u := t - 1
	return 1 + c3*u*u*u + c1*u*u
}

func (a *App) layoutFloatingDock(gtx layout.Context) layout.Dimensions {
	labels := [5]string{"Explore", "Paths", "Search", "PYQ", "More"}
	const dockDur = 260 * time.Millisecond
	springP := float32(1.0)
	if !a.dockAnimStart.IsZero() {
		elapsed := gtx.Now.Sub(a.dockAnimStart)
		if elapsed < 0 {
			elapsed = 0
		}
		if elapsed < dockDur {
			springP = easeOutBack(float32(elapsed) / float32(dockDur))
			gtx.Execute(op.InvalidateCmd{})
		}
	}

	slideFrac := a.dockSlideFrac(gtx)
	if slideFrac >= 0.99 && a.dockHidden {
		return layout.Dimensions{}
	}
	slideOffset := op.Offset(image.Pt(0, int(float32(gtx.Dp(96))*slideFrac))).Push(gtx.Ops)
	defer slideOffset.Pop()

	return layout.Inset{Bottom: 14, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		gtx.Constraints.Min.X = gtx.Constraints.Max.X
		return layout.Background{}.Layout(gtx,
			func(gtx layout.Context) layout.Dimensions {
				sz := gtx.Constraints.Min
				// Deeper elevation shadow + translucent glass + stronger top-edge rim for floating Z-plane
				drawSoftShadow(gtx, sz, 28, a.th.Dark)
				glassTop := color.NRGBA{R: 222, G: 233, B: 242, A: 236}
				glassBot := color.NRGBA{R: 204, G: 218, B: 230, A: 242}
				topRim := color.NRGBA{R: 255, G: 255, B: 255, A: 210}
				botBorder := color.NRGBA{R: 85, G: 110, B: 130, A: 110}
				if a.th.Dark {
					glassTop = color.NRGBA{R: 26, G: 41, B: 56, A: 238}
					glassBot = color.NRGBA{R: 13, G: 22, B: 32, A: 244}
					topRim = color.NRGBA{R: 255, G: 255, B: 255, A: 44}
					botBorder = color.NRGBA{R: 0, G: 0, B: 0, A: 115}
				}
				gradientFillBox(gtx, sz, 28, glassTop, glassBot)
				strokeBox(gtx, sz, 28, botBorder, 1)
				topBand := clip.Rect{Max: image.Pt(sz.X, gtx.Dp(16))}.Push(gtx.Ops)
				tr := op.Offset(image.Pt(1, 1)).Push(gtx.Ops)
				inSz := image.Pt(sz.X-2, sz.Y-2)
				rr := clip.UniformRRect(image.Rectangle{Max: inSz}, gtx.Dp(27))
				paint.FillShape(gtx.Ops, topRim, clip.Stroke{Path: rr.Path(gtx.Ops), Width: 1.5}.Op())
				tr.Pop()
				topBand.Pop()
				return layout.Dimensions{Size: sz}
			},
			func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Top: 6, Bottom: 6, Left: 8, Right: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					totalW := gtx.Constraints.Max.X
					slotW := float32(totalW) / 5.0

					// Sliding Liquid BrandSoft Pill behind the active tab
					if a.sub == SubNone {
						fromIdx := float32(a.dockPrevTab)
						toIdx := float32(a.tab)
						curIdx := fromIdx + (toIdx-fromIdx)*springP
						pillW := int(slotW) - gtx.Dp(4)
						if pillW < gtx.Dp(40) {
							pillW = gtx.Dp(40)
						}
						pillH := gtx.Dp(44)
						pillX := int(curIdx*slotW + (slotW-float32(pillW))/2)
						if pillX < 0 {
							pillX = 0
						}
						if pillX+pillW > totalW {
							pillX = totalW - pillW
						}
						off := op.Offset(image.Pt(pillX, 0)).Push(gtx.Ops)
						tabCol := a.tabAccent(a.tab)
						pillBg := tabCol
						pillBg.A = 38
						fillBox(gtx, image.Pt(pillW, pillH), 22, pillBg)
						pillBorder := tabCol
						pillBorder.A = 95
						strokeBox(gtx, image.Pt(pillW, pillH), 22, pillBorder, 1)
						off.Pop()
					}

					children := make([]layout.FlexChild, 5)
					for i := range 5 {
						idx := i
						active := a.sub == SubNone && a.tab == Tab(idx)
						children[idx] = layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
							return a.navBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								fg := a.th.P.Muted
								if active {
									fg = a.tabAccent(Tab(idx))
								}
								return layout.Inset{Top: 6, Bottom: 6, Left: 2, Right: 2}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									return layout.Center.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
										hasUpdateDot := idx == int(TabMore) && a.updater.State().Status == updater.StatusReady
										drawIconWithDot := func(gtx layout.Context, sz unit.Dp) layout.Dimensions {
											if !hasUpdateDot {
												return a.th.NavIcon(gtx, idx, fg, sz)
											}
											return layout.Stack{Alignment: layout.NE}.Layout(gtx,
												layout.Stacked(func(gtx layout.Context) layout.Dimensions {
													return a.th.NavIcon(gtx, idx, fg, sz)
												}),
												layout.Stacked(func(gtx layout.Context) layout.Dimensions {
													d := gtx.Dp(7)
													paint.FillShape(gtx.Ops, a.th.P.Success, clip.Ellipse{Max: image.Pt(d, d)}.Op(gtx.Ops))
													return layout.Dimensions{Size: image.Pt(d, d)}
												}),
											)
										}
										lift := 0
										if active {
											clampedP := springP
											if clampedP > 1.15 {
												clampedP = 1.15
											}
											lift = -int(float32(gtx.Dp(2)) * clampedP)
										}
										tr := op.Offset(image.Pt(0, lift)).Push(gtx.Ops)
										dims := layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return drawIconWithDot(gtx, 19)
											}),
											layout.Rigid(layout.Spacer{Height: 2}.Layout),
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												l := material.Label(a.th.Mat, unit.Sp(10), labels[idx])
												l.Color = fg
												if active {
													l.Font.Weight = font.SemiBold
												}
												l.MaxLines = 1
												return l.Layout(gtx)
											}),
										)
										tr.Pop()
										return dims
									})
								})
							})
						})
					}
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx, children...)
				})
			},
		)
	})
}

func (a *App) layoutResourceDetail(gtx layout.Context) layout.Dimensions {
	r := a.detailRes
	saved := a.store.IsSaved(r.Slug)
	if a.detailOpenBtn.Clicked(gtx) {
		openExternal(a, r.URL)
	}
	if a.detailSaveBtn.Clicked(gtx) {
		nowSaved := a.store.ToggleSaved(r.Slug)
		a.PushSavedToCloud()
		if nowSaved {
			a.Toast("Saved to bookmarks")
		} else {
			a.Toast("Removed from bookmarks")
		}
	}
	if a.detailShareBtn.Clicked(gtx) {
		shareURL := fmt.Sprintf("%s/r/%s", platform.DefaultFrontendURL(), url.PathEscape(r.Slug))
		a.ShareLink(gtx, r.Title, shareURL)
	}

	for i := range a.detailStarBtns {
		if a.detailStarBtns[i].Clicked(gtx) {
			a.detailRating = i + 1
		}
	}
	if a.detailReviewSubmitBtn.Clicked(gtx) {
		comment := strings.TrimSpace(a.detailReviewEd.Text())
		if comment == "" {
			a.Toast("Please write a review before posting")
		} else {
			rating := a.detailRating
			if rating < 1 || rating > 5 {
				rating = 5
			}
			slug := r.Slug
			go func() {
				rev, err := a.client.CreateReview(slug, rating, comment)
				if err != nil {
					a.Toast(err.Error())
					return
				}
				if rev != nil {
					a.detailReviewEd.SetText("")
					a.detailRevMu.Lock()
					if a.detailReviewsSlug == slug {
						a.detailReviews = append([]api.ResourceReview{*rev}, a.detailReviews...)
					}
					a.detailRevMu.Unlock()
					a.Toast("Review posted")
					a.Invalidate()
				}
			}()
		}
	}

	a.detailRevMu.Lock()
	if a.detailReviewsSlug != r.Slug && !a.detailReviewsLoading {
		a.detailRevMu.Unlock()
		a.loadDetailReviews(r.Slug)
		a.detailRevMu.Lock()
	}
	reviews := append([]api.ResourceReview(nil), a.detailReviews...)
	reviewsLoading := a.detailReviewsLoading
	a.detailRevMu.Unlock()

	if len(a.detailReviewDelBtns) < len(reviews) {
		a.detailReviewDelBtns = make([]widget.Clickable, len(reviews))
	}
	u := a.User()
	isOwner := u != nil && u.IsOwner
	if isOwner {
		for i, rev := range reviews {
			rev := rev
			if a.detailReviewDelBtns[i].Clicked(gtx) {
				a.Confirm("Delete review?", "Remove review by "+rev.UserName+"?", "Delete", func() {
					go func() {
						if err := a.client.DeleteReview(rev.ID); err != nil {
							a.Toast(err.Error())
							return
						}
						a.detailRevMu.Lock()
						filtered := a.detailReviews[:0]
						for _, cur := range a.detailReviews {
							if cur.ID != rev.ID {
								filtered = append(filtered, cur)
							}
						}
						a.detailReviews = filtered
						a.detailRevMu.Unlock()
						a.Toast("Deleted review")
						a.Invalidate()
					}()
				})
			}
		}
	}

	return a.th.List(gtx, &a.detailList, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 16, Bottom: 96, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			children := []layout.FlexChild{
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return a.th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return a.th.Badge(gtx, fmt.Sprintf("%s · %s · %s", data.ShelfName(r.Shelf), r.Type, r.Pricing), a.th.P.BrandSoft, a.th.P.BrandText)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return a.th.H1(gtx, r.Title)
							}),
							layout.Rigid(layout.Spacer{Height: 4}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								addedBy := r.AddedBy
								if addedBy == "" {
									addedBy = "CampusHive"
								}
								return a.th.Caption(gtx, fmt.Sprintf("%s · Rubric Score: %d/9 · Added by %s", r.Domain, r.Score, addedBy))
							}),
							layout.Rigid(layout.Spacer{Height: 12}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return a.th.Body(gtx, r.Summary)
							}),
							layout.Rigid(layout.Spacer{Height: 14}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return a.th.PrimaryBtn(gtx, &a.detailOpenBtn, "Open Resource")
									}),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return a.th.SaveIconBtn(gtx, &a.detailSaveBtn, saved)
									}),
									layout.Rigid(layout.Spacer{Width: 8}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return a.th.ShareIconBtn(gtx, &a.detailShareBtn)
									}),
								)
							}),
						)
					})
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return a.th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return a.th.H2(gtx, "Editorial Review")
							}),
							layout.Rigid(layout.Spacer{Height: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return a.th.Muted(gtx, r.Review)
							}),
						)
					})
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return a.th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return a.th.CircularGauge(gtx, float32(r.Score)/9.0, 62, a.th.P.Success, fmt.Sprintf("%d/9", r.Score))
							}),
							layout.Rigid(layout.Spacer{Width: 14}.Layout),
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return a.th.H2(gtx, "9-Point Rubric")
									}),
									layout.Rigid(layout.Spacer{Height: 4}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return a.th.Muted(gtx, "Depth, Clarity & Practicality combined curation score.")
									}),
								)
							}),
						)
					})
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return a.th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
						revChildren := []layout.FlexChild{
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return a.th.H2(gtx, fmt.Sprintf("Student Reviews (%d)", len(reviews)))
							}),
						}
						if len(reviews) > 0 {
							total := len(reviews)
							sum := 0
							var starCounts [6]int
							for _, rev := range reviews {
								sum += rev.Rating
								if rev.Rating >= 1 && rev.Rating <= 5 {
									starCounts[rev.Rating]++
								}
							}
							avg := float64(sum) / float64(total)
							revText := "reviews"
							if total == 1 {
								revText = "review"
							}
							revChildren = append(revChildren,
								layout.Rigid(layout.Spacer{Height: 10}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return a.th.Card(gtx, 12, func(gtx layout.Context) layout.Dimensions {
										return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return layout.Inset{Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
													return layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
														layout.Rigid(func(gtx layout.Context) layout.Dimensions {
															l := material.Label(a.th.Mat, unit.Sp(24), fmt.Sprintf("%.1f ★", avg))
															l.Color = a.th.P.Text
															l.Font.Weight = font.Bold
															return l.Layout(gtx)
														}),
														layout.Rigid(layout.Spacer{Height: 2}.Layout),
														layout.Rigid(func(gtx layout.Context) layout.Dimensions {
															return a.th.Caption(gtx, fmt.Sprintf("%d %s", total, revText))
														}),
													)
												})
											}),
											layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
												var rows []layout.FlexChild
												for s := 5; s >= 1; s-- {
													star := s
													cnt := starCounts[star]
													if star < 5 {
														rows = append(rows, layout.Rigid(layout.Spacer{Height: 4}.Layout))
													}
													rows = append(rows, layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
															layout.Rigid(func(gtx layout.Context) layout.Dimensions {
																return layout.Inset{Right: 6}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
																	l := material.Label(a.th.Mat, unit.Sp(11), fmt.Sprintf("%d ★", star))
																	l.Color = a.th.P.Text
																	l.Font.Weight = font.Medium
																	return l.Layout(gtx)
																})
															}),
															layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
																barW := gtx.Constraints.Max.X
																barH := gtx.Dp(6)
																fillBox(gtx, image.Pt(barW, barH), 3, a.th.P.Surface2)
																if cnt > 0 && total > 0 {
																	fw := (barW * cnt) / total
																	if fw < gtx.Dp(4) {
																		fw = gtx.Dp(4)
																	}
																	fillBox(gtx, image.Pt(fw, barH), 3, color.NRGBA{R: 251, G: 191, B: 36, A: 255})
																}
																return layout.Dimensions{Size: image.Pt(barW, barH)}
															}),
															layout.Rigid(func(gtx layout.Context) layout.Dimensions {
																return layout.Inset{Left: 6}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
																	return a.th.Caption(gtx, fmt.Sprintf("%d", cnt))
																})
															}),
														)
													}))
												}
												return layout.Flex{Axis: layout.Vertical}.Layout(gtx, rows...)
											}),
										)
									})
								}),
							)
						}
						revChildren = append(revChildren,
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return a.th.FlowWrap(gtx, 6, 6, 5, func(gtx layout.Context, si int) layout.Dimensions {
									return a.th.Chip(gtx, &a.detailStarBtns[si], fmt.Sprintf("%d ★", si+1), a.detailRating == si+1)
								})
							}),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return a.th.InputBox(gtx, &a.detailReviewEd, "Write your review for this resource...")
							}),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return a.th.PrimaryBtn(gtx, &a.detailReviewSubmitBtn, "Post Review")
							}),
						)

						if reviewsLoading {
							revChildren = append(revChildren,
								layout.Rigid(layout.Spacer{Height: 12}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return a.th.Muted(gtx, "Loading reviews...")
								}),
							)
						} else if len(reviews) == 0 {
							revChildren = append(revChildren,
								layout.Rigid(layout.Spacer{Height: 12}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return a.th.Muted(gtx, "No student reviews yet. Be the first to review.")
								}),
							)
						} else {
							for i, rev := range reviews {
								i := i
								rev := rev
								dateStr := rev.CreatedAt
								if len(dateStr) >= 10 {
									dateStr = dateStr[:10]
								}
								revChildren = append(revChildren,
									layout.Rigid(layout.Spacer{Height: 12}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return a.th.Card(gtx, 12, func(gtx layout.Context) layout.Dimensions {
											cardChildren := []layout.FlexChild{
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
														layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
															return a.th.H2(gtx, rev.UserName)
														}),
														layout.Rigid(func(gtx layout.Context) layout.Dimensions {
															return a.th.Badge(gtx, fmt.Sprintf("%d/5 ★ · %s", rev.Rating, dateStr), a.th.P.BrandSoft, a.th.P.BrandText)
														}),
													)
												}),
												layout.Rigid(layout.Spacer{Height: 6}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return a.th.Body(gtx, rev.Comment)
												}),
											}
											if isOwner {
												cardChildren = append(cardChildren,
													layout.Rigid(layout.Spacer{Height: 8}.Layout),
													layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														return a.th.DangerBtn(gtx, &a.detailReviewDelBtns[i], "Delete")
													}),
												)
											}
											return layout.Flex{Axis: layout.Vertical}.Layout(gtx, cardChildren...)
										})
									}),
								)
							}
						}
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx, revChildren...)
					})
				}),
			}
			return layout.Flex{Axis: layout.Vertical}.Layout(gtx, children...)
		})
	})
}
