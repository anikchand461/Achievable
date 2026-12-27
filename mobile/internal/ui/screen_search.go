package ui

import (
	"fmt"
	"strings"

	"campushive/mobile/internal/data"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/unit"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type SearchScreen struct {
	app  *App
	list widget.List

	queryEd   widget.Editor
	clearBtn  widget.Clickable
	catIdx    int
	catBtns   [6]widget.Clickable
	itemBtns  []widget.Clickable
}

var searchCats = [6]string{"All", "Resources", "Library", "Cheat Sheets", "Research", "Tools & Perks"}

type searchResult struct {
	Category string
	Badge    string
	Title    string
	Subtitle string
	onTap    func()
}

func NewSearchScreen(a *App) *SearchScreen {
	return &SearchScreen{
		app:     a,
		list:    widget.List{List: layout.List{Axis: layout.Vertical}},
		queryEd: widget.Editor{SingleLine: true},
	}
}

func (s *SearchScreen) collectResults(q string) []searchResult {
	cat := searchCats[s.catIdx]
	match := func(fields ...string) bool {
		if q == "" {
			return true
		}
		hay := strings.ToLower(strings.Join(fields, " "))
		return strings.Contains(hay, q)
	}

	var out []searchResult

	// 1. Curated Resources + Approved Community Submissions
	if cat == "All" || cat == "Resources" {
		for _, r := range s.app.explore.combinedResources() {
			res := r
			if match(res.Title, res.Summary, res.Domain, res.Shelf, res.Type, strings.Join(res.Tags, " ")) {
				out = append(out, searchResult{
					Category: "Resources",
					Badge:    fmt.Sprintf("%s · %s · %d/9", data.ShelfName(res.Shelf), res.Type, res.Score),
					Title:    res.Title,
					Subtitle: res.Summary,
					onTap:    func() { s.app.OpenResource(res) },
				})
			}
		}
		for _, sh := range data.Shelves {
			shelf := sh
			if match(shelf.Name, shelf.Description, shelf.Group, shelf.Slug) {
				out = append(out, searchResult{
					Category: "Resources",
					Badge:    "Shelf · " + shelf.Group,
					Title:    shelf.Name,
					Subtitle: shelf.Description,
					onTap: func() {
						s.app.explore.selectedShelf = shelf.Slug
						s.app.pushHistory()
						s.app.tab = TabExplore
						s.app.sub = SubNone
						s.app.tabSub[TabExplore] = SubNone
						s.app.triggerAnim(-1)
					},
				})
			}
		}
	}

	// 2. Engineering Library & Tech Labs
	if cat == "All" || cat == "Library" {
		for _, it := range data.LibraryItems {
			item := it
			if match(item.Title, item.Category, item.Provider, item.Summary) {
				out = append(out, searchResult{
					Category: "Library",
					Badge:    item.Category + " · " + item.Provider,
					Title:    item.Title,
					Subtitle: item.Summary,
					onTap:    func() { openExternal(s.app, item.URL) },
				})
			}
		}
	}

	// 3. Cheat Sheets
	if cat == "All" || cat == "Cheat Sheets" {
		for _, cs := range data.CheatSheets {
			sheet := cs
			if match(sheet.Title, sheet.Category, sheet.Summary, strings.Join(sheet.Snippets, " ")) {
				out = append(out, searchResult{
					Category: "Cheat Sheets",
					Badge:    "Cheat Sheet · " + sheet.Category,
					Title:    sheet.Title,
					Subtitle: sheet.Summary,
					onTap:    func() { openExternal(s.app, sheet.URL) },
				})
			}
		}
	}

	// 4. Research Desk (Faculty & DRDO Labs)
	if cat == "All" || cat == "Research" {
		for _, f := range data.FacultyDirectory {
			fac := f
			if match(fac.Institute, fac.Department, fac.Focus) {
				out = append(out, searchResult{
					Category: "Research",
					Badge:    "Faculty Directory",
					Title:    fac.Institute + " — " + fac.Department,
					Subtitle: fac.Focus,
					onTap:    func() { openExternal(s.app, fac.PortalURL) },
				})
			}
		}
		for _, d := range data.DrdoLabs {
			lab := d
			if match(lab.Code, lab.Name, lab.City, lab.Domain) {
				out = append(out, searchResult{
					Category: "Research",
					Badge:    "DRDO · " + lab.Code + " · " + lab.City,
					Title:    lab.Name,
					Subtitle: lab.Domain,
					onTap:    func() { openExternal(s.app, lab.URL) },
				})
			}
		}
	}

	// 5. Tools, Learning Paths, Hackathons, Deals, Open Source & App Pages
	if cat == "All" || cat == "Tools & Perks" {
		type toolLink struct {
			badge, title, sub string
			action            func()
		}
		appPages := []toolLink{
			{"App Tool", "SGPA, 75% Attendance & Target CGPA", "Universal SGPA calculator, bunk/attend planner & target CGPA", func() { s.app.OpenSub(SubSGPA) }},
			{"App Tool", "Study Timer (Pomodoro)", "Customizable 25/5, 50/10, 15/3 focus timer", func() { s.app.OpenSub(SubTimer) }},
			{"App Tool", "Research Desk", "IIT/IISc/NIT faculty, DRDO labs & research roadmap", func() { s.app.OpenSub(SubResearch) }},
			{"App Tool", "Engineering Library & Tech Labs", "AICTE e-Kumbh, IIT Virtual Labs, SQLite, Hoppscotch & more", func() { s.app.OpenSub(SubLibrary) }},
			{"App Tool", "Cheat Sheets", "Quick references with inline snippets", func() { s.app.OpenSub(SubCheatSheets) }},
			{"App Tool", "Hackathons", "Live Devfolio, Unstop & Devpost events", func() { s.app.OpenSub(SubHackathons) }},
			{"App Tool", "Break Zone", "Built-in mini-game, Monkeytype, Lichess & Excalidraw", func() { s.app.OpenSub(SubFun) }},
			{"App Page", "Tech Feed", "Live Hacker News, Dev.to & Lobste.rs articles", func() { s.app.OpenSub(SubNews) }},
			{"App Page", "Saved Bookmarks", "Your saved resources", func() { s.app.OpenSub(SubSaved) }},
			{"App Page", "Campus Hub (PYQs & MAR)", "MAKAUT & HIT PYQs, MAR 100 tracker & portals", func() {
				s.app.pushHistory()
				s.app.tab = TabCampus
				s.app.sub = SubNone
				s.app.tabSub[TabCampus] = SubNone
				s.app.triggerAnim(1)
			}},
		}
		for _, ap := range appPages {
			item := ap
			if match(item.badge, item.title, item.sub) {
				out = append(out, searchResult{
					Category: "Tools & Perks",
					Badge:    item.badge,
					Title:    item.title,
					Subtitle: item.sub,
					onTap:    item.action,
				})
			}
		}

		for _, lp := range data.LearningPaths {
			path := lp
			if match(path.Title, path.Subtitle, path.Audience) {
				out = append(out, searchResult{
					Category: "Tools & Perks",
					Badge:    "Learning Path · " + path.Duration,
					Title:    path.Title,
					Subtitle: path.Subtitle,
					onTap: func() {
						s.app.pushHistory()
						s.app.tab = TabPaths
						s.app.sub = SubNone
						s.app.tabSub[TabPaths] = SubNone
						s.app.triggerAnim(-1)
					},
				})
			}
		}

		hacks := s.app.store.Get().CachedHackathons
		if len(hacks) == 0 {
			hacks = data.StaticHackathons
		}
		for _, h := range hacks {
			hack := h
			if match(hack.Title, hack.Organizer, hack.Location, hack.Region, hack.Source, strings.Join(hack.Tags, " ")) {
				out = append(out, searchResult{
					Category: "Tools & Perks",
					Badge:    "Hackathon · " + hack.Region,
					Title:    hack.Title,
					Subtitle: hack.Organizer + " · " + hack.Location,
					onTap:    func() { openExternal(s.app, hack.URL) },
				})
			}
		}

		for _, dl := range data.StudentDeals {
			deal := dl
			if match(deal.Title, deal.Provider, deal.Category, deal.Badge, deal.Summary) {
				out = append(out, searchResult{
					Category: "Tools & Perks",
					Badge:    "Student Deal · " + deal.Provider,
					Title:    deal.Title,
					Subtitle: deal.Summary,
					onTap:    func() { openExternal(s.app, deal.URL) },
				})
			}
		}

		for _, pr := range data.Programs {
			prog := pr
			if match(prog.Title, prog.Organizer, prog.Stipend, prog.Description) {
				out = append(out, searchResult{
					Category: "Tools & Perks",
					Badge:    "Open Source · " + prog.Organizer,
					Title:    prog.Title,
					Subtitle: prog.Description,
					onTap:    func() { openExternal(s.app, prog.URL) },
				})
			}
		}
	}

	return out
}

func (s *SearchScreen) Layout(gtx layout.Context) layout.Dimensions {
	th := s.app.th

	if s.clearBtn.Clicked(gtx) {
		s.queryEd.SetText("")
	}
	for i := range s.catBtns {
		if s.catBtns[i].Clicked(gtx) {
			s.catIdx = i
		}
	}

	q := strings.ToLower(strings.TrimSpace(s.queryEd.Text()))
	results := s.collectResults(q)
	const maxDisplay = 60
	truncated := len(results) > maxDisplay
	if truncated {
		results = results[:maxDisplay]
	}

	if len(s.itemBtns) < len(results) {
		s.itemBtns = make([]widget.Clickable, len(results))
	}
	for i := range results {
		if s.itemBtns[i].Clicked(gtx) {
			results[i].onTap()
		}
	}

	return th.List(gtx, &s.list, len(results)+1, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.H1(gtx, "Global Search")
					}),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, "Jump to any resource, shelf, cheat sheet, lab, tool, or portal.")
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return th.InputBox(gtx, &s.queryEd, "Search everything in CampusHive...")
							}),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								if q == "" {
									return layout.Dimensions{}
								}
								return layout.Inset{Left: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									return th.SecondaryBtn(gtx, &s.clearBtn, "Clear")
								})
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(searchCats), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &s.catBtns[i], searchCats[i], s.catIdx == i)
						})
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						lbl := fmt.Sprintf("%d results", len(results))
						if truncated {
							lbl = fmt.Sprintf("Showing top %d results — refine search to narrow", maxDisplay)
						}
						return th.Caption(gtx, lbl)
					}),
				)
			})
		}

		res := results[idx-1]
		padBottom := unit.Dp(8)
		if idx == len(results) {
			padBottom = dockClearance
		}
		return layout.Inset{Top: 4, Bottom: padBottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return s.itemBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Badge(gtx, res.Badge, th.P.BrandSoft, th.P.BrandText)
						}),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							l := material.Label(th.Mat, unit.Sp(15), res.Title)
							l.Color = th.P.Text
							l.Font.Weight = font.SemiBold
							l.MaxLines = 2
							l.Truncator = "..."
							return l.Layout(gtx)
						}),
						layout.Rigid(layout.Spacer{Height: 3}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							l := material.Label(th.Mat, unit.Sp(12.5), res.Subtitle)
							l.Color = th.P.Muted
							l.MaxLines = 2
							l.Truncator = "..."
							return l.Layout(gtx)
						}),
					)
				})
			})
		})
	})
}
