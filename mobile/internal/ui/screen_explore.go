package ui

import (
	"fmt"
	"image"
	"image/color"
	"sort"
	"strings"
	"sync"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/data"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/unit"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type ExploreScreen struct {
	app *App

	searchEd widget.Editor
	list     widget.List
	shelfRow widget.List

	selectedShelf   string
	selectedType    string
	selectedPricing string
	selectedLevel   string
	sortBy          string
	showFilters     bool

	filterBtn       widget.Clickable
	closeFilter     widget.Clickable
	clearFiltersBtn widget.Clickable
	fabBtn          widget.Clickable
	savedStat   widget.Clickable
	marStat     widget.Clickable
	weekStat    widget.Clickable
	quickBtns   [6]widget.Clickable
	shelfBtns   []widget.Clickable
	typeBtns    []widget.Clickable
	pricingBtns []widget.Clickable
	levelBtns   []widget.Clickable
	sortBtns    []widget.Clickable
	itemBtns    []widget.Clickable

	mu             sync.Mutex
	submissions    []api.Submission
	subsVer        int
	thisWeekCount  int
	filterCacheKey string
	cachedItems    []data.Resource
}

var (
	exploreTypes   = []string{"All", "Course", "Tool", "Article", "Book", "Sheet"}
	explorePricing = []string{"All", "Free", "Freemium", "Paid"}
	exploreLevels  = []string{"All", "Beginner", "Intermediate", "Advanced"}
	exploreSorts   = []string{"Score", "Newest", "Title"}
)

func NewExploreScreen(a *App) *ExploreScreen {
	tw := 0
	for _, r := range data.Resources {
		if r.IsThisWeek {
			tw++
		}
	}
	return &ExploreScreen{
		app:             a,
		searchEd:        widget.Editor{SingleLine: true},
		list:            widget.List{List: layout.List{Axis: layout.Vertical}},
		shelfRow:        widget.List{List: layout.List{Axis: layout.Horizontal}},
		selectedShelf:   "all",
		selectedType:    "All",
		selectedPricing: "All",
		selectedLevel:   "All",
		sortBy:          "Score",
		thisWeekCount:   tw,
		shelfBtns:       make([]widget.Clickable, len(data.Shelves)+1),
		typeBtns:        make([]widget.Clickable, len(exploreTypes)),
		pricingBtns:     make([]widget.Clickable, len(explorePricing)),
		levelBtns:       make([]widget.Clickable, len(exploreLevels)),
		sortBtns:        make([]widget.Clickable, len(exploreSorts)),
	}
}

func (e *ExploreScreen) LoadSubmissions() {
	go func() {
		subs, err := e.app.client.ListSubmissions()
		if err != nil {
			return
		}
		e.mu.Lock()
		e.submissions = subs
		e.subsVer++
		e.mu.Unlock()
		e.app.Invalidate()
	}()
}

func (e *ExploreScreen) combinedResources() []data.Resource {
	all := make([]data.Resource, 0, len(data.Resources)+16)
	all = append(all, data.Resources...)

	e.mu.Lock()
	subs := append([]api.Submission(nil), e.submissions...)
	e.mu.Unlock()

	for _, s := range subs {
		if s.Status != "approved" {
			continue
		}
		note := ""
		if s.Note != nil {
			note = *s.Note
		}
		if note == "" {
			note = "Community-submitted resource approved by CampusHive."
		}
		added := s.CreatedAt
		if len(added) >= 10 {
			added = added[:10]
		}
		thumbURL := ""
		if s.ThumbnailURL != nil {
			thumbURL = *s.ThumbnailURL
		}
		addedBy := "Community"
		if s.SubmittedBy != nil && strings.TrimSpace(*s.SubmittedBy) != "" {
			addedBy = strings.TrimSpace(*s.SubmittedBy)
		}
		all = append(all, data.Resource{
			Slug:         "sub-" + s.ID,
			Title:        s.Title,
			URL:          s.URL,
			Domain:       extractDomain(s.URL),
			Shelf:        s.Shelf,
			Type:         s.Type,
			Pricing:      s.Pricing,
			Summary:      note,
			Review:       "Community contribution reviewed and published to Explore.",
			Score:        8,
			Tags:         []string{"Community", s.Type},
			AddedAt:      added,
			AddedBy:      addedBy,
			IsThisWeek:   true,
			ThumbnailURL: thumbURL,
		})
	}
	return all
}

func (e *ExploreScreen) filtered() []data.Resource {
	q := strings.ToLower(strings.TrimSpace(e.searchEd.Text()))
	e.mu.Lock()
	subsVer := e.subsVer
	e.mu.Unlock()
	cacheKey := fmt.Sprintf("%s|%s|%s|%s|%s|%s|%d", e.selectedShelf, e.selectedType, e.selectedPricing, e.selectedLevel, e.sortBy, q, subsVer)
	if cacheKey == e.filterCacheKey && e.cachedItems != nil {
		return e.cachedItems
	}

	var out []data.Resource
	scores := make(map[string]int)
	for _, r := range e.combinedResources() {
		if e.selectedShelf != "all" && r.Shelf != e.selectedShelf {
			continue
		}
		if e.selectedType != "All" && r.Type != e.selectedType {
			continue
		}
		if e.selectedPricing != "All" && r.Pricing != e.selectedPricing {
			continue
		}
		if e.selectedLevel != "All" && data.EffectiveLevel(r) != e.selectedLevel {
			continue
		}
		if q != "" {
			sc := fuzzyScore(q, r.Title, r.Domain, strings.Join(r.Tags, " "), r.Summary)
			if sc == 0 {
				continue
			}
			scores[r.Slug] = sc
		}
		out = append(out, r)
	}

	switch e.sortBy {
	case "Newest":
		sort.Slice(out, func(i, j int) bool { return out[i].AddedAt > out[j].AddedAt })
	case "Title":
		sort.Slice(out, func(i, j int) bool { return out[i].Title < out[j].Title })
	default:
		sort.Slice(out, func(i, j int) bool {
			if q != "" && scores[out[i].Slug] != scores[out[j].Slug] {
				return scores[out[i].Slug] > scores[out[j].Slug]
			}
			if out[i].Score != out[j].Score {
				return out[i].Score > out[j].Score
			}
			return out[i].Title < out[j].Title
		})
	}
	e.filterCacheKey = cacheKey
	e.cachedItems = out
	return out
}

func (e *ExploreScreen) Layout(gtx layout.Context) layout.Dimensions {
	if e.filterBtn.Clicked(gtx) {
		e.showFilters = true
	}
	if e.closeFilter.Clicked(gtx) {
		e.showFilters = false
	}
	if e.fabBtn.Clicked(gtx) {
		e.app.OpenSub(SubSubmit)
		gtx.Execute(op.InvalidateCmd{})
		return e.app.layoutBody(gtx)
	}
	if e.savedStat.Clicked(gtx) {
		e.app.OpenSub(SubSaved)
		gtx.Execute(op.InvalidateCmd{})
		return e.app.layoutBody(gtx)
	}
	if e.weekStat.Clicked(gtx) {
		e.app.OpenSub(SubThisWeek)
		gtx.Execute(op.InvalidateCmd{})
		return e.app.layoutBody(gtx)
	}
	if e.marStat.Clicked(gtx) {
		e.app.SelectTab(TabCampus)
		gtx.Execute(op.InvalidateCmd{})
		return e.app.layoutBody(gtx)
	}
	quickDests := [6]SubScreen{SubSGPA, SubTimer, SubLibrary, SubCheatSheets, SubResearch, SubFeedback}
	for i := range e.quickBtns {
		if e.quickBtns[i].Clicked(gtx) {
			e.app.OpenSub(quickDests[i])
			gtx.Execute(op.InvalidateCmd{})
			return e.app.layoutBody(gtx)
		}
	}
	if e.shelfBtns[0].Clicked(gtx) {
		e.selectedShelf = "all"
	}
	for i, s := range data.Shelves {
		if e.shelfBtns[i+1].Clicked(gtx) {
			e.selectedShelf = s.Slug
		}
	}
	for i, t := range exploreTypes {
		if e.typeBtns[i].Clicked(gtx) {
			e.selectedType = t
		}
	}
	for i, p := range explorePricing {
		if e.pricingBtns[i].Clicked(gtx) {
			e.selectedPricing = p
		}
	}
	for i, lvl := range exploreLevels {
		if e.levelBtns[i].Clicked(gtx) {
			e.selectedLevel = lvl
		}
	}
	for i, s := range exploreSorts {
		if e.sortBtns[i].Clicked(gtx) {
			e.sortBy = s
		}
	}

	if e.clearFiltersBtn.Clicked(gtx) {
		e.selectedShelf = "all"
		e.selectedType = "All"
		e.selectedPricing = "All"
		e.selectedLevel = "All"
		e.sortBy = "Score"
		e.searchEd.SetText("")
	}

	items := e.filtered()
	if len(e.itemBtns) < len(items) {
		e.itemBtns = make([]widget.Clickable, len(items))
	}
	for i := range items {
		if e.itemBtns[i].Clicked(gtx) {
			e.app.OpenResource(items[i])
		}
	}

	th := e.app.th
	thisWeekCount := e.thisWeekCount

	totalRows := len(items) + 1
	emptyExplore := len(items) == 0
	if emptyExplore {
		totalRows = 2
	}
	base := th.List(gtx, &e.list, totalRows, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			greeting := "Welcome back"
			if u := e.app.User(); u != nil && strings.TrimSpace(u.Name) != "" {
				first := strings.Fields(u.Name)[0]
				greeting = "Hey, " + first
			}
			return layout.Inset{Top: 12, Bottom: 6, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.H2(gtx, greeting)
									}),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Caption(gtx, "Your curated engineering workspace")
									}),
								)
							}),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Badge(gtx, fmt.Sprintf("%d picks", len(data.Resources)), th.P.BrandSoft, th.P.BrandText)
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
					// 2x2 Asymmetric Bento Grid Dashboard
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						bentoH := gtx.Dp(126)
						tileH := gtx.Dp(59)
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							// Left tall Bento tile: PYQ Hub
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return e.marStat.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									gtx.Constraints.Min.Y = bentoH
									gtx.Constraints.Max.Y = bentoH
									return th.AccentCard(gtx, 12, th.P.Cyan, func(gtx layout.Context) layout.Dimensions {
										return layout.Center.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
											return layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.RowIcon(gtx, "campus", th.P.Cyan, 38)
												}),
												layout.Rigid(layout.Spacer{Height: 8}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													l := material.Label(th.Mat, unit.Sp(14), "PYQ Hub")
													l.Color = th.P.Text
													l.Font.Weight = font.SemiBold
													return l.Layout(gtx)
												}),
											)
										})
									})
								})
							}),
							layout.Rigid(layout.Spacer{Width: 10}.Layout),
							// Right stacked 2 Bento tiles: Saved + This Week
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return e.savedStat.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
											gtx.Constraints.Min.Y = tileH
											gtx.Constraints.Max.Y = tileH
											return th.AccentCard(gtx, 10, th.P.Brand, func(gtx layout.Context) layout.Dimensions {
												return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
													layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														return layout.Inset{Right: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
															return th.RowIcon(gtx, "saved", th.P.BrandText, 18)
														})
													}),
													layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
														return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
															layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Saved") }),
															layout.Rigid(func(gtx layout.Context) layout.Dimensions {
																l := material.Label(th.Mat, unit.Sp(14), fmt.Sprintf("%d items", e.app.store.TotalSavedCount()))
																l.Color = th.P.Text
																l.Font.Weight = font.Bold
																return l.Layout(gtx)
															}),
														)
													}),
												)
											})
										})
									}),
									layout.Rigid(layout.Spacer{Height: 8}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return e.weekStat.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
											gtx.Constraints.Min.Y = tileH
											gtx.Constraints.Max.Y = tileH
											return th.AccentCard(gtx, 10, th.P.Brand, func(gtx layout.Context) layout.Dimensions {
												return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
													layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														return layout.Inset{Right: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
															return th.RowIcon(gtx, "week", th.P.Success, 18)
														})
													}),
													layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
														return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
															layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "This Week") }),
															layout.Rigid(func(gtx layout.Context) layout.Dimensions {
																l := material.Label(th.Mat, unit.Sp(14), fmt.Sprintf("%d new", thisWeekCount))
																l.Color = th.P.Text
																l.Font.Weight = font.Bold
																return l.Layout(gtx)
															}),
														)
													}),
												)
											})
										})
									}),
								)
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					// Pastel Bento Command Tiles (Lavender, Mint, Peach, Rose)
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						type bentoTile struct {
							icon, title, sub string
						}
						tiles := [6]bentoTile{
							{"sgpa", "SGPA & 75%", "Calc & attendance"},
							{"timer", "Study Timer", "25m focus sprint"},
							{"library", "Books & Labs", "AICTE · SQL · Git"},
							{"cheatsheets", "Cheat Sheets", "Inline quick view"},
							{"research", "Research & DRDO", "Faculty, labs & roadmap"},
							{"feedback", "Send Feedback", "Report bug or idea"},
						}
						pastelFor := func(idx int) (bg, border, iconBg, iconFg color.NRGBA) {
							if th.Dark {
								switch idx % 4 {
								case 0: // Teal-Mint
									return color.NRGBA{R: 35, G: 74, B: 82, A: 255}, color.NRGBA{R: 75, G: 150, B: 166, A: 160}, color.NRGBA{R: 156, G: 208, B: 214, A: 42}, color.NRGBA{R: 156, G: 208, B: 214, A: 255}
								case 1: // Frosted Slate
									return color.NRGBA{R: 37, G: 55, B: 70, A: 255}, color.NRGBA{R: 100, G: 135, B: 162, A: 160}, color.NRGBA{R: 203, G: 216, B: 227, A: 36}, color.NRGBA{R: 203, G: 216, B: 227, A: 255}
								case 2: // Icy Slate-Blue
									return color.NRGBA{R: 41, G: 64, B: 84, A: 255}, color.NRGBA{R: 115, G: 160, B: 195, A: 160}, color.NRGBA{R: 228, G: 238, B: 245, A: 36}, color.NRGBA{R: 157, G: 210, B: 230, A: 255}
								default: // Periwinkle
									return color.NRGBA{R: 50, G: 54, B: 99, A: 255}, color.NRGBA{R: 125, G: 130, B: 205, A: 160}, color.NRGBA{R: 161, G: 166, B: 217, A: 42}, color.NRGBA{R: 192, G: 196, B: 242, A: 255}
								}
							}
							switch idx % 4 {
							case 0: // Teal-Mint
								return color.NRGBA{R: 156, G: 208, B: 214, A: 255}, color.NRGBA{R: 118, G: 180, B: 188, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 200}, color.NRGBA{R: 35, G: 84, B: 95, A: 255}
							case 1: // Frosted Slate
								return color.NRGBA{R: 203, G: 216, B: 227, A: 255}, color.NRGBA{R: 165, G: 185, B: 202, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 210}, color.NRGBA{R: 46, G: 72, B: 93, A: 255}
							case 2: // Icy White-Blue
								return color.NRGBA{R: 228, G: 238, B: 245, A: 255}, color.NRGBA{R: 185, G: 206, B: 222, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 230}, color.NRGBA{R: 41, G: 87, B: 110, A: 255}
							default: // Periwinkle
								return color.NRGBA{R: 161, G: 166, B: 217, A: 255}, color.NRGBA{R: 128, G: 133, B: 192, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 200}, color.NRGBA{R: 51, G: 56, B: 107, A: 255}
							}
						}
						renderTile := func(gtx layout.Context, idx int) layout.Dimensions {
							t := tiles[idx]
							bg, border, iconBg, iconFg := pastelFor(idx)
							return e.quickBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return th.CardBg(gtx, 13, bg, border, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											sz := gtx.Dp(32)
											return layout.Stack{Alignment: layout.Center}.Layout(
												layout.Context{Ops: gtx.Ops, Now: gtx.Now, Metric: gtx.Metric, Constraints: layout.Exact(image.Pt(sz, sz))},
												layout.Expanded(func(gtx layout.Context) layout.Dimensions {
													th.neuRaised3D(gtx, image.Pt(sz, sz), 16, iconBg, color.NRGBA{R: 255, G: 255, B: 255, A: 40})
													return layout.Dimensions{Size: image.Pt(sz, sz)}
												}),
												layout.Stacked(func(gtx layout.Context) layout.Dimensions {
													return th.RowIcon(gtx, t.icon, iconFg, 16)
												}),
											)
										}),
										layout.Rigid(layout.Spacer{Height: 10}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(13.5), t.title)
											l.Color = th.P.Text
											l.Font.Weight = font.Bold
											l.MaxLines = 1
											return l.Layout(gtx)
										}),
										layout.Rigid(layout.Spacer{Height: 2}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(11), t.sub)
											l.Color = th.P.Muted
											l.MaxLines = 1
											return l.Layout(gtx)
										}),
									)
								})
							})
						}
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 0) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 1) }),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 2) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 3) }),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 4) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 5) }),
								)
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 14}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return th.H1(gtx, "Explore")
							}),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Caption(gtx, fmt.Sprintf("%d resources", len(items)))
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.InputBox(gtx, &e.searchEd, "Search resources, tags, domains...")
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.HList(gtx, &e.shelfRow, len(data.Shelves)+1, func(gtx layout.Context, si int) layout.Dimensions {
							lbl := "All Shelves"
							active := e.selectedShelf == "all"
							if si > 0 {
								sh := data.Shelves[si-1]
								lbl = sh.Name
								active = e.selectedShelf == sh.Slug
							}
							return layout.Inset{Right: 6}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return th.Chip(gtx, &e.shelfBtns[si], lbl, active)
							})
						})
					}),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						lbl := fmt.Sprintf("Filters (%s · %s · %s)", e.selectedType, e.selectedPricing, e.sortBy)
						return th.Chip(gtx, &e.filterBtn, lbl, e.selectedType != "All" || e.selectedPricing != "All")
					}),
				)
			})
		}

		if emptyExplore {
			return layout.Inset{Top: 8, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "No resources matched") }),
						layout.Rigid(layout.Spacer{Height: 4}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, "Try clearing your shelf, type, pricing, or search filters.") }),
						layout.Rigid(layout.Spacer{Height: 12}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.PrimaryBtn(gtx, &e.clearFiltersBtn, "Clear all filters")
						}),
					)
				})
			})
		}

		r := items[idx-1]
		accent := th.P.Brand
		switch r.Type {
		case "Tool":
			accent = th.P.Cyan
		case "Sheet":
			accent = th.P.Success
		case "Book":
			accent = th.P.Warn
		}
		return layout.Inset{Top: 6, Bottom: bottomPad(idx, len(items)), Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return e.itemBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.AccentCard(gtx, 14, accent, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return DrawThumb(gtx, th, r.Slug, r.ThumbnailURL, 92, 68, 10)
						}),
						layout.Rigid(layout.Spacer{Width: 12}.Layout),
						layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											bBg, bFg := th.P.BrandSoft, th.P.BrandText
											switch r.Type {
											case "Tool":
												c := th.P.Cyan
												c.A = 36
												bBg, bFg = c, th.P.Cyan
											case "Sheet":
												bBg, bFg = th.P.SuccessSoft, th.P.Success
											case "Book":
												bBg, bFg = th.P.WarnSoft, th.P.Warn
											}
											return th.Badge(gtx, fmt.Sprintf("%s · %s", r.Type, r.Pricing), bBg, bFg)
										}),
										layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
											return layout.Dimensions{Size: image.Pt(gtx.Constraints.Max.X, 0)}
										}),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Badge(gtx, fmt.Sprintf("%d/9", r.Score), th.P.SuccessSoft, th.P.Success)
										}),
									)
								}),
								layout.Rigid(layout.Spacer{Height: 6}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									l := material.Label(th.Mat, unit.Sp(15), r.Title)
									l.Color = th.P.Text
									l.Font.Weight = font.SemiBold
									l.MaxLines = 2
									l.Truncator = "..."
									return l.Layout(gtx)
								}),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									l := material.Label(th.Mat, unit.Sp(12.5), r.Summary)
									l.Color = th.P.Muted
									l.LineHeight = unit.Sp(17)
									l.MaxLines = 2
									l.Truncator = "..."
									return l.Layout(gtx)
								}),
								layout.Rigid(layout.Spacer{Height: 5}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Caption(gtx, fmt.Sprintf("%s · %s", data.ShelfName(r.Shelf), r.Domain))
								}),
							)
						}),
					)
				})
			})
		})
	})

	// Overlay FAB (+ Submit) properly anchored to bottom-right, and optional Filter BottomSheet
	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions { return base }),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			if e.showFilters {
				return layout.Dimensions{}
			}
			gtx.Constraints.Min = gtx.Constraints.Max
			return layout.SE.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Bottom: 82, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.PrimaryBtn(gtx, &e.fabBtn, "+ Submit")
				})
			})
		}),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			if !e.showFilters {
				return layout.Dimensions{}
			}
			return th.BottomSheet(gtx, "Filter Resources", &e.closeFilter, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Format") }),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(exploreTypes), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &e.typeBtns[i], exploreTypes[i], e.selectedType == exploreTypes[i])
						})
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					// Pastel Bento Command Tiles (Lavender, Mint, Peach, Rose)
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						type bentoTile struct {
							icon, title, sub string
						}
						tiles := [6]bentoTile{
							{"sgpa", "SGPA & 75%", "Calc & attendance"},
							{"timer", "Study Timer", "25m focus sprint"},
							{"library", "Books & Labs", "AICTE · SQL · Git"},
							{"cheatsheets", "Cheat Sheets", "Inline quick view"},
							{"research", "Research & DRDO", "Faculty, labs & roadmap"},
							{"feedback", "Send Feedback", "Report bug or idea"},
						}
						pastelFor := func(idx int) (bg, border, iconBg, iconFg color.NRGBA) {
							if th.Dark {
								switch idx % 4 {
								case 0: // Teal-Mint
									return color.NRGBA{R: 35, G: 74, B: 82, A: 255}, color.NRGBA{R: 75, G: 150, B: 166, A: 160}, color.NRGBA{R: 156, G: 208, B: 214, A: 42}, color.NRGBA{R: 156, G: 208, B: 214, A: 255}
								case 1: // Frosted Slate
									return color.NRGBA{R: 37, G: 55, B: 70, A: 255}, color.NRGBA{R: 100, G: 135, B: 162, A: 160}, color.NRGBA{R: 203, G: 216, B: 227, A: 36}, color.NRGBA{R: 203, G: 216, B: 227, A: 255}
								case 2: // Icy Slate-Blue
									return color.NRGBA{R: 41, G: 64, B: 84, A: 255}, color.NRGBA{R: 115, G: 160, B: 195, A: 160}, color.NRGBA{R: 228, G: 238, B: 245, A: 36}, color.NRGBA{R: 157, G: 210, B: 230, A: 255}
								default: // Periwinkle
									return color.NRGBA{R: 50, G: 54, B: 99, A: 255}, color.NRGBA{R: 125, G: 130, B: 205, A: 160}, color.NRGBA{R: 161, G: 166, B: 217, A: 42}, color.NRGBA{R: 192, G: 196, B: 242, A: 255}
								}
							}
							switch idx % 4 {
							case 0: // Teal-Mint
								return color.NRGBA{R: 156, G: 208, B: 214, A: 255}, color.NRGBA{R: 118, G: 180, B: 188, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 200}, color.NRGBA{R: 35, G: 84, B: 95, A: 255}
							case 1: // Frosted Slate
								return color.NRGBA{R: 203, G: 216, B: 227, A: 255}, color.NRGBA{R: 165, G: 185, B: 202, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 210}, color.NRGBA{R: 46, G: 72, B: 93, A: 255}
							case 2: // Icy White-Blue
								return color.NRGBA{R: 228, G: 238, B: 245, A: 255}, color.NRGBA{R: 185, G: 206, B: 222, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 230}, color.NRGBA{R: 41, G: 87, B: 110, A: 255}
							default: // Periwinkle
								return color.NRGBA{R: 161, G: 166, B: 217, A: 255}, color.NRGBA{R: 128, G: 133, B: 192, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 200}, color.NRGBA{R: 51, G: 56, B: 107, A: 255}
							}
						}
						renderTile := func(gtx layout.Context, idx int) layout.Dimensions {
							t := tiles[idx]
							bg, border, iconBg, iconFg := pastelFor(idx)
							return e.quickBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return th.CardBg(gtx, 13, bg, border, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											sz := gtx.Dp(32)
											return layout.Stack{Alignment: layout.Center}.Layout(
												layout.Context{Ops: gtx.Ops, Now: gtx.Now, Metric: gtx.Metric, Constraints: layout.Exact(image.Pt(sz, sz))},
												layout.Expanded(func(gtx layout.Context) layout.Dimensions {
													th.neuRaised3D(gtx, image.Pt(sz, sz), 16, iconBg, color.NRGBA{R: 255, G: 255, B: 255, A: 40})
													return layout.Dimensions{Size: image.Pt(sz, sz)}
												}),
												layout.Stacked(func(gtx layout.Context) layout.Dimensions {
													return th.RowIcon(gtx, t.icon, iconFg, 16)
												}),
											)
										}),
										layout.Rigid(layout.Spacer{Height: 10}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(13.5), t.title)
											l.Color = th.P.Text
											l.Font.Weight = font.Bold
											l.MaxLines = 1
											return l.Layout(gtx)
										}),
										layout.Rigid(layout.Spacer{Height: 2}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(11), t.sub)
											l.Color = th.P.Muted
											l.MaxLines = 1
											return l.Layout(gtx)
										}),
									)
								})
							})
						}
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 0) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 1) }),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 2) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 3) }),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 4) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 5) }),
								)
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 14}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Pricing") }),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(explorePricing), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &e.pricingBtns[i], explorePricing[i], e.selectedPricing == explorePricing[i])
						})
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					// Pastel Bento Command Tiles (Lavender, Mint, Peach, Rose)
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						type bentoTile struct {
							icon, title, sub string
						}
						tiles := [6]bentoTile{
							{"sgpa", "SGPA & 75%", "Calc & attendance"},
							{"timer", "Study Timer", "25m focus sprint"},
							{"library", "Books & Labs", "AICTE · SQL · Git"},
							{"cheatsheets", "Cheat Sheets", "Inline quick view"},
							{"research", "Research & DRDO", "Faculty, labs & roadmap"},
							{"feedback", "Send Feedback", "Report bug or idea"},
						}
						pastelFor := func(idx int) (bg, border, iconBg, iconFg color.NRGBA) {
							if th.Dark {
								switch idx % 4 {
								case 0: // Teal-Mint
									return color.NRGBA{R: 35, G: 74, B: 82, A: 255}, color.NRGBA{R: 75, G: 150, B: 166, A: 160}, color.NRGBA{R: 156, G: 208, B: 214, A: 42}, color.NRGBA{R: 156, G: 208, B: 214, A: 255}
								case 1: // Frosted Slate
									return color.NRGBA{R: 37, G: 55, B: 70, A: 255}, color.NRGBA{R: 100, G: 135, B: 162, A: 160}, color.NRGBA{R: 203, G: 216, B: 227, A: 36}, color.NRGBA{R: 203, G: 216, B: 227, A: 255}
								case 2: // Icy Slate-Blue
									return color.NRGBA{R: 41, G: 64, B: 84, A: 255}, color.NRGBA{R: 115, G: 160, B: 195, A: 160}, color.NRGBA{R: 228, G: 238, B: 245, A: 36}, color.NRGBA{R: 157, G: 210, B: 230, A: 255}
								default: // Periwinkle
									return color.NRGBA{R: 50, G: 54, B: 99, A: 255}, color.NRGBA{R: 125, G: 130, B: 205, A: 160}, color.NRGBA{R: 161, G: 166, B: 217, A: 42}, color.NRGBA{R: 192, G: 196, B: 242, A: 255}
								}
							}
							switch idx % 4 {
							case 0: // Teal-Mint
								return color.NRGBA{R: 156, G: 208, B: 214, A: 255}, color.NRGBA{R: 118, G: 180, B: 188, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 200}, color.NRGBA{R: 35, G: 84, B: 95, A: 255}
							case 1: // Frosted Slate
								return color.NRGBA{R: 203, G: 216, B: 227, A: 255}, color.NRGBA{R: 165, G: 185, B: 202, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 210}, color.NRGBA{R: 46, G: 72, B: 93, A: 255}
							case 2: // Icy White-Blue
								return color.NRGBA{R: 228, G: 238, B: 245, A: 255}, color.NRGBA{R: 185, G: 206, B: 222, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 230}, color.NRGBA{R: 41, G: 87, B: 110, A: 255}
							default: // Periwinkle
								return color.NRGBA{R: 161, G: 166, B: 217, A: 255}, color.NRGBA{R: 128, G: 133, B: 192, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 200}, color.NRGBA{R: 51, G: 56, B: 107, A: 255}
							}
						}
						renderTile := func(gtx layout.Context, idx int) layout.Dimensions {
							t := tiles[idx]
							bg, border, iconBg, iconFg := pastelFor(idx)
							return e.quickBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return th.CardBg(gtx, 13, bg, border, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											sz := gtx.Dp(32)
											return layout.Stack{Alignment: layout.Center}.Layout(
												layout.Context{Ops: gtx.Ops, Now: gtx.Now, Metric: gtx.Metric, Constraints: layout.Exact(image.Pt(sz, sz))},
												layout.Expanded(func(gtx layout.Context) layout.Dimensions {
													th.neuRaised3D(gtx, image.Pt(sz, sz), 16, iconBg, color.NRGBA{R: 255, G: 255, B: 255, A: 40})
													return layout.Dimensions{Size: image.Pt(sz, sz)}
												}),
												layout.Stacked(func(gtx layout.Context) layout.Dimensions {
													return th.RowIcon(gtx, t.icon, iconFg, 16)
												}),
											)
										}),
										layout.Rigid(layout.Spacer{Height: 10}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(13.5), t.title)
											l.Color = th.P.Text
											l.Font.Weight = font.Bold
											l.MaxLines = 1
											return l.Layout(gtx)
										}),
										layout.Rigid(layout.Spacer{Height: 2}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(11), t.sub)
											l.Color = th.P.Muted
											l.MaxLines = 1
											return l.Layout(gtx)
										}),
									)
								})
							})
						}
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 0) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 1) }),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 2) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 3) }),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 4) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 5) }),
								)
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 14}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Level") }),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(exploreLevels), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &e.levelBtns[i], exploreLevels[i], e.selectedLevel == exploreLevels[i])
						})
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					// Pastel Bento Command Tiles (Lavender, Mint, Peach, Rose)
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						type bentoTile struct {
							icon, title, sub string
						}
						tiles := [6]bentoTile{
							{"sgpa", "SGPA & 75%", "Calc & attendance"},
							{"timer", "Study Timer", "25m focus sprint"},
							{"library", "Books & Labs", "AICTE · SQL · Git"},
							{"cheatsheets", "Cheat Sheets", "Inline quick view"},
							{"research", "Research & DRDO", "Faculty, labs & roadmap"},
							{"feedback", "Send Feedback", "Report bug or idea"},
						}
						pastelFor := func(idx int) (bg, border, iconBg, iconFg color.NRGBA) {
							if th.Dark {
								switch idx % 4 {
								case 0: // Teal-Mint
									return color.NRGBA{R: 35, G: 74, B: 82, A: 255}, color.NRGBA{R: 75, G: 150, B: 166, A: 160}, color.NRGBA{R: 156, G: 208, B: 214, A: 42}, color.NRGBA{R: 156, G: 208, B: 214, A: 255}
								case 1: // Frosted Slate
									return color.NRGBA{R: 37, G: 55, B: 70, A: 255}, color.NRGBA{R: 100, G: 135, B: 162, A: 160}, color.NRGBA{R: 203, G: 216, B: 227, A: 36}, color.NRGBA{R: 203, G: 216, B: 227, A: 255}
								case 2: // Icy Slate-Blue
									return color.NRGBA{R: 41, G: 64, B: 84, A: 255}, color.NRGBA{R: 115, G: 160, B: 195, A: 160}, color.NRGBA{R: 228, G: 238, B: 245, A: 36}, color.NRGBA{R: 157, G: 210, B: 230, A: 255}
								default: // Periwinkle
									return color.NRGBA{R: 50, G: 54, B: 99, A: 255}, color.NRGBA{R: 125, G: 130, B: 205, A: 160}, color.NRGBA{R: 161, G: 166, B: 217, A: 42}, color.NRGBA{R: 192, G: 196, B: 242, A: 255}
								}
							}
							switch idx % 4 {
							case 0: // Teal-Mint
								return color.NRGBA{R: 156, G: 208, B: 214, A: 255}, color.NRGBA{R: 118, G: 180, B: 188, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 200}, color.NRGBA{R: 35, G: 84, B: 95, A: 255}
							case 1: // Frosted Slate
								return color.NRGBA{R: 203, G: 216, B: 227, A: 255}, color.NRGBA{R: 165, G: 185, B: 202, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 210}, color.NRGBA{R: 46, G: 72, B: 93, A: 255}
							case 2: // Icy White-Blue
								return color.NRGBA{R: 228, G: 238, B: 245, A: 255}, color.NRGBA{R: 185, G: 206, B: 222, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 230}, color.NRGBA{R: 41, G: 87, B: 110, A: 255}
							default: // Periwinkle
								return color.NRGBA{R: 161, G: 166, B: 217, A: 255}, color.NRGBA{R: 128, G: 133, B: 192, A: 255}, color.NRGBA{R: 255, G: 255, B: 255, A: 200}, color.NRGBA{R: 51, G: 56, B: 107, A: 255}
							}
						}
						renderTile := func(gtx layout.Context, idx int) layout.Dimensions {
							t := tiles[idx]
							bg, border, iconBg, iconFg := pastelFor(idx)
							return e.quickBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return th.CardBg(gtx, 13, bg, border, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											sz := gtx.Dp(32)
											return layout.Stack{Alignment: layout.Center}.Layout(
												layout.Context{Ops: gtx.Ops, Now: gtx.Now, Metric: gtx.Metric, Constraints: layout.Exact(image.Pt(sz, sz))},
												layout.Expanded(func(gtx layout.Context) layout.Dimensions {
													th.neuRaised3D(gtx, image.Pt(sz, sz), 16, iconBg, color.NRGBA{R: 255, G: 255, B: 255, A: 40})
													return layout.Dimensions{Size: image.Pt(sz, sz)}
												}),
												layout.Stacked(func(gtx layout.Context) layout.Dimensions {
													return th.RowIcon(gtx, t.icon, iconFg, 16)
												}),
											)
										}),
										layout.Rigid(layout.Spacer{Height: 10}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(13.5), t.title)
											l.Color = th.P.Text
											l.Font.Weight = font.Bold
											l.MaxLines = 1
											return l.Layout(gtx)
										}),
										layout.Rigid(layout.Spacer{Height: 2}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(11), t.sub)
											l.Color = th.P.Muted
											l.MaxLines = 1
											return l.Layout(gtx)
										}),
									)
								})
							})
						}
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 0) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 1) }),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 2) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 3) }),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 4) }),
									layout.Rigid(layout.Spacer{Width: 10}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return renderTile(gtx, 5) }),
								)
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 14}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Sort By") }),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(exploreSorts), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &e.sortBtns[i], exploreSorts[i], e.sortBy == exploreSorts[i])
						})
					}),
				)
			})
		}),
	)
}

func chipGroup(th *Theme, labels []string, btns []widget.Clickable, active string) []layout.FlexChild {
	out := make([]layout.FlexChild, 0, len(labels))
	for i, lbl := range labels {
		idx := i
		val := lbl
		out = append(out, layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return layout.Inset{Right: 6}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Chip(gtx, &btns[idx], val, active == val)
			})
		}))
	}
	return out
}
