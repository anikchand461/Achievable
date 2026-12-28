package ui

import (
	"fmt"
	"strings"
	"sync"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/data"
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
	hacks    []api.Hackathon
	syncedAt string

	region        string
	showEnded     bool
	showLocations bool
	selectedLocs  map[string]bool
	regBtns       []widget.Clickable
	locToggleBtn  widget.Clickable
	locClearBtn   widget.Clickable
	locBtns       []widget.Clickable
	endedBtn      widget.Clickable
	refreshBtn    widget.Clickable
	itemBtns      []widget.Clickable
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

var hackRegions = []string{"All", "Online", "India", "USA", "Canada", "Europe", "Asia-Pacific"}

func NewHackathonsScreen(a *App) *HackathonsScreen {
	initial := a.store.Get().CachedHackathons
	if len(initial) == 0 {
		initial = append([]api.Hackathon(nil), data.StaticHackathons...)
	}
	return &HackathonsScreen{
		app:          a,
		list:         widget.List{List: layout.List{Axis: layout.Vertical}},
		hacks:        initial,
		region:       "All",
		selectedLocs: make(map[string]bool),
		regBtns:      make([]widget.Clickable, len(hackRegions)),
		locBtns:      make([]widget.Clickable, len(mobileLocations)),
	}
}

func (h *HackathonsScreen) LoadLive() {
	go func() {
		res, err := h.app.client.ListHackathons()
		if err != nil {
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
		h.live = res.Live
		h.hacks = merged
		h.syncedAt = res.SyncedAt
		h.mu.Unlock()
		h.app.store.SetCachedHackathons(merged)
		h.app.Invalidate()
	}()
}

func (h *HackathonsScreen) Layout(gtx layout.Context) layout.Dimensions {
	for i, r := range hackRegions {
		if h.regBtns[i].Clicked(gtx) {
			h.region = r
		}
	}
	if h.endedBtn.Clicked(gtx) {
		h.showEnded = !h.showEnded
	}
	if h.locToggleBtn.Clicked(gtx) {
		h.showLocations = !h.showLocations
	}
	if h.locClearBtn.Clicked(gtx) {
		h.selectedLocs = make(map[string]bool)
	}
	for i, loc := range mobileLocations {
		if h.locBtns[i].Clicked(gtx) {
			h.selectedLocs[loc.id] = !h.selectedLocs[loc.id]
		}
	}
	if h.refreshBtn.Clicked(gtx) {
		h.LoadLive()
		h.app.Toast("Refreshing hackathons...")
	}

	h.mu.Lock()
	all := append([]api.Hackathon(nil), h.hacks...)
	isLive := h.live
	h.mu.Unlock()

	var activeKeywords []string
	for _, loc := range mobileLocations {
		if h.selectedLocs[loc.id] {
			activeKeywords = append(activeKeywords, loc.keywords...)
		}
	}

	var filtered []api.Hackathon
	for _, item := range all {
		if h.region != "All" && item.Region != h.region {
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
		_, _, expired, _ := data.HackathonStatus(item.DeadlineISO)
		if expired && !h.showEnded {
			continue
		}
		filtered = append(filtered, item)
	}

	if len(h.itemBtns) < len(filtered) {
		h.itemBtns = make([]widget.Clickable, len(filtered))
	}
	for i := range filtered {
		if h.itemBtns[i].Clicked(gtx) {
			openExternal(h.app, filtered[i].URL)
		}
	}

	th := h.app.th
	return th.List(gtx, &h.list, len(filtered)+1, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				sub := fmt.Sprintf("%d events", len(filtered))
				if isLive {
					sub += " · Live Devfolio/Unstop/Devpost feed"
				}
				endedLbl := "Show Ended"
				if h.showEnded {
					endedLbl = "Hide Ended"
				}
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "Hackathons") }),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, sub) }),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						locLbl := "India & WB Cities"
						if len(activeKeywords) > 0 {
							cnt := 0
							for _, v := range h.selectedLocs {
								if v {
									cnt++
								}
							}
							locLbl = fmt.Sprintf("Cities (%d)", cnt)
						}
						return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.SecondaryBtn(gtx, &h.refreshBtn, "Refresh") }),
							layout.Rigid(layout.Spacer{Width: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.SecondaryBtn(gtx, &h.endedBtn, endedLbl) }),
							layout.Rigid(layout.Spacer{Width: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Chip(gtx, &h.locToggleBtn, locLbl, h.showLocations || len(activeKeywords) > 0) }),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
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
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(hackRegions), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &h.regBtns[i], hackRegions[i], h.region == hackRegions[i])
						})
					}),
				)
			})
		}

		item := filtered[idx-1]
		lbl, urgent, expired, _ := data.HackathonStatus(item.DeadlineISO)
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
									return th.Caption(gtx, item.DeadlineLabel)
								}),
							)
						}),
					)
				})
			})
		})
	})
}
