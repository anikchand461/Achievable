package ui

import (
	"fmt"
	"math"
	"strconv"
	"strings"
	"sync"
	"time"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/data"
	"campushive/mobile/internal/store"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/unit"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

// ExtrasScreen holds state for the Research Desk, Universal SGPA/Attendance,
// Open-Access Library & Tech Labs, Cheat Sheets, Study Timer, and Break Zone.
type ExtrasScreen struct {
	app  *App
	list widget.List

	// Research Desk
	resTab      int // 0=Faculty, 1=DRDO, 2=Roadmap
	resTabBtns  [3]widget.Clickable
	resSearch   widget.Editor
	facBtns     []widget.Clickable
	drdoBtns    []widget.Clickable
	roadChkBtns []widget.Clickable
	roadResBtns []widget.Clickable

	// Universal SGPA / Attendance / Target CGPA
	sgpaTab      int // 0=SGPA, 1=Attendance, 2=Target CGPA
	sgpaTabBtns  [3]widget.Clickable
	sgpaRows     []store.CgpaRow
	sgpaNameEds  []*widget.Editor
	sgpaCredEds  []*widget.Editor
	sgpaGrdBtns  []widget.Clickable
	sgpaDelBtns  []widget.Clickable
	sgpaAddBtn   widget.Clickable
	sgpaResetBtn widget.Clickable

	attAttendedEd widget.Editor
	attTotalEd    widget.Editor

	tgtCurCgpaEd   widget.Editor
	tgtCompCredEd  widget.Editor
	tgtNextCredEd  widget.Editor
	tgtGoalCgpaEd  widget.Editor

	// Library & Tech Labs
	libCat        string // "All", "Books", "Tech Labs"
	libCatBtns    [3]widget.Clickable
	libSearch     widget.Editor
	libSearchBtn  widget.Clickable
	libBtns       []widget.Clickable
	bookTopic     string
	bookTopicBtns [7]widget.Clickable
	bookBtns      []widget.Clickable
	bookMu        sync.Mutex
	books         []api.LibraryBook
	bookLoading   bool
	booksInit     bool

	// Community GitLab Books
	contribCat     string
	contribCatBtns []widget.Clickable
	contribSearch  widget.Editor
	contribBtns    []widget.Clickable

	// Cheat Sheets
	csSearch   widget.Editor
	csExpanded map[string]bool
	csTogBtns  []widget.Clickable
	csOpenBtns []widget.Clickable

	// Study Timer (Pomodoro)
	timerRunning   bool
	timerIsBreak   bool
	timerFocusMins int
	timerBreakMins int
	timerRemaining time.Duration
	timerLastTick  time.Time
	timerSessions  int
	timerStartBtn  widget.Clickable
	timerResetBtn  widget.Clickable
	timerModeBtn   widget.Clickable
	timerPresetBtn [3]widget.Clickable

	// Break Zone (/fun)
	funBtns []widget.Clickable
}

func NewExtrasScreen(a *App) *ExtrasScreen {
	e := &ExtrasScreen{
		app:            a,
		list:           widget.List{List: layout.List{Axis: layout.Vertical}},
		resSearch:      widget.Editor{SingleLine: true},
		facBtns:        make([]widget.Clickable, len(data.FacultyDirectory)),
		drdoBtns:       make([]widget.Clickable, len(data.DrdoLabs)),
		roadChkBtns:    make([]widget.Clickable, len(data.ResearchRoadmap)),
		roadResBtns:    make([]widget.Clickable, len(data.ResearchRoadmap)),
		attAttendedEd:  widget.Editor{SingleLine: true},
		attTotalEd:     widget.Editor{SingleLine: true},
		tgtCurCgpaEd:   widget.Editor{SingleLine: true},
		tgtCompCredEd:  widget.Editor{SingleLine: true},
		tgtNextCredEd:  widget.Editor{SingleLine: true},
		tgtGoalCgpaEd:  widget.Editor{SingleLine: true},
		libCat:         "All",
		libSearch:      widget.Editor{SingleLine: true},
		libBtns:        make([]widget.Clickable, len(data.LibraryItems)),
		bookTopic:      "Algorithms",
		contribCat:     "Data_Science",
		contribCatBtns: make([]widget.Clickable, len(data.ContributorCategories)+1),
		contribSearch:  widget.Editor{SingleLine: true},
		contribBtns:    make([]widget.Clickable, len(data.ContributorBooks)),
		csSearch:       widget.Editor{SingleLine: true},
		csExpanded:     make(map[string]bool),
		csTogBtns:      make([]widget.Clickable, len(data.CheatSheets)),
		csOpenBtns:     make([]widget.Clickable, len(data.CheatSheets)),
		timerFocusMins: 25,
		timerBreakMins: 5,
		timerRemaining: 25 * time.Minute,
		funBtns:        make([]widget.Clickable, len(data.FunItems)),
	}
	e.attAttendedEd.SetText("36")
	e.attTotalEd.SetText("45")
	e.tgtCurCgpaEd.SetText("8.1")
	e.tgtCompCredEd.SetText("80")
	e.tgtNextCredEd.SetText("22")
	e.tgtGoalCgpaEd.SetText("8.5")
	e.initSgpaRows(a.store.Get().CgpaRows)
	return e
}

func (e *ExtrasScreen) initSgpaRows(rows []store.CgpaRow) {
	e.sgpaRows = append([]store.CgpaRow(nil), rows...)
	e.sgpaNameEds = make([]*widget.Editor, len(rows))
	e.sgpaCredEds = make([]*widget.Editor, len(rows))
	e.sgpaGrdBtns = make([]widget.Clickable, len(rows))
	e.sgpaDelBtns = make([]widget.Clickable, len(rows))
	for i, r := range rows {
		ne := &widget.Editor{SingleLine: true}
		ne.SetText(r.Name)
		ce := &widget.Editor{SingleLine: true}
		ce.SetText(fmt.Sprintf("%g", r.Credits))
		e.sgpaNameEds[i] = ne
		e.sgpaCredEds[i] = ce
	}
}

func (e *ExtrasScreen) persistSgpaRows() {
	for i := range e.sgpaRows {
		e.sgpaRows[i].Name = e.sgpaNameEds[i].Text()
		if v, err := strconv.ParseFloat(strings.TrimSpace(e.sgpaCredEds[i].Text()), 64); err == nil && v >= 0 {
			e.sgpaRows[i].Credits = v
		}
	}
	e.app.store.SetCgpaRows(e.sgpaRows)
}

func (e *ExtrasScreen) layoutHeader(gtx layout.Context, title, subtitle string) layout.Dimensions {
	th := e.app.th
	return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
		layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, title) }),
		layout.Rigid(layout.Spacer{Height: 4}.Layout),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, subtitle) }),
	)
}

func (e *ExtrasScreen) layoutTabs(gtx layout.Context, labels []string, btns []widget.Clickable, active *int) layout.Dimensions {
	th := e.app.th
	for i := range btns {
		if btns[i].Clicked(gtx) {
			*active = i
		}
	}
	return th.FlowWrap(gtx, 8, 8, len(labels), func(gtx layout.Context, i int) layout.Dimensions {
		return th.Chip(gtx, &btns[i], labels[i], *active == i)
	})
}

// ---------------------------------------------------------------------------
// 1. Research Desk (/research)
// ---------------------------------------------------------------------------

func cheatSheetThumbKey(id string) string {
	switch id {
	case "cs-bigo":
		return "big-o"
	case "cs-git":
		return "git"
	case "cs-linux":
		return "linux"
	case "cs-docker":
		return "docker"
	case "cs-sql":
		return "sql"
	case "cs-sysdesign":
		return "system-design-primer"
	case "cs-python":
		return "python"
	case "cs-cpp":
		return "cpp"
	default:
		return strings.TrimPrefix(id, "cs-")
	}
}

func libraryThumbKey(id string) string {
	switch id {
	case "lib-vlabs":
		return "iit-virtual-labs"
	case "lib-sqlite":
		return "sqlime-playground"
	case "lib-godbolt":
		return "godbolt-compiler"
	case "lib-webvm":
		return "webvm-linux"
	case "lib-tfplay":
		return "tf-playground"
	case "lib-nandgame":
		return "nandgame-cpu"
	case "lib-learngit":
		return "learn-git-branching"
	case "lib-ekumbh":
		return "nptel-swayam-moocs"
	case "lib-openstax":
		return "harvard-cs50"
	case "lib-mitocw":
		return "missing-semester"
	default:
		return strings.TrimPrefix(id, "lib-")
	}
}

func funThumbKey(id string) string {
	if strings.Contains(id, "moodist") {
		return "fun-moodist"
	}
	if strings.Contains(id, "music") {
		return "fun-music-lab"
	}
	if strings.Contains(id, "hexgl") {
		return "fun-hexgl"
	}
	return "fun-" + id
}

func (e *ExtrasScreen) LayoutResearch(gtx layout.Context) layout.Dimensions {
	th := e.app.th
	q := strings.ToLower(strings.TrimSpace(e.resSearch.Text()))

	for i, f := range data.FacultyDirectory {
		if e.facBtns[i].Clicked(gtx) {
			openExternal(e.app, f.PortalURL)
		}
	}
	for i, d := range data.DrdoLabs {
		if e.drdoBtns[i].Clicked(gtx) {
			openExternal(e.app, d.URL)
		}
	}
	for i, st := range data.ResearchRoadmap {
		if e.roadChkBtns[i].Clicked(gtx) {
			e.app.store.ToggleResearchStep(st.ID)
		}
		if e.roadResBtns[i].Clicked(gtx) {
			openExternal(e.app, st.ResourceURL)
		}
	}

	doneCount := 0
	for _, st := range data.ResearchRoadmap {
		if e.app.store.IsResearchStepDone(st.ID) {
			doneCount++
		}
	}

	return th.List(gtx, &e.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 14, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			kids := []layout.FlexChild{
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return e.layoutHeader(gtx, "Research Desk", "IIT/IISc/NIT faculty directories, DRDO labs, and a step-by-step roadmap.")
				}),
				layout.Rigid(layout.Spacer{Height: 8}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.Badge(gtx, fmt.Sprintf("%d/%d Roadmap Steps Done", doneCount, len(data.ResearchRoadmap)), th.P.BrandSoft, th.P.BrandText)
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return e.layoutTabs(gtx, []string{"Faculty Directory", "DRDO Labs", "Roadmap"}, e.resTabBtns[:], &e.resTab)
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
			}

			if e.resTab != 2 {
				hint := "Search institute, dept, or domain..."
				if e.resTab == 1 {
					hint = "Search DRDO lab, city, or domain..."
				}
				kids = append(kids,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.InputBox(gtx, &e.resSearch, hint)
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
				)
			}

			switch e.resTab {
			case 0:
				for i, f := range data.FacultyDirectory {
					idx := i
					fac := f
					if q != "" && !strings.Contains(strings.ToLower(fac.Institute+" "+fac.Department+" "+fac.Focus), q) {
						continue
					}
					kids = append(kids,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return e.facBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return DrawThumb(gtx, th, "res-"+fac.ID, "", 84, 62, 10)
										}),
										layout.Rigid(layout.Spacer{Width: 12}.Layout),
										layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
											return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.H2(gtx, fac.Institute)
												}),
												layout.Rigid(layout.Spacer{Height: 3}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.Body(gtx, fac.Department)
												}),
												layout.Rigid(layout.Spacer{Height: 3}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.Caption(gtx, fac.Focus)
												}),
												layout.Rigid(layout.Spacer{Height: 6}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.Badge(gtx, "Open Faculty Directory ->", th.P.BrandSoft, th.P.BrandText)
												}),
											)
										}),
									)
								})
							})
						}),
						layout.Rigid(layout.Spacer{Height: 10}.Layout),
					)
				}
			case 1:
				for i, d := range data.DrdoLabs {
					idx := i
					lab := d
					if q != "" && !strings.Contains(strings.ToLower(lab.Code+" "+lab.Name+" "+lab.City+" "+lab.Domain), q) {
						continue
					}
					kids = append(kids,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return e.drdoBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return DrawThumb(gtx, th, "res-"+lab.ID, "", 84, 62, 10)
										}),
										layout.Rigid(layout.Spacer{Width: 12}.Layout),
										layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
											return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.Badge(gtx, lab.Code+" · "+lab.City, th.P.BrandSoft, th.P.Success)
												}),
												layout.Rigid(layout.Spacer{Height: 5}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.H2(gtx, lab.Name)
												}),
												layout.Rigid(layout.Spacer{Height: 3}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.Caption(gtx, lab.Domain)
												}),
											)
										}),
									)
								})
							})
						}),
						layout.Rigid(layout.Spacer{Height: 10}.Layout),
					)
				}
			case 2:
				for i, st := range data.ResearchRoadmap {
					idx := i
					step := st
					done := e.app.store.IsResearchStepDone(step.ID)
					kids = append(kids,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return e.roadChkBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
											return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													lbl := "[ ] " + step.Phase
													col := th.P.BrandText
													if done {
														lbl = "[Done] " + step.Phase
														col = th.P.Success
													}
													return th.Badge(gtx, lbl, th.P.Surface2, col)
												}),
												layout.Rigid(layout.Spacer{Height: 6}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.H2(gtx, step.Title)
												}),
												layout.Rigid(layout.Spacer{Height: 4}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.Muted(gtx, step.Detail)
												}),
											)
										})
									}),
									layout.Rigid(layout.Spacer{Height: 10}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.SecondaryBtn(gtx, &e.roadResBtns[idx], step.ResourceLabel+" ->")
									}),
								)
							})
						}),
						layout.Rigid(layout.Spacer{Height: 10}.Layout),
					)
				}
			}

			return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
		})
	})
}

// ---------------------------------------------------------------------------
// 2. Universal SGPA, 75% Attendance & Target CGPA (/sgpa)
// ---------------------------------------------------------------------------

func (e *ExtrasScreen) LayoutSGPA(gtx layout.Context) layout.Dimensions {
	th := e.app.th

	if e.sgpaAddBtn.Clicked(gtx) {
		e.persistSgpaRows()
		newRow := store.CgpaRow{Name: fmt.Sprintf("Subject %d", len(e.sgpaRows)+1), Credits: 3, Grade: "A"}
		e.initSgpaRows(append(e.sgpaRows, newRow))
		e.app.store.SetCgpaRows(e.sgpaRows)
	}
	if e.sgpaResetBtn.Clicked(gtx) {
		e.initSgpaRows([]store.CgpaRow{
			{Name: "Core Subject 1", Credits: 3, Grade: "E"},
			{Name: "Core Subject 2", Credits: 3, Grade: "O"},
			{Name: "Core Subject 3", Credits: 3, Grade: "A"},
			{Name: "Lab Course", Credits: 2, Grade: "O"},
		})
		e.app.store.SetCgpaRows(e.sgpaRows)
	}

	delIdx := -1
	for i := range e.sgpaRows {
		if e.sgpaGrdBtns[i].Clicked(gtx) {
			cur := e.sgpaRows[i].Grade
			next := gradeOrder[0]
			for gi, g := range gradeOrder {
				if g == cur {
					next = gradeOrder[(gi+1)%len(gradeOrder)]
					break
				}
			}
			e.sgpaRows[i].Grade = next
			e.persistSgpaRows()
		}
		if e.sgpaDelBtns[i].Clicked(gtx) {
			delIdx = i
		}
	}
	if delIdx >= 0 && len(e.sgpaRows) > 1 {
		e.persistSgpaRows()
		rows := append(e.sgpaRows[:delIdx], e.sgpaRows[delIdx+1:]...)
		e.initSgpaRows(rows)
		e.app.store.SetCgpaRows(e.sgpaRows)
	}

	return th.List(gtx, &e.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 14, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			kids := []layout.FlexChild{
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return e.layoutHeader(gtx, "SGPA & Attendance", "Universal SGPA calculator, 75% attendance tracker, and target CGPA planner.")
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return e.layoutTabs(gtx, []string{"SGPA", "75% Attendance", "Target CGPA"}, e.sgpaTabBtns[:], &e.sgpaTab)
				}),
				layout.Rigid(layout.Spacer{Height: 14}.Layout),
			}

			switch e.sgpaTab {
			case 0:
				var totalCred, totalPts float64
				for i, r := range e.sgpaRows {
					cr := r.Credits
					if v, err := strconv.ParseFloat(strings.TrimSpace(e.sgpaCredEds[i].Text()), 64); err == nil && v >= 0 {
						cr = v
					}
					totalCred += cr
					totalPts += cr * gradePoints[r.Grade]
				}
				sgpa := 0.0
				if totalCred > 0 {
					sgpa = totalPts / totalCred
				}
				kids = append(kids,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.AccentCard(gtx, 16, th.P.Brand, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
								layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Estimated SGPA") }),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(28), fmt.Sprintf("%.2f", sgpa))
											l.Color = th.P.Text
											l.Font.Weight = font.Bold
											return l.Layout(gtx)
										}),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Caption(gtx, fmt.Sprintf("Total Credits: %g", totalCred))
										}),
									)
								}),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.CircularGauge(gtx, float32(sgpa/10.0), 60, th.P.Success, fmt.Sprintf("%.1f", sgpa))
								}),
							)
						})
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
				)
				for i := range e.sgpaRows {
					idx := i
					kids = append(kids,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Card(gtx, 12, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return th.InputBox(gtx, e.sgpaNameEds[idx], "Subject")
									}),
									layout.Rigid(layout.Spacer{Width: 6}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										gtx.Constraints.Min.X = gtx.Dp(54)
										gtx.Constraints.Max.X = gtx.Dp(54)
										return th.InputBox(gtx, e.sgpaCredEds[idx], "Cr")
									}),
									layout.Rigid(layout.Spacer{Width: 6}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Chip(gtx, &e.sgpaGrdBtns[idx], e.sgpaRows[idx].Grade, true)
									}),
									layout.Rigid(layout.Spacer{Width: 4}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.SecondaryBtn(gtx, &e.sgpaDelBtns[idx], "X")
									}),
								)
							})
						}),
						layout.Rigid(layout.Spacer{Height: 8}.Layout),
					)
				}
				kids = append(kids,
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return th.PrimaryBtn(gtx, &e.sgpaAddBtn, "+ Add Subject")
							}),
							layout.Rigid(layout.Spacer{Width: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.SecondaryBtn(gtx, &e.sgpaResetBtn, "Reset")
							}),
						)
					}),
				)

			case 1:
				att, _ := strconv.Atoi(strings.TrimSpace(e.attAttendedEd.Text()))
				tot, _ := strconv.Atoi(strings.TrimSpace(e.attTotalEd.Text()))
				pct := 0.0
				if tot > 0 {
					pct = float64(att) * 100.0 / float64(tot)
				}
				statusMsg := "Enter classes attended and total classes held."
				col := th.P.Muted
				if tot > 0 {
					if pct >= 75.0 {
						bunk := int(math.Floor(float64(att)/0.75)) - tot
						if bunk < 0 {
							bunk = 0
						}
						statusMsg = fmt.Sprintf("Safe! You can miss up to %d more class(es) and stay >= 75%%.", bunk)
						col = th.P.Success
					} else {
						need := int(math.Ceil((0.75*float64(tot) - float64(att)) / 0.25))
						if need < 0 {
							need = 0
						}
						statusMsg = fmt.Sprintf("Shortage! Attend %d consecutive class(es) to reach 75%%.", need)
						col = th.P.Danger
					}
				}
				kids = append(kids,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Badge(gtx, fmt.Sprintf("Current Attendance: %.1f%%", pct), th.P.Surface2, col)
								}),
								layout.Rigid(layout.Spacer{Height: 10}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Body(gtx, statusMsg)
								}),
								layout.Rigid(layout.Spacer{Height: 14}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Classes Attended") }),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.InputBox(gtx, &e.attAttendedEd, "e.g. 36")
								}),
								layout.Rigid(layout.Spacer{Height: 10}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Total Classes Held") }),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.InputBox(gtx, &e.attTotalEd, "e.g. 45")
								}),
							)
						})
					}),
				)

			case 2:
				curCgpa, _ := strconv.ParseFloat(strings.TrimSpace(e.tgtCurCgpaEd.Text()), 64)
				compCr, _ := strconv.ParseFloat(strings.TrimSpace(e.tgtCompCredEd.Text()), 64)
				nextCr, _ := strconv.ParseFloat(strings.TrimSpace(e.tgtNextCredEd.Text()), 64)
				goalCgpa, _ := strconv.ParseFloat(strings.TrimSpace(e.tgtGoalCgpaEd.Text()), 64)

				reqSgpa := 0.0
				msg := "Fill in your current CGPA and credit counts."
				col := th.P.Muted
				if nextCr > 0 {
					reqSgpa = (goalCgpa*(compCr+nextCr) - curCgpa*compCr) / nextCr
					if reqSgpa <= 10.0 && reqSgpa >= 0 {
						msg = fmt.Sprintf("You need %.2f SGPA next semester to hit %.2f CGPA.", reqSgpa, goalCgpa)
						col = th.P.Success
					} else if reqSgpa > 10.0 {
						msg = fmt.Sprintf("Requires %.2f SGPA (> 10.0) — aim across 2+ semesters.", reqSgpa)
						col = th.P.Danger
					} else {
						msg = "Target already achieved!"
						col = th.P.Success
					}
				}
				kids = append(kids,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Badge(gtx, fmt.Sprintf("Required SGPA: %.2f", reqSgpa), th.P.Surface2, col)
								}),
								layout.Rigid(layout.Spacer{Height: 8}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Body(gtx, msg) }),
								layout.Rigid(layout.Spacer{Height: 14}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Current CGPA") }),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &e.tgtCurCgpaEd, "8.1") }),
								layout.Rigid(layout.Spacer{Height: 10}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Completed Credits") }),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &e.tgtCompCredEd, "80") }),
								layout.Rigid(layout.Spacer{Height: 10}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Upcoming Semester Credits") }),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &e.tgtNextCredEd, "22") }),
								layout.Rigid(layout.Spacer{Height: 10}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Target CGPA") }),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &e.tgtGoalCgpaEd, "8.5") }),
							)
						})
					}),
				)
			}

			return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
		})
	})
}

// ---------------------------------------------------------------------------
// 3. Open-Access Library & Tech Labs (/library)
// ---------------------------------------------------------------------------

var libraryBookTopics = [7]string{
	"Algorithms",
	"Operating Systems",
	"Database Systems",
	"Computer Networks",
	"Machine Learning",
	"Digital Electronics",
	"Engineering Mathematics",
}

func (e *ExtrasScreen) loadLibraryBooks(q string) {
	q = strings.TrimSpace(q)
	if len(q) < 2 {
		return
	}
	e.bookMu.Lock()
	e.bookLoading = true
	e.bookMu.Unlock()
	go func() {
		res, err := e.app.client.SearchLibrary(q)
		e.bookMu.Lock()
		e.bookLoading = false
		if err == nil && res != nil {
			e.books = res.Books
		}
		e.bookMu.Unlock()
		e.app.Invalidate()
	}()
}

func (e *ExtrasScreen) LayoutLibrary(gtx layout.Context) layout.Dimensions {
	th := e.app.th
	e.bookMu.Lock()
	if !e.booksInit {
		e.booksInit = true
		e.bookMu.Unlock()
		e.loadLibraryBooks("Algorithms")
	} else {
		e.bookMu.Unlock()
	}

	cats := []string{"All", "Books", "Tech Labs"}
	for i := range e.libCatBtns {
		if e.libCatBtns[i].Clicked(gtx) {
			e.libCat = cats[i]
		}
	}
	for i, topic := range libraryBookTopics {
		if e.bookTopicBtns[i].Clicked(gtx) {
			e.bookTopic = topic
			e.libSearch.SetText(topic)
			e.loadLibraryBooks(topic)
		}
	}
	if e.libSearchBtn.Clicked(gtx) {
		sq := strings.TrimSpace(e.libSearch.Text())
		if sq != "" {
			e.loadLibraryBooks(sq)
		}
	}
	for i, it := range data.LibraryItems {
		if e.libBtns[i].Clicked(gtx) {
			openExternal(e.app, it.URL)
		}
	}

	e.bookMu.Lock()
	liveBooks := append([]api.LibraryBook(nil), e.books...)
	bookLoading := e.bookLoading
	e.bookMu.Unlock()

	if len(e.bookBtns) < len(liveBooks) {
		e.bookBtns = make([]widget.Clickable, len(liveBooks))
	}
	for i, bk := range liveBooks {
		if e.bookBtns[i].Clicked(gtx) {
			target := bk.EmbedURL
			if target == "" {
				target = bk.ReadURL
			}
			openExternal(e.app, target)
		}
	}

	if e.contribCatBtns[0].Clicked(gtx) {
		e.contribCat = "all"
	}
	for i, cat := range data.ContributorCategories {
		if e.contribCatBtns[i+1].Clicked(gtx) {
			e.contribCat = cat.ID
		}
	}
	for i, cb := range data.ContributorBooks {
		if e.contribBtns[i].Clicked(gtx) {
			openExternal(e.app, LocalBookViewerURL(cb.FilePath))
		}
	}

	q := strings.ToLower(strings.TrimSpace(e.libSearch.Text()))
	cq := strings.ToLower(strings.TrimSpace(e.contribSearch.Text()))

	var libIdx []int
	for i, item := range data.LibraryItems {
		if e.libCat != "All" && item.Category != e.libCat {
			continue
		}
		if q != "" && !strings.Contains(strings.ToLower(item.Title+" "+item.Provider+" "+item.Summary), q) {
			continue
		}
		libIdx = append(libIdx, i)
	}

	var contribIdx []int
	for i, book := range data.ContributorBooks {
		if e.contribCat != "all" && cq == "" && book.Category != e.contribCat {
			continue
		}
		if cq != "" && !strings.Contains(strings.ToLower(book.Title+" "+book.Filename+" "+book.Category), cq) {
			continue
		}
		contribIdx = append(contribIdx, i)
	}

	totalRows := 1 + len(libIdx) + 1 + len(contribIdx)
	return th.List(gtx, &e.list, totalRows, func(gtx layout.Context, row int) layout.Dimensions {
		if row == 0 {
			return layout.Inset{Top: 14, Bottom: 6, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				kids := []layout.FlexChild{
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return e.layoutHeader(gtx, "Engineering Library", "Open-access textbooks (DOAB & Open Library) & interactive tech labs.")
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 8, 8, len(cats), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &e.libCatBtns[i], cats[i], e.libCat == cats[i])
						})
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return th.InputBox(gtx, &e.libSearch, "Search DOAB / Open Library books or labs...")
							}),
							layout.Rigid(layout.Spacer{Width: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.PrimaryBtn(gtx, &e.libSearchBtn, "Search")
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(libraryBookTopics), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &e.bookTopicBtns[i], libraryBookTopics[i], e.bookTopic == libraryBookTopics[i])
						})
					}),
					layout.Rigid(layout.Spacer{Height: 14}.Layout),
				}

				if e.libCat == "All" || e.libCat == "Books" {
					kids = append(kids,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							lbl := fmt.Sprintf("OPEN-ACCESS TEXTBOOKS (%d)", len(liveBooks))
							if bookLoading {
								lbl = "SEARCHING DOAB & OPEN LIBRARY..."
							}
							return th.Caption(gtx, lbl)
						}),
						layout.Rigid(layout.Spacer{Height: 8}.Layout),
					)
					if bookLoading && len(liveBooks) == 0 {
						kids = append(kids,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.ShimmerCard(gtx) }),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
						)
					}
					for i, bk := range liveBooks {
						idx := i
						book := bk
						meta := book.Authors
						if book.Year != "" {
							meta += " · " + book.Year
						}
						kids = append(kids,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return e.bookBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
										return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return DrawThumb(gtx, th, "", book.CoverURL, 58, 82, 8)
											}),
											layout.Rigid(layout.Spacer{Width: 12}.Layout),
											layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
												return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
													layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														return th.Badge(gtx, book.Source, th.P.SuccessSoft, th.P.Success)
													}),
													layout.Rigid(layout.Spacer{Height: 5}.Layout),
													layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														return th.H2(gtx, book.Title)
													}),
													layout.Rigid(layout.Spacer{Height: 3}.Layout),
													layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														return th.Muted(gtx, meta)
													}),
												)
											}),
										)
									})
								})
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
						)
					}
				}

				if e.libCat == "All" || e.libCat == "Tech Labs" {
					kids = append(kids,
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Caption(gtx, "INTERACTIVE SIMULATORS & CURATED PORTALS")
						}),
						layout.Rigid(layout.Spacer{Height: 8}.Layout),
					)
				}
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
			})
		}

		bottom := unit.Dp(5)
		if row == totalRows-1 {
			bottom = dockClearance
		}

		if row <= len(libIdx) {
			idx := libIdx[row-1]
			item := data.LibraryItems[idx]
			return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return e.libBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return DrawThumb(gtx, th, libraryThumbKey(item.ID), "", 80, 58, 10)
							}),
							layout.Rigid(layout.Spacer{Width: 12}.Layout),
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Badge(gtx, item.Category+" · "+item.Provider, th.P.BrandSoft, th.P.BrandText)
									}),
									layout.Rigid(layout.Spacer{Height: 5}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, item.Title) }),
									layout.Rigid(layout.Spacer{Height: 3}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, item.Summary) }),
								)
							}),
						)
					})
				})
			})
		}

		contribHeaderRow := 1 + len(libIdx)
		if row == contribHeaderRow {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Caption(gtx, "COMMUNITY LIBRARY · GITLAB BOOKS")
					}),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.H2(gtx, "Contributor Resources")
					}),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, "Curated engineering books, cheatsheets, and question banks shared by contributors.")
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.InputBox(gtx, &e.contribSearch, "Search contributor books...")
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(data.ContributorCategories)+1, func(gtx layout.Context, i int) layout.Dimensions {
							if i == 0 {
								return th.Chip(gtx, &e.contribCatBtns[0], fmt.Sprintf("All (%d)", len(data.ContributorBooks)), e.contribCat == "all")
							}
							cat := data.ContributorCategories[i-1]
							return th.Chip(gtx, &e.contribCatBtns[i], cat.Label, e.contribCat == cat.ID)
						})
					}),
				)
			})
		}

		idx := contribIdx[row-contribHeaderRow-1]
		book := data.ContributorBooks[idx]
		return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return e.contribBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return DrawThumb(gtx, th, book.ThumbKey, "", 58, 82, 8)
						}),
						layout.Rigid(layout.Spacer{Width: 12}.Layout),
						layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Badge(gtx, "PDF · "+book.Category, th.P.BrandSoft, th.P.BrandText)
								}),
								layout.Rigid(layout.Spacer{Height: 6}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.H2(gtx, book.Title)
								}),
								layout.Rigid(layout.Spacer{Height: 3}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Muted(gtx, "Contributed by "+book.Contributor+" · GitLab Books")
								}),
							)
						}),
					)
				})
			})
		})
	})
}

// ---------------------------------------------------------------------------
// 4. Cheat Sheets (/cheatsheets)
// ---------------------------------------------------------------------------

func (e *ExtrasScreen) LayoutCheatSheets(gtx layout.Context) layout.Dimensions {
	th := e.app.th
	for i, cs := range data.CheatSheets {
		if e.csTogBtns[i].Clicked(gtx) {
			e.csExpanded[cs.ID] = !e.csExpanded[cs.ID]
		}
		if e.csOpenBtns[i].Clicked(gtx) {
			openExternal(e.app, cs.URL)
		}
	}

	q := strings.ToLower(strings.TrimSpace(e.csSearch.Text()))
	var csIdx []int
	for i, cs := range data.CheatSheets {
		if q != "" && !strings.Contains(strings.ToLower(cs.Title+" "+cs.Category+" "+cs.Summary), q) {
			continue
		}
		csIdx = append(csIdx, i)
	}

	totalRows := 1 + len(csIdx)
	return th.List(gtx, &e.list, totalRows, func(gtx layout.Context, row int) layout.Dimensions {
		if row == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return e.layoutHeader(gtx, "Cheat Sheets", "Open-source quick references with inline snippets.")
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.InputBox(gtx, &e.csSearch, "Search Git, Docker, SQL, Big-O, C++...")
					}),
				)
			})
		}

		idx := csIdx[row-1]
		sheet := data.CheatSheets[idx]
		expanded := e.csExpanded[sheet.ID]
		bottom := unit.Dp(5)
		if row == totalRows-1 {
			bottom = dockClearance
		}
		return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
				cardKids := []layout.FlexChild{
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return DrawThumb(gtx, th, cheatSheetThumbKey(sheet.ID), "", 76, 54, 10)
							}),
							layout.Rigid(layout.Spacer{Width: 12}.Layout),
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Badge(gtx, sheet.Category, th.P.BrandSoft, th.P.BrandText)
									}),
									layout.Rigid(layout.Spacer{Height: 4}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, sheet.Title) }),
									layout.Rigid(layout.Spacer{Height: 3}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, sheet.Summary) }),
								)
							}),
						)
					}),
				}
				if expanded {
					for _, sn := range sheet.Snippets {
						line := sn
						cardKids = append(cardKids,
							layout.Rigid(layout.Spacer{Height: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.CardBg(gtx, 8, th.P.Surface2, th.P.Line, func(gtx layout.Context) layout.Dimensions {
									return th.Caption(gtx, line)
								})
							}),
						)
					}
				}
				togLbl := "Quick View"
				if expanded {
					togLbl = "Hide Snippets"
				}
				cardKids = append(cardKids,
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return th.SecondaryBtn(gtx, &e.csTogBtns[idx], togLbl)
							}),
							layout.Rigid(layout.Spacer{Width: 8}.Layout),
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return th.PrimaryBtn(gtx, &e.csOpenBtns[idx], "Open Full ->")
							}),
						)
					}),
				)
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx, cardKids...)
			})
		})
	})
}

// ---------------------------------------------------------------------------
// 5. Study Timer (Pomodoro)
// ---------------------------------------------------------------------------

func (e *ExtrasScreen) LayoutTimer(gtx layout.Context) layout.Dimensions {
	th := e.app.th

	if e.timerRunning {
		now := gtx.Now
		if !e.timerLastTick.IsZero() {
			dt := now.Sub(e.timerLastTick)
			if dt > 0 {
				e.timerRemaining -= dt
			}
		}
		e.timerLastTick = now
		if e.timerRemaining <= 0 {
			e.timerRunning = false
			e.timerLastTick = time.Time{}
			if !e.timerIsBreak {
				e.timerSessions++
				e.timerIsBreak = true
				e.timerRemaining = time.Duration(e.timerBreakMins) * time.Minute
				e.app.Toast("Focus session complete! Time for a break.")
			} else {
				e.timerIsBreak = false
				e.timerRemaining = time.Duration(e.timerFocusMins) * time.Minute
				e.app.Toast("Break over! Ready for the next focus block.")
			}
		} else {
			gtx.Execute(op.InvalidateCmd{At: now.Add(500 * time.Millisecond)})
		}
	}

	if e.timerStartBtn.Clicked(gtx) {
		e.timerRunning = !e.timerRunning
		if e.timerRunning {
			e.timerLastTick = gtx.Now
		} else {
			e.timerLastTick = time.Time{}
		}
	}
	if e.timerResetBtn.Clicked(gtx) {
		e.timerRunning = false
		e.timerLastTick = time.Time{}
		if e.timerIsBreak {
			e.timerRemaining = time.Duration(e.timerBreakMins) * time.Minute
		} else {
			e.timerRemaining = time.Duration(e.timerFocusMins) * time.Minute
		}
	}
	if e.timerModeBtn.Clicked(gtx) {
		e.timerRunning = false
		e.timerLastTick = time.Time{}
		e.timerIsBreak = !e.timerIsBreak
		if e.timerIsBreak {
			e.timerRemaining = time.Duration(e.timerBreakMins) * time.Minute
		} else {
			e.timerRemaining = time.Duration(e.timerFocusMins) * time.Minute
		}
	}

	presets := [3][2]int{{25, 5}, {50, 10}, {15, 3}}
	presetLabels := [3]string{"25 / 5 min", "50 / 10 min", "15 / 3 min"}
	for i := range e.timerPresetBtn {
		if e.timerPresetBtn[i].Clicked(gtx) {
			e.timerRunning = false
			e.timerLastTick = time.Time{}
			e.timerIsBreak = false
			e.timerFocusMins = presets[i][0]
			e.timerBreakMins = presets[i][1]
			e.timerRemaining = time.Duration(e.timerFocusMins) * time.Minute
		}
	}

	totalDur := time.Duration(e.timerFocusMins) * time.Minute
	if e.timerIsBreak {
		totalDur = time.Duration(e.timerBreakMins) * time.Minute
	}
	frac := float32(1.0)
	if totalDur > 0 {
		frac = float32(e.timerRemaining) / float32(totalDur)
	}
	secs := int(e.timerRemaining.Seconds())
	if secs < 0 {
		secs = 0
	}
	clockStr := fmt.Sprintf("%02d:%02d", secs/60, secs%60)

	return th.List(gtx, &e.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 14, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			modeLbl := "Focus Session"
			gaugeCol := th.P.Brand
			if e.timerIsBreak {
				modeLbl = "Break Time"
				gaugeCol = th.P.Success
			}
			startLbl := "Start"
			if e.timerRunning {
				startLbl = "Pause"
			}

			return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return e.layoutHeader(gtx, "Study Timer", "Customizable Pomodoro timer to stay locked in during study sprints.")
				}),
				layout.Rigid(layout.Spacer{Height: 14}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 20, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Badge(gtx, fmt.Sprintf("%s · %d sessions done", modeLbl, e.timerSessions), th.P.BrandSoft, th.P.BrandText)
							}),
							layout.Rigid(layout.Spacer{Height: 18}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.CircularGauge(gtx, frac, 148, gaugeCol, clockStr)
							}),
							layout.Rigid(layout.Spacer{Height: 18}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return th.PrimaryBtn(gtx, &e.timerStartBtn, startLbl)
									}),
									layout.Rigid(layout.Spacer{Width: 8}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.SecondaryBtn(gtx, &e.timerResetBtn, "Reset")
									}),
									layout.Rigid(layout.Spacer{Width: 8}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.SecondaryBtn(gtx, &e.timerModeBtn, "Switch")
									}),
								)
							}),
						)
					})
				}),
				layout.Rigid(layout.Spacer{Height: 14}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "Presets (Focus / Break)") }),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.FlowWrap(gtx, 8, 8, 3, func(gtx layout.Context, i int) layout.Dimensions {
									active := e.timerFocusMins == presets[i][0]
									return th.Chip(gtx, &e.timerPresetBtn[i], presetLabels[i], active)
								})
							}),
						)
					})
				}),
			)
		})
	})
}

// ---------------------------------------------------------------------------
// 6. Break Zone (/fun)
// ---------------------------------------------------------------------------

func (e *ExtrasScreen) LayoutFun(gtx layout.Context) layout.Dimensions {
	th := e.app.th
	for i, it := range data.FunItems {
		if e.funBtns[i].Clicked(gtx) {
			openExternal(e.app, it.URL)
		}
	}

	return th.List(gtx, &e.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 14, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			kids := []layout.FlexChild{
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return e.layoutHeader(gtx, "Break Zone", "Recharge between study sessions with a built-in mini-game & open-source picks.")
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return e.app.miniGame.Layout(gtx, th)
				}),
				layout.Rigid(layout.Spacer{Height: 14}.Layout),
			}

			for i, it := range data.FunItems {
				idx := i
				item := it
				kids = append(kids,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return e.funBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return DrawThumb(gtx, th, funThumbKey(item.ID), "", 84, 62, 10)
									}),
									layout.Rigid(layout.Spacer{Width: 12}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return th.Badge(gtx, item.Tag, th.P.BrandSoft, th.P.BrandText)
											}),
											layout.Rigid(layout.Spacer{Height: 5}.Layout),
											layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, item.Title) }),
											layout.Rigid(layout.Spacer{Height: 3}.Layout),
											layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, item.Summary) }),
										)
									}),
								)
							})
						})
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
				)
			}

			return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
		})
	})
}
