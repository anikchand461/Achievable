package ui

import (
	"fmt"
	"math"
	"strconv"
	"strings"
	"time"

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
	libCat     string // "All", "Books", "Tech Labs"
	libCatBtns [3]widget.Clickable
	libSearch  widget.Editor
	libBtns    []widget.Clickable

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
									return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.H2(gtx, fac.Institute)
										}),
										layout.Rigid(layout.Spacer{Height: 4}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Body(gtx, fac.Department)
										}),
										layout.Rigid(layout.Spacer{Height: 4}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Caption(gtx, fac.Focus)
										}),
										layout.Rigid(layout.Spacer{Height: 8}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Badge(gtx, "Open Official Faculty Directory ->", th.P.BrandSoft, th.P.BrandText)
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
									return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Badge(gtx, lab.Code+" · "+lab.City, th.P.BrandSoft, th.P.Success)
										}),
										layout.Rigid(layout.Spacer{Height: 6}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.H2(gtx, lab.Name)
										}),
										layout.Rigid(layout.Spacer{Height: 4}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Caption(gtx, lab.Domain)
										}),
										layout.Rigid(layout.Spacer{Height: 8}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Caption(gtx, "Tap to view official DRDO lab page ->")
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

func (e *ExtrasScreen) LayoutLibrary(gtx layout.Context) layout.Dimensions {
	th := e.app.th
	cats := []string{"All", "Books", "Tech Labs"}
	for i := range e.libCatBtns {
		if e.libCatBtns[i].Clicked(gtx) {
			e.libCat = cats[i]
		}
	}
	for i, it := range data.LibraryItems {
		if e.libBtns[i].Clicked(gtx) {
			openExternal(e.app, it.URL)
		}
	}

	q := strings.ToLower(strings.TrimSpace(e.libSearch.Text()))

	return th.List(gtx, &e.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 14, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			kids := []layout.FlexChild{
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return e.layoutHeader(gtx, "Engineering Library", "Open-access textbooks (AICTE e-Kumbh, OpenStax) & interactive tech labs.")
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.FlowWrap(gtx, 8, 8, len(cats), func(gtx layout.Context, i int) layout.Dimensions {
						return th.Chip(gtx, &e.libCatBtns[i], cats[i], e.libCat == cats[i])
					})
				}),
				layout.Rigid(layout.Spacer{Height: 10}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.InputBox(gtx, &e.libSearch, "Search books, labs, SQL, Git, Linux...")
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
			}

			for i, it := range data.LibraryItems {
				idx := i
				item := it
				if e.libCat != "All" && item.Category != e.libCat {
					continue
				}
				if q != "" && !strings.Contains(strings.ToLower(item.Title+" "+item.Provider+" "+item.Summary), q) {
					continue
				}
				kids = append(kids,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return e.libBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Badge(gtx, item.Category+" · "+item.Provider, th.P.BrandSoft, th.P.BrandText)
									}),
									layout.Rigid(layout.Spacer{Height: 6}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, item.Title) }),
									layout.Rigid(layout.Spacer{Height: 4}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, item.Summary) }),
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

	return th.List(gtx, &e.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 14, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			kids := []layout.FlexChild{
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return e.layoutHeader(gtx, "Cheat Sheets", "Open-source quick references with inline snippets.")
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.InputBox(gtx, &e.csSearch, "Search Git, Docker, SQL, Big-O, C++...")
				}),
				layout.Rigid(layout.Spacer{Height: 12}.Layout),
			}

			for i, cs := range data.CheatSheets {
				idx := i
				sheet := cs
				if q != "" && !strings.Contains(strings.ToLower(sheet.Title+" "+sheet.Category+" "+sheet.Summary), q) {
					continue
				}
				expanded := e.csExpanded[sheet.ID]
				kids = append(kids,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
							cardKids := []layout.FlexChild{
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Badge(gtx, sheet.Category, th.P.BrandSoft, th.P.BrandText)
								}),
								layout.Rigid(layout.Spacer{Height: 6}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, sheet.Title) }),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, sheet.Summary) }),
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
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
				)
			}

			return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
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
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Badge(gtx, item.Tag, th.P.BrandSoft, th.P.BrandText)
									}),
									layout.Rigid(layout.Spacer{Height: 6}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, item.Title) }),
									layout.Rigid(layout.Spacer{Height: 4}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, item.Summary) }),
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
