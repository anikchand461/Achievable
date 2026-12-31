package ui

import (
	"fmt"
	"net/url"
	"strings"
	"sync"
	"time"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/data"
	"campushive/mobile/internal/platform"
	"campushive/mobile/internal/store"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type HackathonsScreen struct {
	app  *App
	list widget.List

	mu       sync.Mutex
	live     bool
	loading  bool
	hacks    []api.Hackathon
	hacksVer int
	syncedAt string
	syncedAtTime time.Time

	filterCacheKey string
	cachedFiltered []api.Hackathon
	cachedStatuses []hackStatusCache

	region            string
	modeFilter        string
	showEnded         bool
	focusID           string
	showRegions       bool
	showLocations     bool
	selectedLocs      map[string]bool
	showPlatforms     bool
	selectedPlatforms map[string]bool
	regToggleBtn      widget.Clickable
	regBtns           []widget.Clickable
	modeBtns          []widget.Clickable
	locToggleBtn      widget.Clickable
	locClearBtn       widget.Clickable
	locBtns           []widget.Clickable
	platToggleBtn     widget.Clickable
	platClearBtn      widget.Clickable
	platBtns          []widget.Clickable
	endedBtn          widget.Clickable
	refreshBtn        widget.Clickable
	clearFiltersBtn   widget.Clickable
	itemBtns          []widget.Clickable
	saveBtns          []widget.Clickable
	shareBtns         []widget.Clickable
}

func (h *HackathonsScreen) OpenDeepLinkHackathon(id string) {
	h.focusID = id
	if id != "" {
		h.region = "All"
		h.modeFilter = "All"
		h.showEnded = true
	}
	h.filterCacheKey = ""
}

type hackStatusCache struct {
	lbl     string
	urgent  bool
	expired bool
}

type mobileLocOption struct {
	id       string
	label    string
	keywords []string
}

var mobileLocations = []mobileLocOption{
	{id: "kolkata", label: "Kolkata", keywords: []string{"kolkata", "salt lake", "new town", "jadavpur", "rajarhat", "bidhannagar", "sector v"}},
	{id: "haldia", label: "Haldia", keywords: []string{"haldia"}},
	{id: "durgapur", label: "Durgapur", keywords: []string{"durgapur"}},
	{id: "kharagpur", label: "Kharagpur", keywords: []string{"kharagpur", "kgp"}},
	{id: "kalyani", label: "Kalyani", keywords: []string{"kalyani"}},
	{id: "siliguri", label: "Siliguri", keywords: []string{"siliguri"}},
	{id: "howrah", label: "Howrah", keywords: []string{"howrah", "shibpur"}},
	{id: "bengaluru", label: "Bengaluru", keywords: []string{"bengaluru", "bangalore"}},
	{id: "delhi", label: "Delhi / NCR", keywords: []string{"delhi", "noida", "gurgaon", "gurugram"}},
	{id: "mumbai", label: "Mumbai", keywords: []string{"mumbai", "navi mumbai", "thane"}},
	{id: "pune", label: "Pune", keywords: []string{"pune"}},
	{id: "hyderabad", label: "Hyderabad", keywords: []string{"hyderabad"}},
}

var hackRegions = []string{"All", "India", "USA", "Canada", "Europe", "Asia-Pacific"}
var hackModes = []string{"All", "Online", "Offline"}

type mobilePlatformOption struct {
	id    string
	label string
}

var mobilePlatforms = []mobilePlatformOption{
	{id: "devfolio", label: "Devfolio"},
	{id: "unstop", label: "Unstop"},
	{id: "mlh", label: "MLH"},
	{id: "devpost", label: "Devpost"},
	{id: "hackerearth", label: "HackerEarth"},
	{id: "official", label: "Campus & Official"},
}

func hackathonPlatform(item api.Hackathon) string {
	id := strings.ToLower(item.ID)
	hay := strings.ToLower(item.Organizer + " " + item.URL + " " + strings.Join(item.Tags, " "))
	switch {
	case strings.HasPrefix(id, "df-") || strings.Contains(hay, "devfolio"):
		return "devfolio"
	case strings.HasPrefix(id, "us-") || strings.Contains(hay, "unstop"):
		return "unstop"
	case strings.HasPrefix(id, "mlh-") || strings.Contains(hay, "mlh.com") || strings.Contains(hay, "mlh"):
		return "mlh"
	case strings.HasPrefix(id, "dp-") || strings.Contains(hay, "devpost"):
		return "devpost"
	case strings.HasPrefix(id, "he-") || strings.Contains(hay, "hackerearth"):
		return "hackerearth"
	default:
		return "official"
	}
}

func NewHackathonsScreen(a *App) *HackathonsScreen {
	initial := a.store.Get().CachedHackathons
	if len(initial) == 0 {
		initial = append([]api.Hackathon(nil), data.StaticHackathons...)
	}
	return &HackathonsScreen{
		app:               a,
		list:              widget.List{List: layout.List{Axis: layout.Vertical}},
		hacks:             initial,
		region:            "All",
		modeFilter:        "All",
		selectedLocs:      make(map[string]bool),
		selectedPlatforms: make(map[string]bool),
		regBtns:           make([]widget.Clickable, len(hackRegions)),
		modeBtns:          make([]widget.Clickable, len(hackModes)),
		locBtns:           make([]widget.Clickable, len(mobileLocations)),
		platBtns:          make([]widget.Clickable, len(mobilePlatforms)),
	}
}

func (h *HackathonsScreen) LoadLive() {
	h.mu.Lock()
	h.loading = true
	h.mu.Unlock()
	go func() {
		res, err := h.app.client.ListHackathons()
		if err != nil {
			h.mu.Lock()
			h.loading = false
			h.mu.Unlock()
			h.app.Invalidate()
			return
		}
		seen := make(map[string]bool)
		var merged []api.Hackathon
		for _, item := range res.Hackathons {
			k := strings.ToLower(strings.TrimSpace(item.Title))
			if !seen[k] {
				seen[k] = true
				merged = append(merged, item)
			}
		}
		for _, item := range data.StaticHackathons {
			k := strings.ToLower(strings.TrimSpace(item.Title))
			if !seen[k] {
				seen[k] = true
				merged = append(merged, item)
			}
		}
		h.mu.Lock()
		h.loading = false
		h.live = res.Live
		h.hacks = merged
		h.hacksVer++
		h.syncedAt = res.SyncedAt
		h.syncedAtTime = time.Now()
		h.mu.Unlock()
		h.app.store.SetCachedHackathons(merged)
		h.app.Invalidate()
	}()
}

func (h *HackathonsScreen) Layout(gtx layout.Context) layout.Dimensions {
	for i, r := range hackRegions {
		if h.regBtns[i].Clicked(gtx) {
			h.region = r
			h.showRegions = false
		}
	}
	for i, m := range hackModes {
		if h.modeBtns[i].Clicked(gtx) {
			h.modeFilter = m
		}
	}
	if h.endedBtn.Clicked(gtx) {
		h.showEnded = !h.showEnded
	}
	if h.regToggleBtn.Clicked(gtx) {
		h.showRegions = !h.showRegions
		if h.showRegions {
			h.showPlatforms = false
			h.showLocations = false
		}
	}
	if h.locToggleBtn.Clicked(gtx) {
		h.showLocations = !h.showLocations
		if h.showLocations {
			h.showRegions = false
			h.showPlatforms = false
		}
	}
	if h.locClearBtn.Clicked(gtx) {
		h.selectedLocs = make(map[string]bool)
	}
	for i, loc := range mobileLocations {
		if h.locBtns[i].Clicked(gtx) {
			h.selectedLocs[loc.id] = !h.selectedLocs[loc.id]
		}
	}
	if h.platToggleBtn.Clicked(gtx) {
		h.showPlatforms = !h.showPlatforms
		if h.showPlatforms {
			h.showRegions = false
			h.showLocations = false
		}
	}
	if h.platClearBtn.Clicked(gtx) {
		h.selectedPlatforms = make(map[string]bool)
	}
	for i, plat := range mobilePlatforms {
		if h.platBtns[i].Clicked(gtx) {
			h.selectedPlatforms[plat.id] = !h.selectedPlatforms[plat.id]
		}
	}
	if h.refreshBtn.Clicked(gtx) {
		h.LoadLive()
		h.app.Toast("Refreshing hackathons...")
	}
	if h.clearFiltersBtn.Clicked(gtx) {
		h.focusID = ""
		h.modeFilter = "All"
		h.region = "All"
		h.showEnded = false
		h.selectedLocs = make(map[string]bool)
		h.selectedPlatforms = make(map[string]bool)
		h.showRegions = false
		h.showPlatforms = false
		h.showLocations = false
	}

	h.mu.Lock()
	isLive := h.live
	isLoading := h.loading
	syncedAtTime := h.syncedAtTime
	hacksVer := h.hacksVer
	h.mu.Unlock()

	var locKeys []string
	var activeKeywords []string
	for _, loc := range mobileLocations {
		if h.selectedLocs[loc.id] {
			locKeys = append(locKeys, loc.id)
			activeKeywords = append(activeKeywords, loc.keywords...)
		}
	}

	var platKeys []string
	for _, plat := range mobilePlatforms {
		if h.selectedPlatforms[plat.id] {
			platKeys = append(platKeys, plat.id)
		}
	}
	hasPlatformFilter := len(platKeys) > 0
	platCount := len(platKeys)

	minuteBucket := time.Now().Unix() / 60
	cacheKey := fmt.Sprintf("%s|%s|%t|%s|%s|%s|%d|%d", h.modeFilter, h.region, h.showEnded, h.focusID, strings.Join(locKeys, ","), strings.Join(platKeys, ","), hacksVer, minuteBucket)
	if cacheKey != h.filterCacheKey {
		h.mu.Lock()
		all := append([]api.Hackathon(nil), h.hacks...)
		h.mu.Unlock()

		var filtered []api.Hackathon
		var statuses []hackStatusCache
		if h.focusID != "" {
			for _, item := range all {
				if item.ID == h.focusID {
					lbl, urgent, expired, _ := data.HackathonStatus(item.DeadlineISO)
					filtered = []api.Hackathon{item}
					statuses = []hackStatusCache{{lbl: lbl, urgent: urgent, expired: expired}}
					break
				}
			}
		}
		if len(filtered) == 0 {
			for _, item := range all {
			if h.modeFilter != "All" && data.HackathonMode(item) != h.modeFilter {
				continue
			}
			if h.region != "All" && item.Region != h.region {
				continue
			}
			if hasPlatformFilter && !h.selectedPlatforms[hackathonPlatform(item)] {
				continue
			}
			if len(activeKeywords) > 0 {
				hay := strings.ToLower(item.Location + " " + item.Title + " " + item.Organizer)
				matched := false
				for _, kw := range activeKeywords {
					if strings.Contains(hay, kw) {
						matched = true
						break
					}
				}
				if !matched {
					continue
				}
			}
			lbl, urgent, expired, _ := data.HackathonStatus(item.DeadlineISO)
			if expired && !h.showEnded {
				continue
			}
			filtered = append(filtered, item)
			statuses = append(statuses, hackStatusCache{lbl: lbl, urgent: urgent, expired: expired})
			}
		}
		h.filterCacheKey = cacheKey
		h.cachedFiltered = filtered
		h.cachedStatuses = statuses
	}
	filtered := h.cachedFiltered
	statuses := h.cachedStatuses

	if len(h.itemBtns) < len(filtered) {
		h.itemBtns = make([]widget.Clickable, len(filtered))
	}
	if len(h.saveBtns) < len(filtered) {
		h.saveBtns = make([]widget.Clickable, len(filtered))
	}
	if len(h.shareBtns) < len(filtered) {
		h.shareBtns = make([]widget.Clickable, len(filtered))
	}
	for i := range filtered {
		if h.shareBtns[i].Clicked(gtx) {
			item := filtered[i]
			shareURL := fmt.Sprintf("%s/hackathons?id=%s", platform.DefaultFrontendURL(), url.QueryEscape(item.ID))
			h.app.ShareLink(gtx, item.Title, shareURL)
			continue
		}
		if h.saveBtns[i].Clicked(gtx) {
			item := filtered[i]
			saved := h.app.store.ToggleBookmark(store.SavedBookmark{
				Key:      "hack:" + item.ID,
				Kind:     "hackathon",
				Title:    item.Title,
				Subtitle: fmt.Sprintf("%s · %s", item.Location, item.Organizer),
				URL:      item.URL,
				Meta:     "Last date to apply: " + item.DeadlineLabel,
			})
			h.app.PushSavedToCloud()
			if saved {
				h.app.Toast("Saved hackathon")
			} else {
				h.app.Toast("Removed from Saved")
			}
			continue
		}
		if h.itemBtns[i].Clicked(gtx) {
			openExternal(h.app, filtered[i].URL)
		}
	}

	th := h.app.th
	totalRows := len(filtered) + 1
	emptyState := len(filtered) == 0
	if emptyState {
		totalRows = 2
	}
	return th.List(gtx, &h.list, totalRows, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				sub := fmt.Sprintf("%d events", len(filtered))
				if isLoading {
					sub += " · Syncing live feed..."
				} else if isLive && !syncedAtTime.IsZero() {
					mins := int(time.Since(syncedAtTime).Minutes())
					if mins < 1 {
						sub += " · Updated just now"
					} else {
						sub += fmt.Sprintf(" · Updated %dm ago", mins)
					}
				} else if isLive {
					sub += " · Live feed"
				}
				endedLbl := "Ended"
				if h.showEnded {
					endedLbl = "Showing Ended"
				}
				regLbl := "Region: " + h.region + " v"
				locLbl := "Cities v"
				if len(activeKeywords) > 0 {
					cnt := 0
					for _, v := range h.selectedLocs {
						if v {
							cnt++
						}
					}
					locLbl = fmt.Sprintf("Cities (%d) v", cnt)
				}
				platLbl := "Platforms v"
				if platCount > 0 {
					platLbl = fmt.Sprintf("Platforms (%d) v", platCount)
				}

				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "Hackathons") }),
									layout.Rigid(layout.Spacer{Height: 2}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, sub) }),
								)
							}),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.SecondaryBtn(gtx, &h.refreshBtn, "Refresh") }),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					// Row 1: Mode + Ended
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(hackModes)+1, func(gtx layout.Context, i int) layout.Dimensions {
							if i == len(hackModes) {
								return th.Chip(gtx, &h.endedBtn, endedLbl, h.showEnded)
							}
							lbl := hackModes[i]
							if lbl == "All" {
								lbl = "All Modes"
							}
							return th.Chip(gtx, &h.modeBtns[i], lbl, h.modeFilter == hackModes[i])
						})
					}),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					// Row 2: Compact Dropdown Triggers (Region, Platforms, Cities)
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, 3, func(gtx layout.Context, i int) layout.Dimensions {
							switch i {
							case 0:
								return th.Chip(gtx, &h.regToggleBtn, regLbl, h.showRegions || h.region != "All")
							case 1:
								return th.Chip(gtx, &h.platToggleBtn, platLbl, h.showPlatforms || hasPlatformFilter)
							default:
								return th.Chip(gtx, &h.locToggleBtn, locLbl, h.showLocations || len(activeKeywords) > 0)
							}
						})
					}),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						if !h.showRegions {
							return layout.Dimensions{}
						}
						return layout.Inset{Bottom: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return th.Card(gtx, 12, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Caption(gtx, "REGION")
									}),
									layout.Rigid(layout.Spacer{Height: 8}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.FlowWrap(gtx, 6, 6, len(hackRegions), func(gtx layout.Context, i int) layout.Dimensions {
											return th.Chip(gtx, &h.regBtns[i], hackRegions[i], h.region == hackRegions[i])
										})
									}),
								)
							})
						})
					}),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						if !h.showPlatforms {
							return layout.Dimensions{}
						}
						return layout.Inset{Bottom: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return th.Card(gtx, 12, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return th.Caption(gtx, "PLATFORMS (MULTI-SELECT)")
											}),
											layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return layout.Dimensions{} }),
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return th.SecondaryBtn(gtx, &h.platClearBtn, "Clear")
											}),
										)
									}),
									layout.Rigid(layout.Spacer{Height: 8}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.FlowWrap(gtx, 6, 6, len(mobilePlatforms), func(gtx layout.Context, i int) layout.Dimensions {
											return th.Chip(gtx, &h.platBtns[i], mobilePlatforms[i].label, h.selectedPlatforms[mobilePlatforms[i].id])
										})
									}),
								)
							})
						})
					}),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						if !h.showLocations {
							return layout.Dimensions{}
						}
						return layout.Inset{Bottom: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return th.Card(gtx, 12, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return th.Caption(gtx, "WEST BENGAL & INDIA CITIES (MULTI-SELECT)")
											}),
											layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return layout.Dimensions{} }),
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return th.SecondaryBtn(gtx, &h.locClearBtn, "Clear")
											}),
										)
									}),
									layout.Rigid(layout.Spacer{Height: 8}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.FlowWrap(gtx, 6, 6, len(mobileLocations), func(gtx layout.Context, i int) layout.Dimensions {
											return th.Chip(gtx, &h.locBtns[i], mobileLocations[i].label, h.selectedLocs[mobileLocations[i].id])
										})
									}),
								)
							})
						})
					}),
				)
			})
		}

		if emptyState {
			return layout.Inset{Top: 8, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "No hackathons matched") }),
						layout.Rigid(layout.Spacer{Height: 4}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, "Try clearing your mode, region, platform, or city filters.") }),
						layout.Rigid(layout.Spacer{Height: 12}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.PrimaryBtn(gtx, &h.clearFiltersBtn, "Clear all filters")
						}),
					)
				})
			})
		}

		item := filtered[idx-1]
		st := statuses[idx-1]
		lbl, urgent, expired := st.lbl, st.urgent, st.expired
		bg, fg := th.P.BrandSoft, th.P.BrandText
		if urgent {
			bg, fg = th.P.WarnSoft, th.P.Warn
		} else if expired {
			bg, fg = th.P.Surface2, th.P.Faint
		}

		accent := th.P.Brand
		if urgent {
			accent = th.P.Warn
		} else if expired {
			accent = th.P.Faint
		}

		return layout.Inset{Top: 6, Bottom: bottomPad(idx, len(filtered)), Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return h.itemBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				thumbKey := "hack-" + item.ID
				if item.ThumbnailURL == "" {
					org := strings.ToLower(item.Organizer + " " + item.URL)
					if strings.Contains(org, "devpost") {
						thumbKey = "hack-platform-devpost"
					} else if strings.Contains(org, "unstop") {
						thumbKey = "hack-platform-unstop"
					} else if !strings.HasPrefix(item.ID, "beachhack") && !strings.HasPrefix(item.ID, "slay") && !strings.HasPrefix(item.ID, "dataforge") && !strings.HasPrefix(item.ID, "uofthacks") {
						thumbKey = "hack-platform-devfolio"
					}
				} else {
					thumbKey = ""
				}
				return th.AccentCard(gtx, 14, accent, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return DrawThumb(gtx, th, thumbKey, item.ThumbnailURL, 88, 66, 10)
						}),
						layout.Rigid(layout.Spacer{Width: 12}.Layout),
						layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Badge(gtx, lbl, bg, fg)
										}),
										layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
											return layout.Dimensions{}
										}),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Caption(gtx, item.Region)
										}),
									)
								}),
								layout.Rigid(layout.Spacer{Height: 6}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									l := material.Subtitle1(th.Mat, item.Title)
									l.Color = th.P.Text
									l.Font.Weight = font.SemiBold
									return l.Layout(gtx)
								}),
								layout.Rigid(layout.Spacer{Height: 3}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Muted(gtx, fmt.Sprintf("%s · %s", item.Organizer, item.Location))
								}),
								layout.Rigid(layout.Spacer{Height: 3}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									isSaved := h.app.store.IsBookmarked("hack:" + item.ID)
									return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
										layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
											return th.Caption(gtx, "Last date to apply: "+item.DeadlineLabel)
										}),
										layout.Rigid(layout.Spacer{Width: 8}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.SaveIconBtn(gtx, &h.saveBtns[idx-1], isSaved)
										}),
										layout.Rigid(layout.Spacer{Width: 6}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.ShareIconBtn(gtx, &h.shareBtns[idx-1])
										}),
									)
								}),
							)
						}),
					)
				})
			})
		})
	})
}
