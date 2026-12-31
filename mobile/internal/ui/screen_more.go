package ui

import (
	"fmt"
	"image"
	"image/color"
	"math"
	"strings"
	"sync"
	"time"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/data"
	"campushive/mobile/internal/updater"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/op/clip"
	"gioui.org/op/paint"
	"gioui.org/unit"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type MoreScreen struct {
	app  *App
	list widget.List

	hubBtns    [17]widget.Clickable
	updChkBtn  widget.Clickable
	updInstBtn widget.Clickable
	themeRow   widget.Clickable
	themeSheet bool
	themeClose widget.Clickable
	themeOpts  []widget.Clickable
	rollRow         widget.Clickable
	rollSheet       bool
	rollClose       widget.Clickable
	selectedCollege string
	collegePickBtn  widget.Clickable
	collegePicker   bool
	collegeClose    widget.Clickable
	collegeSearchEd widget.Editor
	collegeList     widget.List
	collegeOpts     []widget.Clickable
	collegeEd       widget.Editor
	rollEd          widget.Editor
	rollSave        widget.Clickable
	rollSaving      bool
	rollErr         string
	logoutRow       widget.Clickable

	// News
	mu           sync.Mutex
	articles     []api.NewsArticle
	newsVer      int
	newsLoading  bool
	newsLive     bool
	newsSyncedAt time.Time
	newsSrc      string
	newsSearch   widget.Editor
	newsSrcBtn   [4]widget.Clickable
	newsRefBtn   widget.Clickable
	newsBtns     []widget.Clickable
	newsCacheKey string
	newsCached   []api.NewsArticle

	thisWeekItems []data.Resource

	// Issues (Programs)
	programs     []api.Program
	programsLive bool
	issues       []api.GitHubIssue
	issuesLive   bool
	progBtns     []widget.Clickable
	issueBtns    []widget.Clickable

	// Deals
	dealCat      string
	dealFreeOnly bool
	dealCatBtns  []widget.Clickable
	dealFreeBtn  widget.Clickable
	dealBtns     []widget.Clickable

	// Saved & This Week
	savedClearBtn widget.Clickable
	resItemBtns   []widget.Clickable
	bmOpenBtns    []widget.Clickable
	bmDelBtns     []widget.Clickable

	// Submit & Feedback
	subTitleEd  widget.Editor
	subURLEd    widget.Editor
	subNoteEd   widget.Editor
	subShelfIdx int
	subTypeIdx  int
	subPriceIdx int
	subShelfBtn widget.Clickable
	subTypeBtn  widget.Clickable
	subPriceBtn widget.Clickable
	subSendBtn  widget.Clickable

	fbCatIdx      int
	fbCatBtn      widget.Clickable
	fbPlatformIdx int
	fbPlatformBtn widget.Clickable
	fbMsgEd       widget.Editor
	fbSendBtn     widget.Clickable

	pickerKind  string // "", "shelf", "type", "price", "fbcat", "fbplatform"
	pickerClose widget.Clickable
	pickerList  widget.List
	pickerBtns  []widget.Clickable
}

var (
	newsSources  = []string{"All", "Hacker News", "Dev.to", "Lobste.rs"}
	fbCategories = []string{"Feature request", "Bug report", "Resource suggestion", "Campus Hub"}
	fbPlatforms  = []string{"Mobile", "Web"}
)

func NewMoreScreen(a *App) *MoreScreen {
	return &MoreScreen{
		app:         a,
		list:        widget.List{List: layout.List{Axis: layout.Vertical}},
		articles:    a.store.Get().CachedNews,
		newsSrc:     "All",
		newsSearch:  widget.Editor{SingleLine: true},
		dealCat:     "All",
		dealCatBtns: make([]widget.Clickable, len(data.DealCategories)),
		progBtns:    make([]widget.Clickable, len(data.Programs)),
		themeOpts:       make([]widget.Clickable, len(ThemeModes)),
		collegeSearchEd: widget.Editor{SingleLine: true},
		collegeList:     widget.List{List: layout.List{Axis: layout.Vertical}},
		collegeEd:       widget.Editor{SingleLine: true},
		rollEd:          widget.Editor{SingleLine: true},
		subTitleEd:  widget.Editor{SingleLine: true},
		subURLEd:    widget.Editor{SingleLine: true},
		subNoteEd:   widget.Editor{SingleLine: false},
		fbMsgEd:     widget.Editor{SingleLine: false},
		pickerList:  widget.List{List: layout.List{Axis: layout.Vertical}},
	}
}

func (m *MoreScreen) LoadNews() {
	m.mu.Lock()
	m.newsLoading = true
	m.mu.Unlock()
	go func() {
		res, err := m.app.client.ListNews()
		m.mu.Lock()
		m.newsLoading = false
		if err != nil {
			m.mu.Unlock()
			m.app.Toast("News load failed: " + err.Error())
			m.app.Invalidate()
			return
		}
		m.articles = res.Articles
		m.newsVer++
		m.newsLive = res.Live
		m.newsSyncedAt = time.Now()
		m.mu.Unlock()
		m.app.store.SetCachedNews(res.Articles)
		m.app.Invalidate()
	}()
}

func (m *MoreScreen) LoadIssues() {
	go func() {
		res, err := m.app.client.ListIssues()
		if err != nil {
			return
		}
		m.mu.Lock()
		m.issues = res.Issues
		m.issuesLive = res.Live
		m.mu.Unlock()
		m.app.Invalidate()
	}()
}

func (m *MoreScreen) LoadPrograms() {
	go func() {
		res, err := m.app.client.ListPrograms()
		if err != nil || len(res.Programs) == 0 {
			return
		}
		m.mu.Lock()
		m.programs = res.Programs
		m.programsLive = res.Live
		m.mu.Unlock()
		m.app.Invalidate()
	}()
}

func (m *MoreScreen) layoutRollSheet(gtx layout.Context, th *Theme) layout.Dimensions {
	if m.collegePicker {
		return th.BottomSheet(gtx, "Select College", &m.collegeClose, func(gtx layout.Context) layout.Dimensions {
			q := strings.ToLower(strings.TrimSpace(m.collegeSearchEd.Text()))
			all := data.AllCollegeOptions()
			filtered := make([]string, 0, len(all))
			for _, name := range all {
				if name == data.OtherCollegeOption {
					continue
				}
				if q == "" || strings.Contains(strings.ToLower(name), q) {
					filtered = append(filtered, name)
				}
			}
			// Always keep "Other" at the bottom so users can enter any college not listed.
			filtered = append(filtered, data.OtherCollegeOption)

			if len(m.collegeOpts) < len(filtered) {
				m.collegeOpts = make([]widget.Clickable, len(filtered))
			}
			for i, name := range filtered {
				if m.collegeOpts[i].Clicked(gtx) {
					m.selectedCollege = name
					if name != data.OtherCollegeOption {
						m.collegeEd.SetText("")
					}
					m.collegePicker = false
					m.collegeSearchEd.SetText("")
				}
			}

			return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.InputBox(gtx, &m.collegeSearchEd, "Search West Bengal & Indian colleges...")
				}),
				layout.Rigid(layout.Spacer{Height: 6}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.Caption(gtx, "Not in list? Select Other at the bottom.")
				}),
				layout.Rigid(layout.Spacer{Height: 8}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					maxH := gtx.Dp(260)
					cgtx := gtx
					cgtx.Constraints.Max.Y = maxH
					return th.List(cgtx, &m.collegeList, len(filtered), func(gtx layout.Context, i int) layout.Dimensions {
						name := filtered[i]
						label := name
						if name == data.OtherCollegeOption {
							label = "Other (enter manually)"
						}
						active := m.selectedCollege == name
						return layout.Inset{Bottom: 4}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return m.collegeOpts[i].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								bg := th.P.Surface2
								fg := th.P.Text
								if active {
									bg = th.P.BrandSoft
									fg = th.P.BrandText
								}
								return layout.Background{}.Layout(gtx,
									func(gtx layout.Context) layout.Dimensions {
										fillBox(gtx, gtx.Constraints.Min, 10, bg)
										return layout.Dimensions{Size: gtx.Constraints.Min}
									},
									func(gtx layout.Context) layout.Dimensions {
										return layout.Inset{Top: 10, Bottom: 10, Left: 12, Right: 12}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(13.5), label)
											l.Color = fg
											if active || name == data.OtherCollegeOption {
												l.Font.Weight = font.SemiBold
											}
											return l.Layout(gtx)
										})
									},
								)
							})
						})
					})
				}),
			)
		})
	}

	return th.BottomSheet(gtx, "Student Verification", &m.rollClose, func(gtx layout.Context) layout.Dimensions {
		m.mu.Lock()
		saving := m.rollSaving
		errText := m.rollErr
		m.mu.Unlock()
		btnLabel := "Save & Get Verified Tick"
		if saving {
			btnLabel = "Saving..."
		}
		pickerText := "Select your college..."
		pickerCol := th.P.Faint
		if m.selectedCollege == data.OtherCollegeOption {
			pickerText = "Other (enter manually)"
			pickerCol = th.P.Text
		} else if m.selectedCollege != "" {
			pickerText = m.selectedCollege
			pickerCol = th.P.Text
		}
		return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.Muted(gtx, "Select your college and enter your university roll number to display a verified tick matching your theme.")
			}),
			layout.Rigid(layout.Spacer{Height: 12}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return m.collegePickBtn.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return layout.Background{}.Layout(gtx,
						func(gtx layout.Context) layout.Dimensions {
							fillBox(gtx, gtx.Constraints.Min, 12, th.P.Surface2)
							strokeBox(gtx, gtx.Constraints.Min, 12, hairlineBorder(th.P.Line), 1)
							return layout.Dimensions{Size: gtx.Constraints.Min}
						},
						func(gtx layout.Context) layout.Dimensions {
							return layout.Inset{Top: 12, Bottom: 12, Left: 12, Right: 10}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										l := material.Label(th.Mat, unit.Sp(13.5), pickerText)
										l.Color = pickerCol
										l.MaxLines = 1
										return l.Layout(gtx)
									}),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.ChevronRight(gtx, th.P.Faint, 16)
									}),
								)
							})
						},
					)
				})
			}),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Top: 4}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.Caption(gtx, "Not in list? Select Other.")
				})
			}),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				if m.selectedCollege != data.OtherCollegeOption {
					return layout.Dimensions{}
				}
				return layout.Inset{Top: 10}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.InputBox(gtx, &m.collegeEd, "Enter your college name (required)")
				})
			}),
			layout.Rigid(layout.Spacer{Height: 10}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.InputBox(gtx, &m.rollEd, "University roll number (required)")
			}),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				if errText == "" {
					return layout.Dimensions{}
				}
				return layout.Inset{Top: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					l := material.Caption(th.Mat, errText)
					l.Color = th.P.Danger
					return l.Layout(gtx)
				})
			}),
			layout.Rigid(layout.Spacer{Height: 14}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.PrimaryBtn(gtx, &m.rollSave, btnLabel)
			}),
		)
	})
}

func (m *MoreScreen) handleRollEvents(gtx layout.Context, u *api.AuthUser) {
	if m.rollRow.Clicked(gtx) {
		existingCollege := ""
		if u != nil && u.College != nil {
			existingCollege = strings.TrimSpace(*u.College)
		}
		if existingCollege == "" {
			m.selectedCollege = ""
			m.collegeEd.SetText("")
		} else if data.IsKnownCollege(existingCollege) {
			m.selectedCollege = existingCollege
			m.collegeEd.SetText("")
		} else {
			m.selectedCollege = data.OtherCollegeOption
			m.collegeEd.SetText(existingCollege)
		}
		if u != nil && u.RollNumber != nil {
			m.rollEd.SetText(strings.TrimSpace(*u.RollNumber))
		} else {
			m.rollEd.SetText("")
		}
		m.collegePicker = false
		m.collegeSearchEd.SetText("")
		m.rollErr = ""
		m.rollSheet = true
	}
	if m.collegePickBtn.Clicked(gtx) {
		m.collegePicker = true
	}
	if m.collegeClose.Clicked(gtx) {
		m.collegePicker = false
	}
	if m.rollClose.Clicked(gtx) {
		m.collegePicker = false
		m.rollSheet = false
	}
	if m.rollSave.Clicked(gtx) && !m.rollSaving {
		collegeVal := strings.TrimSpace(m.selectedCollege)
		if m.selectedCollege == data.OtherCollegeOption {
			collegeVal = strings.TrimSpace(m.collegeEd.Text())
		}
		rollVal := strings.TrimSpace(m.rollEd.Text())
		if collegeVal == "" {
			if m.selectedCollege == data.OtherCollegeOption {
				m.rollErr = "Please enter your college name."
			} else {
				m.rollErr = "Please select your college (choose Other if not listed)."
			}
		} else if rollVal == "" {
			m.rollErr = "Please enter your university roll number."
		} else {
			m.rollErr = ""
			m.rollSaving = true
			go func(college, roll string) {
				updated, err := m.app.client.UpdateRollNumber(college, roll)
				m.mu.Lock()
				m.rollSaving = false
				if err != nil {
					m.rollErr = err.Error()
					m.mu.Unlock()
					m.app.Invalidate()
					return
				}
				m.rollSheet = false
				m.mu.Unlock()
				if cur := m.app.User(); cur != nil {
					next := *cur
					if updated != nil {
						if updated.College != nil {
							c := *updated.College
							next.College = &c
						} else {
							c := college
							next.College = &c
						}
						if updated.RollNumber != nil {
							r := *updated.RollNumber
							next.RollNumber = &r
						} else {
							r := strings.ToUpper(roll)
							next.RollNumber = &r
						}
						next.VerificationStatus = updated.VerificationStatus
					} else {
						c := college
						r := strings.ToUpper(roll)
						next.College = &c
						next.RollNumber = &r
						next.VerificationStatus = "verified"
					}
					m.app.SetUser(&next)
				}
				m.app.Toast("Verified tick added!")
			}(collegeVal, rollVal)
		}
	}
}

// LayoutAccount renders the dedicated Account screen opened when tapping the top-bar profile picture.
func (m *MoreScreen) LayoutAccount(gtx layout.Context) layout.Dimensions {
	u := m.app.User()
	th := m.app.th

	m.handleRollEvents(gtx, u)
	if m.logoutRow.Clicked(gtx) {
		m.app.Confirm("Sign out?", "You will need to sign in with Google again.", "Sign out", func() {
			m.app.SignOut()
		})
	}

	name := "Student"
	email := ""
	collegeText := ""
	rollText := ""
	isOwner := false
	if u != nil {
		if strings.TrimSpace(u.Name) != "" {
			name = strings.TrimSpace(u.Name)
		}
		email = u.Email
		isOwner = u.IsOwner
		if u.College != nil {
			collegeText = strings.TrimSpace(*u.College)
		}
		if u.RollNumber != nil {
			rollText = strings.TrimSpace(*u.RollNumber)
		}
	}
	isVerified := collegeText != "" && rollText != ""
	initials := userInitials(name, email)

	base := th.List(gtx, &m.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 14, Bottom: 96, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								circ := gtx.Dp(52)
								return layout.Inset{Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									return layout.Stack{Alignment: layout.Center}.Layout(gtx,
										layout.Expanded(func(gtx layout.Context) layout.Dimensions {
											paint.FillShape(gtx.Ops, th.P.BrandSoft, clip.Ellipse{Max: image.Pt(circ, circ)}.Op(gtx.Ops))
											return layout.Dimensions{Size: image.Pt(circ, circ)}
										}),
										layout.Stacked(func(gtx layout.Context) layout.Dimensions {
											l := material.H6(th.Mat, initials)
											l.Color = th.P.BrandText
											l.Font.Weight = font.Bold
											return l.Layout(gtx)
										}),
									)
								})
							}),
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return th.H2(gtx, name)
											}),
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												if !isVerified {
													return layout.Dimensions{}
												}
												return layout.Inset{Left: 6}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
													return th.VerifiedBadge(gtx, 18)
												})
											}),
										)
									}),
									layout.Rigid(layout.Spacer{Height: 2}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Caption(gtx, email)
									}),
									layout.Rigid(layout.Spacer{Height: 6}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										label := "MEMBER"
										bg := th.P.Surface2
										fg := th.P.Muted
										if isOwner {
											label = "OWNER"
											bg = th.P.BrandSoft
											fg = th.P.BrandText
										} else if isVerified {
											label = "VERIFIED STUDENT"
											bg = th.P.BrandSoft
											fg = th.P.BrandText
										}
										return th.Badge(gtx, label, bg, fg)
									}),
								)
							}),
						)
					})
				}),
				layout.Rigid(layout.Spacer{Height: 18}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					verifyBtn := func(gtx layout.Context) layout.Dimensions {
						return m.rollRow.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							bg := color.NRGBA{}
							if m.rollRow.Pressed() {
								bg = th.P.Surface2
							}
							return layout.Background{}.Layout(gtx,
								func(gtx layout.Context) layout.Dimensions {
									if bg.A > 0 {
										fillBox(gtx, gtx.Constraints.Min, 0, bg)
									}
									return layout.Dimensions{Size: gtx.Constraints.Min}
								},
								func(gtx layout.Context) layout.Dimensions {
									return layout.Inset{Top: 12, Bottom: 12, Left: 14, Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
										title := "Verify student profile"
										sub := "Add college name & roll number for a verified tick"
										if isVerified {
											title = "Edit verification details"
											sub = fmt.Sprintf("%s · %s", collegeText, rollText)
										}
										return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return layout.Inset{Right: 12}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
													if isVerified {
														return th.VerifiedBadge(gtx, 20)
													}
													return th.RowIcon(gtx, "about", th.P.BrandText, 20)
												})
											}),
											layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
												return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
													layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														l := material.Label(th.Mat, unit.Sp(14.5), title)
														l.Color = th.P.Text
														l.Font.Weight = font.Medium
														return l.Layout(gtx)
													}),
													layout.Rigid(layout.Spacer{Height: 1}.Layout),
													layout.Rigid(func(gtx layout.Context) layout.Dimensions {
														return th.Caption(gtx, sub)
													}),
												)
											}),
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return th.ChevronRight(gtx, th.P.Faint, 17)
											}),
										)
									})
								},
							)
						})
					}
					return th.GroupedSection(gtx, "VERIFICATION", []layout.Widget{verifyBtn})
				}),
				layout.Rigid(layout.Spacer{Height: 18}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					signOutBtn := func(gtx layout.Context) layout.Dimensions {
						return m.logoutRow.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							bg := color.NRGBA{}
							if m.logoutRow.Pressed() {
								bg = th.P.Surface2
							}
							return layout.Background{}.Layout(gtx,
								func(gtx layout.Context) layout.Dimensions {
									if bg.A > 0 {
										fillBox(gtx, gtx.Constraints.Min, 0, bg)
									}
									return layout.Dimensions{Size: gtx.Constraints.Min}
								},
								func(gtx layout.Context) layout.Dimensions {
									return layout.Inset{Top: 12, Bottom: 12, Left: 14, Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
										return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return layout.Inset{Right: 12}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
													return th.RowIcon(gtx, "logout", th.P.Danger, 20)
												})
											}),
											layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
												l := material.Label(th.Mat, unit.Sp(14.5), "Sign out")
												l.Color = th.P.Danger
												l.Font.Weight = font.Medium
												return l.Layout(gtx)
											}),
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return th.ChevronRight(gtx, th.P.Faint, 17)
											}),
										)
									})
								},
							)
						})
					}
					return th.GroupedSection(gtx, "SESSION", []layout.Widget{signOutBtn})
				}),
			)
		})
	})

	if !m.rollSheet {
		return base
	}
	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions { return base }),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return m.layoutRollSheet(gtx, th)
		}),
	)
}

func (m *MoreScreen) LayoutHub(gtx layout.Context) layout.Dimensions {
	u := m.app.User()
	isOwner := u != nil && u.IsOwner

	type hubItem struct {
		icon  string
		title string
		sub   string
		dest  SubScreen
		col   color.NRGBA
	}
	th := m.app.th
	community := []hubItem{
		{"hacks", "Hackathons", "Live Devfolio, Unstop & Devpost events", SubHackathons, th.P.Warn},
		{"news", "Tech Feed", "Live Hacker News, Dev.to & Lobste.rs", SubNews, th.P.Cyan},
		{"week", "This Week", "Recently added curated picks", SubThisWeek, th.P.Success},
		{"saved", "Saved Bookmarks", fmt.Sprintf("%d saved items", m.app.store.TotalSavedCount()), SubSaved, th.P.BrandText},
		{"submit", "Submit Resource", "Propose a new learning resource", SubSubmit, th.P.Cyan},
		{"feedback", "Send Feedback", "Report a bug or suggest a feature", SubFeedback, th.P.Success},
	}
	tools := []hubItem{
		{"semester", "Semester Materials", "NPTEL MOOCs, semester notes & community picks", SubSemesterMaterials, th.P.BrandText},
		{"research", "Research Desk", "IIT/IISc/NIT faculty, DRDO labs & roadmap", SubResearch, th.P.BrandText},
		{"sgpa", "SGPA & Attendance", "Universal SGPA, 75% tracker & target CGPA", SubSGPA, th.P.Success},
		{"library", "Engineering Library", "Open-access books & interactive tech labs", SubLibrary, th.P.Warn},
		{"cheatsheets", "Cheat Sheets", "Quick references with inline snippets", SubCheatSheets, th.P.Cyan},
		{"timer", "Study Timer", "Customizable Pomodoro focus sprints", SubTimer, th.P.Danger},
		{"fun", "Break Zone", "Mini-game, typing, chess & sketchpad", SubFun, th.P.Success},
	}
	perks := []hubItem{
		{"oss", "Open Source & Issues", "GSoC, LFX, Outreachy + Good First Issues", SubPrograms, th.P.Success},
		{"deals", "Student Deals", "Free & discounted tools for students", SubDeals, th.P.Warn},
		{"about", "About CampusHive", "Curation standards & 9-point rubric", SubAbout, th.P.Muted},
	}
	if isOwner {
		perks = append(perks, hubItem{"admin", "Admin Console", "Moderate submissions & manage users", SubAdmin, th.P.Danger})
	}

	allItems := make([]hubItem, 0, len(community)+len(tools)+len(perks))
	allItems = append(allItems, community...)
	allItems = append(allItems, tools...)
	allItems = append(allItems, perks...)
	for i, it := range allItems {
		if m.hubBtns[i].Clicked(gtx) {
			m.app.OpenSub(it.dest)
		}
	}

	if m.updChkBtn.Clicked(gtx) {
		m.app.updater.Check(true)
	}
	if m.updInstBtn.Clicked(gtx) {
		if err := m.app.updater.Install(); err != nil {
			m.app.Toast("Install error: " + err.Error())
		}
	}
	if m.themeRow.Clicked(gtx) {
		m.themeSheet = true
	}
	if m.themeClose.Clicked(gtx) {
		m.themeSheet = false
	}
	m.handleRollEvents(gtx, u)
	if m.logoutRow.Clicked(gtx) {
		m.app.Confirm("Sign out?", "You will need to sign in with Google again.", "Sign out", func() {
			m.app.SignOut()
		})
	}

	renderGroupedRow := func(clk *widget.Clickable, icon, title, sub string, iconCol, textCol color.NRGBA) layout.Widget {
		return func(gtx layout.Context) layout.Dimensions {
			return clk.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				bg := color.NRGBA{}
				if clk.Pressed() {
					bg = th.P.Surface2
				}
				return layout.Background{}.Layout(gtx,
					func(gtx layout.Context) layout.Dimensions {
						if bg.A > 0 {
							fillBox(gtx, gtx.Constraints.Min, 0, bg)
						}
						return layout.Dimensions{Size: gtx.Constraints.Min}
					},
					func(gtx layout.Context) layout.Dimensions {
						return layout.Inset{Top: 12, Bottom: 12, Left: 14, Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return layout.Inset{Right: 12}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
										return th.RowIcon(gtx, icon, iconCol, 20)
									})
								}),
								layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(14.5), title)
											l.Color = textCol
											l.Font.Weight = font.Medium
											return l.Layout(gtx)
										}),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											if sub == "" {
												return layout.Dimensions{}
											}
											return layout.Inset{Top: 1}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
												return th.Caption(gtx, sub)
											})
										}),
									)
								}),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.ChevronRight(gtx, th.P.Faint, 17)
								}),
							)
						})
					},
				)
			})
		}
	}

	base := th.List(gtx, &m.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		themeRowWidget := func(gtx layout.Context) layout.Dimensions {
			return m.themeRow.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				bg := color.NRGBA{}
				if m.themeRow.Pressed() {
					bg = th.P.Surface2
				}
				return layout.Background{}.Layout(gtx,
					func(gtx layout.Context) layout.Dimensions {
						if bg.A > 0 {
							fillBox(gtx, gtx.Constraints.Min, 0, bg)
						}
						return layout.Dimensions{Size: gtx.Constraints.Min}
					},
					func(gtx layout.Context) layout.Dimensions {
						return layout.Inset{Top: 12, Bottom: 12, Left: 14, Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									sz := gtx.Dp(20)
									return layout.Inset{Right: 12}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
										paint.FillShape(gtx.Ops, th.P.Brand, clip.Ellipse{Max: image.Pt(sz, sz)}.Op(gtx.Ops))
										return layout.Dimensions{Size: image.Pt(sz, sz)}
									})
								}),
								layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											l := material.Label(th.Mat, unit.Sp(14.5), "Appearance")
											l.Color = th.P.Text
											l.Font.Weight = font.Medium
											return l.Layout(gtx)
										}),
										layout.Rigid(layout.Spacer{Height: 1}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, th.Label()) }),
									)
								}),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.ChevronRight(gtx, th.P.Faint, 17)
								}),
							)
						})
					},
				)
			})
		}

		commRows := make([]layout.Widget, 0, len(community))
		for i, it := range community {
			commRows = append(commRows, renderGroupedRow(&m.hubBtns[i], it.icon, it.title, it.sub, it.col, th.P.Text))
		}

		toolRows := make([]layout.Widget, 0, len(tools))
		for i, it := range tools {
			toolRows = append(toolRows, renderGroupedRow(&m.hubBtns[len(community)+i], it.icon, it.title, it.sub, it.col, th.P.Text))
		}

		perkRows := make([]layout.Widget, 0, len(perks))
		offset := len(community) + len(tools)
		for i, it := range perks {
			perkRows = append(perkRows, renderGroupedRow(&m.hubBtns[offset+i], it.icon, it.title, it.sub, it.col, th.P.Text))
		}

		email := ""
		hasRoll := false
		hasCollege := false
		rollText := ""
		collegeText := ""
		if u != nil {
			email = u.Email
			if u.College != nil && strings.TrimSpace(*u.College) != "" {
				hasCollege = true
				collegeText = strings.TrimSpace(*u.College)
			}
			if u.RollNumber != nil && strings.TrimSpace(*u.RollNumber) != "" {
				hasRoll = true
				rollText = strings.TrimSpace(*u.RollNumber)
			}
		}
		isVerified := hasCollege && hasRoll

		rollRowWidget := func(gtx layout.Context) layout.Dimensions {
			return m.rollRow.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				bg := color.NRGBA{}
				if m.rollRow.Pressed() {
					bg = th.P.Surface2
				}
				return layout.Background{}.Layout(gtx,
					func(gtx layout.Context) layout.Dimensions {
						if bg.A > 0 {
							fillBox(gtx, gtx.Constraints.Min, 0, bg)
						}
						return layout.Dimensions{Size: gtx.Constraints.Min}
					},
					func(gtx layout.Context) layout.Dimensions {
						return layout.Inset{Top: 12, Bottom: 12, Left: 14, Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							title := "Verify student profile"
							sub := "Add college name & roll number for a verified tick"
							if isVerified {
								if u != nil && strings.TrimSpace(u.Name) != "" {
									title = u.Name
								} else {
									title = "Verified student"
								}
								sub = fmt.Sprintf("%s · %s · Tap to edit", collegeText, rollText)
							}
							return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return layout.Inset{Right: 12}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
										if isVerified {
											return th.VerifiedBadge(gtx, 20)
										}
										return th.RowIcon(gtx, "about", th.P.BrandText, 20)
									})
								}),
								layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													l := material.Label(th.Mat, unit.Sp(14.5), title)
													l.Color = th.P.Text
													l.Font.Weight = font.Medium
													return l.Layout(gtx)
												}),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													if !isVerified {
														return layout.Dimensions{}
													}
													return layout.Inset{Left: 6}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
														return th.VerifiedBadge(gtx, 15)
													})
												}),
											)
										}),
										layout.Rigid(layout.Spacer{Height: 1}.Layout),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return th.Caption(gtx, sub)
										}),
									)
								}),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.ChevronRight(gtx, th.P.Faint, 17)
								}),
							)
						})
					},
				)
			})
		}

		return layout.Inset{Top: 14, Bottom: 96, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.GroupedSection(gtx, "APP", []layout.Widget{
						themeRowWidget,
						func(gtx layout.Context) layout.Dimensions {
							return m.layoutUpdateCard(gtx, th)
						},
					})
				}),
				layout.Rigid(layout.Spacer{Height: 18}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.GroupedSection(gtx, "COMMUNITY", commRows)
				}),
				layout.Rigid(layout.Spacer{Height: 18}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.GroupedSection(gtx, "TOOLS & LEARNING", toolRows)
				}),
				layout.Rigid(layout.Spacer{Height: 18}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.GroupedSection(gtx, "PERKS", perkRows)
				}),
				layout.Rigid(layout.Spacer{Height: 18}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.GroupedSection(gtx, "ACCOUNT", []layout.Widget{
						rollRowWidget,
						renderGroupedRow(&m.logoutRow, "logout", "Sign out", email, th.P.Danger, th.P.Danger),
					})
				}),
			)
		})
	})

	if m.rollSheet {
		return layout.Stack{}.Layout(gtx,
			layout.Expanded(func(gtx layout.Context) layout.Dimensions { return base }),
			layout.Expanded(func(gtx layout.Context) layout.Dimensions {
				return m.layoutRollSheet(gtx, th)
			}),
		)
	}

	if !m.themeSheet {
		return base
	}

	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions { return base }),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return th.BottomSheet(gtx, "Choose Theme", &m.themeClose, func(gtx layout.Context) layout.Dimensions {
				for i, mode := range ThemeModes {
					if m.themeOpts[i].Clicked(gtx) {
						m.app.SetTheme(mode)
						m.themeSheet = false
					}
				}
				kids := make([]layout.FlexChild, len(ThemeModes))
				for i, mode := range ThemeModes {
					idx := i
					md := mode
					active := th.Preset == md.Preset && th.Dark == md.Dark
					pal, _ := PaletteForPreset(md.Preset, md.Dark)
					swatch := pal.Brand
					kids[idx] = layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Inset{Bottom: 6}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return m.themeOpts[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								bg, border := th.P.Surface2, hairlineBorder(th.P.Line)
								if active {
									bg, border = th.P.BrandSoft, th.P.Brand
								}
								return th.CardBg(gtx, 12, bg, border, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											sz := gtx.Dp(18)
											return layout.Inset{Right: 12}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
												paint.FillShape(gtx.Ops, swatch, clip.Ellipse{Max: image.Pt(sz, sz)}.Op(gtx.Ops))
												return layout.Dimensions{Size: image.Pt(sz, sz)}
											})
										}),
										layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
											return th.Body(gtx, md.Label)
										}),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											if active {
												return th.Badge(gtx, "Active", th.P.BrandSoft, th.P.BrandText)
											}
											return layout.Dimensions{}
										}),
									)
								})
							})
						})
					})
				}
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
			})
		}),
	)
}

func (m *MoreScreen) layoutUpdateCard(gtx layout.Context, th *Theme) layout.Dimensions {
	st := m.app.updater.State()
	statusText := fmt.Sprintf("Version: %s · Auto-checks every 2 days", updater.AppVersion)
	switch st.Status {
	case updater.StatusChecking:
		statusText = "Checking GitHub Releases..."
	case updater.StatusAvailable:
		statusText = fmt.Sprintf("Update %s available — tap Download", st.LatestVersion)
	case updater.StatusDownloading:
		if st.TotalBytes > 0 {
			statusText = fmt.Sprintf("Downloading %s (%d%%)...", st.LatestVersion, int(st.Progress*100))
		} else {
			statusText = fmt.Sprintf("Downloading %s (%.1f MB)...", st.LatestVersion, float64(st.DownloadedBytes)/(1024*1024))
		}
	case updater.StatusReady:
		statusText = fmt.Sprintf("Update %s ready to install", st.LatestVersion)
	case updater.StatusUpToDate:
		statusText = fmt.Sprintf("Up to date (%s)", updater.AppVersion)
	case updater.StatusError:
		statusText = "Update check: " + st.Error
	}

	kids := []layout.FlexChild{
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
				layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "App Updates") }),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									if st.Status != updater.StatusReady {
										return layout.Dimensions{}
									}
									return layout.Inset{Left: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
										d := gtx.Dp(8)
										paint.FillShape(gtx.Ops, th.P.Success, clip.Ellipse{Max: image.Pt(d, d)}.Op(gtx.Ops))
										return layout.Dimensions{Size: image.Pt(d, d)}
									})
								}),
							)
						}),
						layout.Rigid(layout.Spacer{Height: 2}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, statusText) }),
					)
				}),
				layout.Rigid(layout.Spacer{Width: 8}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					if st.Status == updater.StatusReady {
						return th.PrimaryBtn(gtx, &m.updInstBtn, "Install")
					}
					if st.Status == updater.StatusAvailable {
						return th.PrimaryBtn(gtx, &m.updChkBtn, "Download")
					}
					if st.Status == updater.StatusChecking || st.Status == updater.StatusDownloading {
						return th.Badge(gtx, "Working...", th.P.BrandSoft, th.P.BrandText)
					}
					return th.SecondaryBtn(gtx, &m.updChkBtn, "Check")
				}),
			)
		}),
	}

	if st.Status == updater.StatusChecking || st.Status == updater.StatusDownloading {
		gtx.Execute(op.InvalidateCmd{At: gtx.Now.Add(40 * time.Millisecond)})
		frac := st.Progress
		if st.Status == updater.StatusChecking || st.TotalBytes <= 0 {
			frac = float32(0.2 + 0.6*(0.5+0.5*math.Sin(float64(gtx.Now.UnixMilli())/240.0)))
		}
		kids = append(kids,
			layout.Rigid(layout.Spacer{Height: 10}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.ProgressBar(gtx, frac)
			}),
		)
	}

	return layout.Inset{Top: 12, Bottom: 12, Left: 14, Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
	})
}

func (m *MoreScreen) LayoutNews(gtx layout.Context) layout.Dimensions {
	for i, s := range newsSources {
		if m.newsSrcBtn[i].Clicked(gtx) {
			m.newsSrc = s
		}
	}
	if m.newsRefBtn.Clicked(gtx) {
		m.LoadNews()
		m.app.Toast("Refreshing tech feed...")
	}

	m.mu.Lock()
	loading := m.newsLoading
	newsVer := m.newsVer
	newsSyncedAt := m.newsSyncedAt
	m.mu.Unlock()

	q := strings.ToLower(strings.TrimSpace(m.newsSearch.Text()))
	cacheKey := fmt.Sprintf("%s|%s|%d", m.newsSrc, q, newsVer)
	if cacheKey != m.newsCacheKey {
		m.mu.Lock()
		arts := append([]api.NewsArticle(nil), m.articles...)
		m.mu.Unlock()

		var filtered []api.NewsArticle
		for _, a := range arts {
			if m.newsSrc != "All" && a.Source != m.newsSrc {
				continue
			}
			if q != "" && !strings.Contains(strings.ToLower(a.Title+" "+a.Tag), q) {
				continue
			}
			filtered = append(filtered, a)
		}
		m.newsCacheKey = cacheKey
		m.newsCached = filtered
	}
	filtered := m.newsCached
	if len(m.newsBtns) < len(filtered) {
		m.newsBtns = make([]widget.Clickable, len(filtered))
	}
	for i := range filtered {
		if m.newsBtns[i].Clicked(gtx) {
			openExternal(m.app, filtered[i].URL)
		}
	}

	th := m.app.th
	count := len(filtered) + 1
	showShimmer := loading && len(filtered) == 0
	if showShimmer {
		count = 4
	}
	return th.List(gtx, &m.list, count, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								sub := "Hacker News, Dev.to & Lobste.rs"
								if loading {
									sub = "Syncing live feed..."
								} else if !newsSyncedAt.IsZero() {
									mins := int(time.Since(newsSyncedAt).Minutes())
									if mins < 1 {
										sub = "Updated just now"
									} else {
										sub = fmt.Sprintf("Updated %dm ago", mins)
									}
								}
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "Tech Feed") }),
									layout.Rigid(layout.Spacer{Height: 2}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, sub) }),
								)
							}),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.SecondaryBtn(gtx, &m.newsRefBtn, "Refresh") }),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.InputBox(gtx, &m.newsSearch, "Search articles...")
					}),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(newsSources), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &m.newsSrcBtn[i], newsSources[i], m.newsSrc == newsSources[i])
						})
					}),
				)
			})
		}
		bottom := unit.Dp(5)
		if idx == count-1 {
			bottom = dockClearance
		}
		if showShimmer {
			return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.ShimmerCard(gtx)
			})
		}
		a := filtered[idx-1]
		return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.newsBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return DrawThumb(gtx, th, newsThumbKey(a.Source), "", 72, 54, 10)
						}),
						layout.Rigid(layout.Spacer{Width: 12}.Layout),
						layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Badge(gtx, a.Source, th.P.BrandSoft, th.P.BrandText)
								}),
								layout.Rigid(layout.Spacer{Height: 5}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									l := material.Body1(th.Mat, a.Title)
									l.Color = th.P.Text
									l.Font.Weight = font.SemiBold
									return l.Layout(gtx)
								}),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Caption(gtx, fmt.Sprintf("%d pts · %d comments", a.Points, a.Comments))
								}),
							)
						}),
					)
				})
			})
		})
	})
}

func newsThumbKey(src string) string {
	s := strings.ToLower(src)
	if strings.Contains(s, "hacker") {
		return "news-hacker-news"
	}
	if strings.Contains(s, "dev.to") {
		return "news-dev-to"
	}
	if strings.Contains(s, "lobste") {
		return "news-lobsters"
	}
	return ""
}

func (m *MoreScreen) LayoutThisWeek(gtx layout.Context) layout.Dimensions {
	if m.thisWeekItems == nil {
		var items []data.Resource
		for _, r := range data.Resources {
			if r.IsThisWeek {
				items = append(items, r)
			}
		}
		m.thisWeekItems = items
	}
	return m.layoutResourceList(gtx, "This Week", "Recently added curated resources.", m.thisWeekItems, false)
}

func (m *MoreScreen) LayoutSemesterMaterials(gtx layout.Context) layout.Dimensions {
	var items []data.Resource
	for _, r := range m.app.explore.combinedResources() {
		if r.Shelf == "hit-makaut" {
			items = append(items, r)
		}
	}
	return m.layoutResourceList(
		gtx,
		"Semester Materials",
		"NPTEL MOOCs, semester notes, and community-submitted materials.",
		items,
		false,
	)
}

func (m *MoreScreen) LayoutSaved(gtx layout.Context) layout.Dimensions {
	if m.savedClearBtn.Clicked(gtx) {
		m.app.Confirm("Clear all saved?", "This will remove all saved courses, PYQs, and hackathons.", "Clear All", func() {
			m.app.store.ClearSaved()
			m.app.PushSavedToCloud()
			m.app.Toast("Cleared saved bookmarks")
		})
	}
	savedSlugs, bms := m.app.store.SavedSnapshot()
	allRes := m.app.explore.combinedResources()
	resBySlug := make(map[string]data.Resource, len(allRes))
	for _, r := range allRes {
		resBySlug[r.Slug] = r
	}
	var items []data.Resource
	for _, sl := range savedSlugs {
		if r, ok := resBySlug[sl]; ok {
			items = append(items, r)
		}
	}
	if len(bms) == 0 {
		return m.layoutResourceList(gtx, "Saved Bookmarks", fmt.Sprintf("%d saved locally on this device.", len(items)), items, len(items) > 0)
	}

	if len(m.bmOpenBtns) < len(bms) {
		m.bmOpenBtns = make([]widget.Clickable, len(bms))
	}
	if len(m.bmDelBtns) < len(bms) {
		m.bmDelBtns = make([]widget.Clickable, len(bms))
	}
	for i := range bms {
		if m.bmDelBtns[i].Clicked(gtx) {
			m.app.store.ToggleBookmark(bms[i])
			m.app.PushSavedToCloud()
			m.app.Toast("Removed from Saved")
			continue
		}
		if m.bmOpenBtns[i].Clicked(gtx) {
			openExternal(m.app, bms[i].URL)
		}
	}
	if len(m.resItemBtns) < len(items) {
		m.resItemBtns = make([]widget.Clickable, len(items))
	}
	for i := range items {
		if m.resItemBtns[i].Clicked(gtx) {
			m.app.OpenResource(items[i])
		}
	}

	th := m.app.th
	totalCount := len(items) + len(bms)
	totalRows := 1 + len(bms) + len(items)
	return th.List(gtx, &m.list, totalRows, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "Saved Bookmarks") }),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								if totalCount == 0 {
									return layout.Dimensions{}
								}
								return th.DangerBtn(gtx, &m.savedClearBtn, "Clear All")
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, fmt.Sprintf("%d saved locally on this device.", totalCount))
					}),
				)
			})
		}
		bottom := unit.Dp(5)
		if idx == totalRows-1 {
			bottom = dockClearance
		}
		if idx <= len(bms) {
			bi := idx - 1
			b := bms[bi]
			kindLbl := "PYQ"
			if b.Kind == "hackathon" {
				kindLbl = "Hackathon"
			}
			return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return m.bmOpenBtns[bi].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Badge(gtx, kindLbl, th.P.BrandSoft, th.P.BrandText)
									}),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return layout.Dimensions{} }),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Chip(gtx, &m.bmDelBtns[bi], "Remove", false)
									}),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								l := material.Subtitle1(th.Mat, b.Title)
								l.Color = th.P.Text
								l.Font.Weight = font.SemiBold
								return l.Layout(gtx)
							}),
							layout.Rigid(layout.Spacer{Height: 3}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Muted(gtx, b.Subtitle)
							}),
						)
					})
				})
			})
		}
		ri := idx - 1 - len(bms)
		r := items[ri]
		return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.resItemBtns[ri].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return DrawThumb(gtx, th, r.Slug, r.ThumbnailURL, 76, 56, 10)
						}),
						layout.Rigid(layout.Spacer{Width: 12}.Layout),
						layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Badge(gtx, fmt.Sprintf("%s · %s", r.Type, r.Pricing), th.P.Surface2, th.P.BrandText)
								}),
								layout.Rigid(layout.Spacer{Height: 6}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									l := material.Subtitle1(th.Mat, r.Title)
									l.Color = th.P.Text
									l.Font.Weight = font.SemiBold
									return l.Layout(gtx)
								}),
								layout.Rigid(layout.Spacer{Height: 3}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return th.Muted(gtx, r.Summary)
								}),
							)
						}),
					)
				})
			})
		})
	})
}

func (m *MoreScreen) layoutResourceList(gtx layout.Context, title, sub string, items []data.Resource, showClear bool) layout.Dimensions {
	if len(m.resItemBtns) < len(items) {
		m.resItemBtns = make([]widget.Clickable, len(items))
	}
	for i := range items {
		if m.resItemBtns[i].Clicked(gtx) {
			m.app.OpenResource(items[i])
		}
	}
	th := m.app.th
	total := len(items) + 1
	return th.List(gtx, &m.list, total, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, title) }),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								if !showClear {
									return layout.Dimensions{}
								}
								return th.DangerBtn(gtx, &m.savedClearBtn, "Clear All")
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, sub) }),
				)
			})
		}
		bottom := unit.Dp(5)
		if idx == total-1 {
			bottom = dockClearance
		}
		r := items[idx-1]
		return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.resItemBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return DrawThumb(gtx, th, r.Slug, r.ThumbnailURL, 76, 56, 10)
						}),
						layout.Rigid(layout.Spacer{Width: 12}.Layout),
						layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, r.Title) }),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, r.Summary) }),
							)
						}),
					)
				})
			})
		})
	})
}

func (m *MoreScreen) LayoutSubmit(gtx layout.Context) layout.Dimensions {
	if m.subShelfBtn.Clicked(gtx) {
		m.pickerKind = "shelf"
	}
	types := exploreTypes[1:]
	if m.subTypeBtn.Clicked(gtx) {
		m.pickerKind = "type"
	}
	prices := explorePricing[1:]
	if m.subPriceBtn.Clicked(gtx) {
		m.pickerKind = "price"
	}
	if m.fbCatBtn.Clicked(gtx) {
		m.pickerKind = "fbcat"
	}
	if m.pickerClose.Clicked(gtx) {
		m.pickerKind = ""
	}
	if m.subSendBtn.Clicked(gtx) {
		req := api.CreateSubmissionRequest{
			Title:   strings.TrimSpace(m.subTitleEd.Text()),
			URL:     strings.TrimSpace(m.subURLEd.Text()),
			Shelf:   data.Shelves[m.subShelfIdx].Slug,
			Type:    types[m.subTypeIdx],
			Pricing: prices[m.subPriceIdx],
			Note:    strings.TrimSpace(m.subNoteEd.Text()),
		}
		go func() {
			_, err := m.app.client.CreateSubmission(req)
			if err != nil {
				m.app.Toast("Submit error: " + err.Error())
				return
			}
			m.subTitleEd.SetText("")
			m.subURLEd.SetText("")
			m.subNoteEd.SetText("")
			m.app.Toast("Submitted for review!")
			m.app.explore.LoadSubmissions()
		}()
	}

	var title string
	var opts []string
	var activeIdx int
	switch m.pickerKind {
	case "shelf":
		title = "Select Shelf"
		activeIdx = m.subShelfIdx
		for _, s := range data.Shelves {
			opts = append(opts, s.Name)
		}
	case "type":
		title = "Select Format"
		activeIdx = m.subTypeIdx
		opts = types
	case "price":
		title = "Select Pricing"
		activeIdx = m.subPriceIdx
		opts = prices
	case "fbcat":
		title = "Select Category"
		activeIdx = m.fbCatIdx
		opts = fbCategories
	}

	if len(opts) > 0 {
		if len(m.pickerBtns) < len(opts) {
			m.pickerBtns = make([]widget.Clickable, len(opts))
		}
		for i := range opts {
			if m.pickerBtns[i].Clicked(gtx) {
				switch m.pickerKind {
				case "shelf":
					m.subShelfIdx = i
				case "type":
					m.subTypeIdx = i
				case "price":
					m.subPriceIdx = i
				case "fbcat":
					m.fbCatIdx = i
				}
				m.pickerKind = ""
			}
		}
	}

	th := m.app.th
	base := th.List(gtx, &m.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 14, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "Submit a Resource") }),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &m.subTitleEd, "Title") }),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.InputBox(gtx, &m.subURLEd, "https://...") }),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.InputBox(gtx, &m.subNoteEd, "Why is it great? (optional)")
							}),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.SecondaryBtn(gtx, &m.subShelfBtn, "Shelf: "+data.Shelves[m.subShelfIdx].Name+"  v")
							}),
							layout.Rigid(layout.Spacer{Height: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return th.SecondaryBtn(gtx, &m.subTypeBtn, "Type: "+types[m.subTypeIdx]+"  v")
									}),
									layout.Rigid(layout.Spacer{Width: 8}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return th.SecondaryBtn(gtx, &m.subPriceBtn, "Price: "+prices[m.subPriceIdx]+"  v")
									}),
								)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.PrimaryBtn(gtx, &m.subSendBtn, "Submit Resource")
							}),
						)
					})
				}),
			)
		})
	})

	if m.pickerKind == "" || len(opts) == 0 {
		return base
	}

	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions { return base }),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return th.BottomSheet(gtx, title, &m.pickerClose, func(gtx layout.Context) layout.Dimensions {
				maxH := gtx.Dp(320)
				if avail := gtx.Constraints.Max.Y - gtx.Dp(120); avail < maxH {
					maxH = avail
				}
				if maxH < gtx.Dp(100) {
					maxH = gtx.Dp(100)
				}
				if gtx.Constraints.Max.Y > maxH {
					gtx.Constraints.Max.Y = maxH
				}
				return m.layoutPickerSheet(gtx, opts, activeIdx)
			})
		}),
	)
}

func (m *MoreScreen) layoutPickerSheet(gtx layout.Context, opts []string, activeIdx int) layout.Dimensions {
	th := m.app.th
	return th.List(gtx, &m.pickerList, len(opts), func(gtx layout.Context, idx int) layout.Dimensions {
		active := idx == activeIdx
		return layout.Inset{Bottom: 6}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.pickerBtns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				bg, border := th.P.Surface2, hairlineBorder(th.P.Line)
				if active {
					bg, border = th.P.BrandSoft, th.P.Brand
				}
				return th.CardBg(gtx, 12, bg, border, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
						layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
							return th.Body(gtx, opts[idx])
						}),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							if active {
								return th.Badge(gtx, "Selected", th.P.BrandSoft, th.P.BrandText)
							}
							return layout.Dimensions{}
						}),
					)
				})
			})
		})
	})
}

func (m *MoreScreen) LayoutFeedback(gtx layout.Context) layout.Dimensions {
	if m.fbCatBtn.Clicked(gtx) {
		m.pickerKind = "fbcat"
	}
	if m.fbPlatformBtn.Clicked(gtx) {
		m.pickerKind = "fbplatform"
	}
	if m.pickerClose.Clicked(gtx) {
		m.pickerKind = ""
	}
	if m.fbSendBtn.Clicked(gtx) {
		cat := fbCategories[m.fbCatIdx]
		plat := fbPlatforms[m.fbPlatformIdx]
		msg := strings.TrimSpace(m.fbMsgEd.Text())
		go func() {
			if err := m.app.client.SubmitFeedback(cat, plat, msg); err != nil {
				m.app.Toast("Feedback error: " + err.Error())
				return
			}
			m.fbMsgEd.SetText("")
			m.app.Toast("Feedback sent! Thank you.")
		}()
	}

	var fbSheetTitle string
	var fbOpts []string
	var fbActive int
	switch m.pickerKind {
	case "fbcat":
		fbSheetTitle = "Select Category"
		fbOpts = fbCategories
		fbActive = m.fbCatIdx
	case "fbplatform":
		fbSheetTitle = "Select Platform"
		fbOpts = fbPlatforms
		fbActive = m.fbPlatformIdx
	}

	if len(fbOpts) > 0 {
		if len(m.pickerBtns) < len(fbOpts) {
			m.pickerBtns = make([]widget.Clickable, len(fbOpts))
		}
		for i := range fbOpts {
			if m.pickerBtns[i].Clicked(gtx) {
				if m.pickerKind == "fbcat" {
					m.fbCatIdx = i
				} else {
					m.fbPlatformIdx = i
				}
				m.pickerKind = ""
			}
		}
	}

	th := m.app.th
	base := th.List(gtx, &m.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 14, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "Send Feedback") }),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return th.SecondaryBtn(gtx, &m.fbPlatformBtn, "Platform: "+fbPlatforms[m.fbPlatformIdx]+"  v")
							}),
							layout.Rigid(layout.Spacer{Width: 8}.Layout),
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return th.SecondaryBtn(gtx, &m.fbCatBtn, "Category: "+fbCategories[m.fbCatIdx]+"  v")
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.InputBox(gtx, &m.fbMsgEd, "Write your feedback (min 5 chars)...")
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.PrimaryBtn(gtx, &m.fbSendBtn, "Send Feedback") }),
				)
			})
		})
	})

	if len(fbOpts) == 0 {
		return base
	}

	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions { return base }),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return th.BottomSheet(gtx, fbSheetTitle, &m.pickerClose, func(gtx layout.Context) layout.Dimensions {
				maxH := gtx.Dp(320)
				if avail := gtx.Constraints.Max.Y - gtx.Dp(120); avail < maxH {
					maxH = avail
				}
				if maxH < gtx.Dp(100) {
					maxH = gtx.Dp(100)
				}
				if gtx.Constraints.Max.Y > maxH {
					gtx.Constraints.Max.Y = maxH
				}
				return m.layoutPickerSheet(gtx, fbOpts, fbActive)
			})
		}),
	)
}

func (m *MoreScreen) LayoutPrograms(gtx layout.Context) layout.Dimensions {
	m.mu.Lock()
	progs := append([]api.Program(nil), m.programs...)
	issues := append([]api.GitHubIssue(nil), m.issues...)
	m.mu.Unlock()

	if len(progs) == 0 {
		for _, p := range data.Programs {
			progs = append(progs, api.Program{
				ID:          p.ID,
				Title:       p.Title,
				Organizer:   p.Organizer,
				Mode:        p.Mode,
				Status:      p.Status,
				Timeline:    p.Timeline,
				Stipend:     p.Stipend,
				Description: p.Description,
				URL:         p.URL,
			})
		}
	}

	if len(m.progBtns) < len(progs) {
		m.progBtns = make([]widget.Clickable, len(progs))
	}
	for i := range progs {
		if m.progBtns[i].Clicked(gtx) {
			openExternal(m.app, progs[i].URL)
		}
	}

	if len(m.issueBtns) < len(issues) {
		m.issueBtns = make([]widget.Clickable, len(issues))
	}
	for i := range issues {
		if m.issueBtns[i].Clicked(gtx) {
			openExternal(m.app, issues[i].URL)
		}
	}

	th := m.app.th
	total := len(progs) + len(issues) + 1
	return th.List(gtx, &m.list, total, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.H1(gtx, "Open Source & Good First Issues")
			})
		}
		bottom := unit.Dp(5)
		if idx == total-1 {
			bottom = dockClearance
		}
		if idx <= len(progs) {
			p := progs[idx-1]
			badgeBg, badgeFg := th.P.BrandSoft, th.P.BrandText
			if p.Status == "Applications open" {
				badgeBg, badgeFg = th.P.SuccessSoft, th.P.Success
			}
			remoteThumb := ""
			if strings.HasPrefix(p.ThumbnailURL, "http://") || strings.HasPrefix(p.ThumbnailURL, "https://") {
				remoteThumb = p.ThumbnailURL
			}
			thumbKey := "prog-" + p.ID
			return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return m.progBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								wDp := unit.Dp(float32(gtx.Constraints.Max.X) / gtx.Metric.PxPerDp)
								if wDp <= 0 {
									wDp = 300
								}
								hDp := unit.Dp(float32(wDp) * 9.0 / 16.0)
								if hDp > 190 {
									hDp = 190
								}
								return DrawThumb(gtx, th, thumbKey, remoteThumb, wDp, hDp, 10)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Badge(gtx, fmt.Sprintf("%s · %s", p.Status, p.Stipend), badgeBg, badgeFg)
							}),
							layout.Rigid(layout.Spacer{Height: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, p.Title) }),
							layout.Rigid(layout.Spacer{Height: 4}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, p.Description) }),
							layout.Rigid(layout.Spacer{Height: 4}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Caption(gtx, fmt.Sprintf("%s · %s", p.Organizer, p.Timeline))
							}),
						)
					})
				})
			})
		}

		isIdx := idx - 1 - len(progs)
		is := issues[isIdx]
		return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.issueBtns[isIdx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Badge(gtx, is.Repo, th.P.BrandSoft, th.P.BrandText)
						}),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Body(gtx, is.Title) }),
					)
				})
			})
		})
	})
}

func (m *MoreScreen) LayoutDeals(gtx layout.Context) layout.Dimensions {
	for i, c := range data.DealCategories {
		if m.dealCatBtns[i].Clicked(gtx) {
			m.dealCat = c
		}
	}
	if m.dealFreeBtn.Clicked(gtx) {
		m.dealFreeOnly = !m.dealFreeOnly
	}

	var filtered []data.StudentDeal
	for _, d := range data.StudentDeals {
		if m.dealCat != "All" && d.Category != m.dealCat {
			continue
		}
		if m.dealFreeOnly && !d.IsFree {
			continue
		}
		filtered = append(filtered, d)
	}
	if len(m.dealBtns) < len(filtered) {
		m.dealBtns = make([]widget.Clickable, len(filtered))
	}
	for i := range filtered {
		if m.dealBtns[i].Clicked(gtx) {
			openExternal(m.app, filtered[i].URL)
		}
	}

	th := m.app.th
	total := len(filtered) + 1
	return th.List(gtx, &m.list, total, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "Student Deals") }),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Chip(gtx, &m.dealFreeBtn, "Free Only", m.dealFreeOnly)
					}),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, len(data.DealCategories), func(gtx layout.Context, i int) layout.Dimensions {
							return th.Chip(gtx, &m.dealCatBtns[i], data.DealCategories[i], m.dealCat == data.DealCategories[i])
						})
					}),
				)
			})
		}
		bottom := unit.Dp(5)
		if idx == total-1 {
			bottom = dockClearance
		}
		d := filtered[idx-1]
		return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return m.dealBtns[idx-1].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Badge(gtx, fmt.Sprintf("%s · %s · %s", d.Provider, d.Badge, d.Region), th.P.BrandSoft, th.P.BrandText)
						}),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, d.Title) }),
						layout.Rigid(layout.Spacer{Height: 4}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Muted(gtx, d.Summary) }),
					)
				})
			})
		})
	})
}

func (m *MoreScreen) LayoutAbout(gtx layout.Context) layout.Dimensions {
	th := m.app.th
	return th.List(gtx, &m.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 16, Bottom: 96, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return th.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "About CampusHive") }),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, "CampusHive curates learning resources, semester PYQs, hackathons, open-source programs, and campus tools for student engineers.")
					}),
					layout.Rigid(layout.Spacer{Height: 12}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "9-Point Curation Rubric") }),
					layout.Rigid(layout.Spacer{Height: 4}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, "Every resource is scored across Depth (0-3), Clarity (0-3), and Practicality (0-3).")
					}),
				)
			})
		})
	})
}
