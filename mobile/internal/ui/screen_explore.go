package ui

import (
	"fmt"
	"sort"
	"strings"
	"sync"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/data"
	"gioui.org/font"
	"gioui.org/layout"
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
	sortBy          string
	showFilters     bool

	filterBtn   widget.Clickable
	closeFilter widget.Clickable
	fabBtn      widget.Clickable
	savedStat   widget.Clickable
	marStat     widget.Clickable
	shelfBtns   []widget.Clickable
	typeBtns    []widget.Clickable
	pricingBtns []widget.Clickable
	sortBtns    []widget.Clickable
	itemBtns    []widget.Clickable

	mu          sync.Mutex
	submissions []api.Submission
}

var (
	exploreTypes   = []string{"All", "Course", "Tool", "Article", "Book", "Sheet"}
	explorePricing = []string{"All", "Free", "Freemium", "Paid"}
	exploreSorts   = []string{"Score", "Newest", "Title"}
)

func NewExploreScreen(a *App) *ExploreScreen {
	return &ExploreScreen{
		app:             a,
		searchEd:        widget.Editor{SingleLine: true},
		list:            widget.List{List: layout.List{Axis: layout.Vertical}},
		shelfRow:        widget.List{List: layout.List{Axis: layout.Horizontal}},
		selectedShelf:   "all",
		selectedType:    "All",
		selectedPricing: "All",
		sortBy:          "Score",
		shelfBtns:       make([]widget.Clickable, len(data.Shelves)+1),
		typeBtns:        make([]widget.Clickable, len(exploreTypes)),
		pricingBtns:     make([]widget.Clickable, len(explorePricing)),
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
		all = append(all, data.Resource{
			Slug:       "sub-" + s.ID,
			Title:      s.Title,
			URL:        s.URL,
			Domain:     extractDomain(s.URL),
			Shelf:      s.Shelf,
			Type:       s.Type,
			Pricing:    s.Pricing,
			Summary:    note,
			Review:     "Community contribution reviewed and published to Explore.",
			Score:      8,
			Tags:       []string{"Community", s.Type},
			AddedAt:    added,
			IsThisWeek: true,
		})
	}
	return all
}

func (e *ExploreScreen) filtered() []data.Resource {
	q := strings.ToLower(strings.TrimSpace(e.searchEd.Text()))
	var out []data.Resource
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
		if q != "" {
			hay := strings.ToLower(r.Title + " " + r.Summary + " " + r.Domain + " " + strings.Join(r.Tags, " "))
			if !strings.Contains(hay, q) {
				continue
			}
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
			if out[i].Score != out[j].Score {
				return out[i].Score > out[j].Score
			}
			return out[i].Title < out[j].Title
		})
	}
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
	}
	if e.savedStat.Clicked(gtx) {
		e.app.OpenSub(SubSaved)
	}
	if e.marStat.Clicked(gtx) {
		e.app.pushHistory()
		e.app.tab = TabCampus
		e.app.sub = SubNone
		e.app.triggerAnim(1)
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
	for i, s := range exploreSorts {
		if e.sortBtns[i].Clicked(gtx) {
			e.sortBy = s
		}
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
	st := e.app.store.Get()
	marPts := 0
	for _, m := range data.MarActivities {
		if e.app.store.IsMarChecked(m.ID) {
			marPts += m.Points
		}
	}

	base := th.List(gtx, &e.list, len(items)+1, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 12, Bottom: 6, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					// Single compact 48dp stat strip (Saved + MAR Progress)
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						h := gtx.Dp(48)
						gtx.Constraints.Min.X = gtx.Constraints.Max.X
						gtx.Constraints.Min.Y = h
						gtx.Constraints.Max.Y = h
						return layout.Background{}.Layout(gtx,
							func(gtx layout.Context) layout.Dimensions {
								fillBox(gtx, gtx.Constraints.Min, 14, th.P.Surface)
								strokeBox(gtx, gtx.Constraints.Min, 14, hairlineBorder(th.P.Line), 1)
								return layout.Dimensions{Size: gtx.Constraints.Min}
							},
							func(gtx layout.Context) layout.Dimensions {
								return layout.Inset{Left: 14, Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
										layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
											return e.savedStat.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
												return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
													layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Saved: ") }),
													layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														l := material.Label(th.Mat, unit.Sp(13), fmt.Sprintf("%d", len(st.SavedSlugs)))
														l.Color = th.P.Text
														l.Font.Weight = font.Bold
														return l.Layout(gtx)
													}),
												)
											})
										}),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Caption(gtx, "·")
										}),
										layout.Rigid(layout.Spacer{Width: 10}.Layout),
										layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
											return e.marStat.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
												return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
													layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "MAR: ") }),
													layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														l := material.Label(th.Mat, unit.Sp(13), fmt.Sprintf("%d/100", marPts))
														l.Color = th.P.BrandText
														l.Font.Weight = font.Bold
														return l.Layout(gtx)
													}),
												)
											})
										}),
									)
								})
							},
						)
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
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
						return material.List(th.Mat, &e.shelfRow).Layout(gtx, len(data.Shelves)+1, func(gtx layout.Context, si int) layout.Dimensions {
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
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Badge(gtx, fmt.Sprintf("%s · %s", r.Type, r.Pricing), th.P.BrandSoft, th.P.BrandText)
								}),
								layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
									return layout.Dimensions{}
								}),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Badge(gtx, fmt.Sprintf("%d/9", r.Score), th.P.SuccessSoft, th.P.Success)
								}),
							)
						}),
						layout.Rigid(layout.Spacer{Height: 8}.Layout),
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
							l := material.Label(th.Mat, unit.Sp(13), r.Summary)
							l.Color = th.P.Muted
							l.LineHeight = unit.Sp(18)
							l.MaxLines = 2
							l.Truncator = "..."
							return l.Layout(gtx)
						}),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Caption(gtx, fmt.Sprintf("%s · %s", data.ShelfName(r.Shelf), r.Domain))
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
				return layout.Inset{Bottom: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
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
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Pricing") }),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(explorePricing), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &e.pricingBtns[i], explorePricing[i], e.selectedPricing == explorePricing[i])
						})
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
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
