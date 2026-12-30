package ui

import (
	"fmt"
	"image"
	"strings"
	"sync"
	"time"

	"campushive/mobile/internal/api"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/unit"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type AdminScreen struct {
	app  *App
	list widget.List

	mu          sync.Mutex
	submissions []api.Submission
	users       []api.UserRecord
	dailyStats  *api.DailyActiveResponse
	subTab        int // 0=Analytics, 1=Users, 2=Catchups
	subTabBtns    [3]widget.Clickable
	rangeDays     int // 7, 14, 30, or 0 for Custom
	showRangeMenu bool
	rangeToggle   widget.Clickable
	rangeBtns     [4]widget.Clickable
	startEd       widget.Editor
	endEd         widget.Editor
	applyRangeBtn widget.Clickable
	searchEd      widget.Editor
	refreshBtn  widget.Clickable

	subAppBtns []widget.Clickable
	subRejBtns []widget.Clickable
	subDelBtns []widget.Clickable

	usrVerBtns []widget.Clickable
	usrBlkBtns []widget.Clickable
	usrDelBtns []widget.Clickable
}

func NewAdminScreen(a *App) *AdminScreen {
	ist := time.FixedZone("IST", 5*3600+30*60)
	nowIST := time.Now().In(ist)
	ad := &AdminScreen{
		app:       a,
		list:      widget.List{List: layout.List{Axis: layout.Vertical}},
		rangeDays: 14,
		startEd:   widget.Editor{SingleLine: true},
		endEd:     widget.Editor{SingleLine: true},
		searchEd:  widget.Editor{SingleLine: true},
	}
	ad.startEd.SetText(nowIST.AddDate(0, 0, -13).Format("2006-01-02"))
	ad.endEd.SetText(nowIST.Format("2006-01-02"))
	return ad
}

func (ad *AdminScreen) LoadAll() {
	days := ad.rangeDays
	if days <= 0 {
		days = 14
	}
	go func() {
		subs, err1 := ad.app.client.ListSubmissions()
		users, err2 := ad.app.client.ListUsers()
		dau, err3 := ad.app.client.GetDailyActive(days)
		ad.mu.Lock()
		if err1 == nil {
			ad.submissions = subs
		}
		if err2 == nil {
			ad.users = users
		}
		if err3 == nil && dau != nil {
			ad.dailyStats = dau
		}
		ad.mu.Unlock()
		ad.app.Invalidate()
	}()
}

func (ad *AdminScreen) Layout(gtx layout.Context) layout.Dimensions {
	if ad.refreshBtn.Clicked(gtx) {
		ad.LoadAll()
		ad.app.Toast("Refreshing admin data...")
	}
	for i := range ad.subTabBtns {
		if ad.subTabBtns[i].Clicked(gtx) {
			ad.subTab = i
		}
	}
	if ad.rangeToggle.Clicked(gtx) {
		ad.showRangeMenu = !ad.showRangeMenu
	}
	rangePresets := [3]int{7, 14, 30}
	for i, d := range rangePresets {
		if ad.rangeBtns[i].Clicked(gtx) {
			ad.showRangeMenu = false
			if ad.rangeDays != d {
				ad.rangeDays = d
				ist := time.FixedZone("IST", 5*3600+30*60)
				nowIST := time.Now().In(ist)
				ad.startEd.SetText(nowIST.AddDate(0, 0, -(d - 1)).Format("2006-01-02"))
				ad.endEd.SetText(nowIST.Format("2006-01-02"))
				ad.app.Invalidate()
				go func(days int) {
					dau, err := ad.app.client.GetDailyActive(days)
					if err == nil && dau != nil {
						ad.mu.Lock()
						if ad.rangeDays == days {
							ad.dailyStats = dau
						}
						ad.mu.Unlock()
						ad.app.Invalidate()
					}
				}(d)
			}
		}
	}
	if ad.rangeBtns[3].Clicked(gtx) {
		ad.rangeDays = 0
		ad.showRangeMenu = false
		ad.app.Invalidate()
	}
	if ad.applyRangeBtn.Clicked(gtx) {
		s := strings.TrimSpace(ad.startEd.Text())
		e := strings.TrimSpace(ad.endEd.Text())
		if _, err1 := time.Parse("2006-01-02", s); err1 != nil {
			ad.app.Toast("Invalid start date (use YYYY-MM-DD)")
		} else if _, err2 := time.Parse("2006-01-02", e); err2 != nil {
			ad.app.Toast("Invalid end date (use YYYY-MM-DD)")
		} else {
			ad.rangeDays = 0
			ad.app.Invalidate()
			go func(startStr, endStr string) {
				dau, err := ad.app.client.GetDailyActiveRange(startStr, endStr)
				if err != nil {
					ad.app.Toast(err.Error())
					return
				}
				if dau != nil {
					ad.mu.Lock()
					ad.dailyStats = dau
					ad.mu.Unlock()
					ad.app.Invalidate()
				}
			}(s, e)
		}
	}

	ad.mu.Lock()
	subs := append([]api.Submission(nil), ad.submissions...)
	users := append([]api.UserRecord(nil), ad.users...)
	dailyStats := ad.dailyStats
	ad.mu.Unlock()

	if len(ad.subAppBtns) < len(subs) {
		ad.subAppBtns = make([]widget.Clickable, len(subs))
		ad.subRejBtns = make([]widget.Clickable, len(subs))
		ad.subDelBtns = make([]widget.Clickable, len(subs))
	}
	for i, s := range subs {
		s := s
		if ad.subAppBtns[i].Clicked(gtx) {
			go func() {
				if _, err := ad.app.client.UpdateSubmissionStatus(s.ID, "approved"); err != nil {
					ad.app.Toast(err.Error())
				} else {
					ad.app.Toast("Approved " + s.Title)
					ad.LoadAll()
				}
			}()
		}
		if ad.subRejBtns[i].Clicked(gtx) {
			go func() {
				if _, err := ad.app.client.UpdateSubmissionStatus(s.ID, "rejected"); err != nil {
					ad.app.Toast(err.Error())
				} else {
					ad.app.Toast("Rejected " + s.Title)
					ad.LoadAll()
				}
			}()
		}
		if ad.subDelBtns[i].Clicked(gtx) {
			sub := s
			ad.app.Confirm("Delete submission?", "Remove \""+sub.Title+"\" permanently?", "Delete", func() {
				go func() {
					if err := ad.app.client.DeleteSubmission(sub.ID); err != nil {
						ad.app.Toast(err.Error())
					} else {
						ad.app.Toast("Deleted submission")
						ad.LoadAll()
					}
				}()
			})
		}
	}

	q := strings.ToLower(strings.TrimSpace(ad.searchEd.Text()))
	var fUsers []api.UserRecord
	for _, u := range users {
		roll := ""
		if u.RollNumber != nil {
			roll = *u.RollNumber
		}
		if q != "" && !strings.Contains(strings.ToLower(u.Name+" "+u.Email+" "+roll), q) {
			continue
		}
		fUsers = append(fUsers, u)
	}
	if len(ad.usrVerBtns) < len(fUsers) {
		ad.usrVerBtns = make([]widget.Clickable, len(fUsers))
		ad.usrBlkBtns = make([]widget.Clickable, len(fUsers))
		ad.usrDelBtns = make([]widget.Clickable, len(fUsers))
	}
	for i, u := range fUsers {
		u := u
		if ad.usrVerBtns[i].Clicked(gtx) {
			go func() {
				if _, err := ad.app.client.UpdateUserStatus(u.ID, "verified"); err != nil {
					ad.app.Toast(err.Error())
				} else {
					ad.app.Toast("Verified " + u.Email)
					ad.LoadAll()
				}
			}()
		}
		if ad.usrBlkBtns[i].Clicked(gtx) {
			go func() {
				if _, err := ad.app.client.UpdateUserStatus(u.ID, "blocked"); err != nil {
					ad.app.Toast(err.Error())
				} else {
					ad.app.Toast("Blocked " + u.Email)
					ad.LoadAll()
				}
			}()
		}
		if ad.usrDelBtns[i].Clicked(gtx) {
			usr := u
			ad.app.Confirm("Delete user?", "Remove "+usr.Email+" permanently?", "Delete", func() {
				go func() {
					if err := ad.app.client.DeleteUser(usr.ID); err != nil {
						ad.app.Toast(err.Error())
					} else {
						ad.app.Toast("Deleted user")
						ad.LoadAll()
					}
				}()
			})
		}
	}

	th := ad.app.th
	pendingCount := 0
	for _, s := range subs {
		if s.Status == "pending" {
			pendingCount++
		}
	}
	verifiedCount := 0
	for _, u := range users {
		if u.VerificationStatus == "verified" {
			verifiedCount++
		}
	}

	var total int
	switch ad.subTab {
	case 0: // Analytics
		total = 1
	case 1: // Users
		total = 2 + len(fUsers)
	default: // Catchups / Reviews
		total = 1 + len(subs)
		if len(subs) == 0 {
			total = 2
		}
	}

	return th.List(gtx, &ad.list, total, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				tabLabels := [3]string{
					"Analytics",
					fmt.Sprintf("Users (%d)", len(users)),
					fmt.Sprintf("Catchups (%d)", pendingCount),
				}
				headerChildren := []layout.FlexChild{
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "Admin Console") }),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.SecondaryBtn(gtx, &ad.refreshBtn, "Refresh") }),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, fmt.Sprintf("%d users (%d verified) · %d submissions", len(users), verifiedCount, len(subs)))
					}),
					layout.Rigid(layout.Spacer{Height: 10}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, 3, func(gtx layout.Context, ti int) layout.Dimensions {
							return th.Chip(gtx, &ad.subTabBtns[ti], tabLabels[ti], ad.subTab == ti)
						})
					}),
				}
				if ad.subTab == 0 {
					rangeLbl := "Custom range"
					if ad.rangeDays > 0 {
						rangeLbl = fmt.Sprintf("Last %d days", ad.rangeDays)
					}
					rangeOpts := [4]string{"Last 7 days", "Last 14 days", "Last 30 days", "Custom range"}
					headerChildren = append(headerChildren,
						layout.Rigid(layout.Spacer{Height: 12}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Chip(gtx, &ad.rangeToggle, "Range: "+rangeLbl+" v", ad.showRangeMenu)
						}),
					)
					if ad.showRangeMenu {
						headerChildren = append(headerChildren,
							layout.Rigid(layout.Spacer{Height: 6}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Card(gtx, 12, func(gtx layout.Context) layout.Dimensions {
									return th.FlowWrap(gtx, 6, 6, 4, func(gtx layout.Context, ri int) layout.Dimensions {
										active := (ri < 3 && ad.rangeDays == rangePresets[ri]) || (ri == 3 && ad.rangeDays == 0)
										return th.Chip(gtx, &ad.rangeBtns[ri], rangeOpts[ri], active)
									})
								})
							}),
						)
					}
					if ad.rangeDays == 0 {
						headerChildren = append(headerChildren,
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return th.InputBox(gtx, &ad.startEd, "From YYYY-MM-DD")
									}),
									layout.Rigid(layout.Spacer{Width: 6}.Layout),
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return th.InputBox(gtx, &ad.endEd, "To YYYY-MM-DD")
									}),
									layout.Rigid(layout.Spacer{Width: 6}.Layout),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.SecondaryBtn(gtx, &ad.applyRangeBtn, "Go")
									}),
								)
							}),
						)
					}
					if dailyStats != nil && len(dailyStats.Days) > 0 {
						headerChildren = append(headerChildren,
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return ad.layoutDailyChart(gtx, dailyStats)
							}),
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Inset{Bottom: dockClearance}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									return ad.layoutExtraAnalytics(gtx, dailyStats)
								})
							}),
						)
					} else {
						headerChildren = append(headerChildren,
							layout.Rigid(layout.Spacer{Height: 10}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
									return th.Muted(gtx, "Loading analytics...")
								})
							}),
						)
					}
				}
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx, headerChildren...)
			})
		}

		isLast := idx == total-1
		if ad.subTab == 2 {
			if len(subs) == 0 {
				return layout.Inset{Top: 8, Bottom: dockClearance, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, "No resource submissions or catchups in queue.")
					})
				})
			}
			si := idx - 1
			s := subs[si]
			bottom := unit.Dp(5)
			if isLast {
				bottom = dockClearance
			}
			return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Badge(gtx, fmt.Sprintf("%s · %s", strings.ToUpper(s.Status), s.Shelf), th.P.BrandSoft, th.P.BrandText)
						}),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, s.Title) }),
						layout.Rigid(layout.Spacer{Height: 2}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, s.URL) }),
						layout.Rigid(layout.Spacer{Height: 8}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.FlowWrap(gtx, 6, 6, 3, func(gtx layout.Context, bi int) layout.Dimensions {
								switch bi {
								case 0:
									return th.PrimaryBtn(gtx, &ad.subAppBtns[si], "Approve")
								case 1:
									return th.SecondaryBtn(gtx, &ad.subRejBtns[si], "Reject")
								default:
									return th.DangerBtn(gtx, &ad.subDelBtns[si], "Delete")
								}
							})
						}),
					)
				})
			})
		}

		// Tab 1: Users
		if idx == 1 {
			bottom := unit.Dp(8)
			if isLast {
				bottom = dockClearance
			}
			return layout.Inset{Top: 6, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return th.InputBox(gtx, &ad.searchEd, "Search users by name, email, roll...")
			})
		}

		ui := idx - 2
		u := fUsers[ui]
		roll := "No roll"
		if u.RollNumber != nil && *u.RollNumber != "" {
			roll = *u.RollNumber
		}
		bottom := unit.Dp(5)
		if isLast {
			bottom = dockClearance
		}
		return layout.Inset{Top: 5, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Badge(gtx, fmt.Sprintf("%s · %s", strings.ToUpper(u.VerificationStatus), roll), th.P.Surface2, th.P.BrandText)
					}),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, u.Name) }),
					layout.Rigid(layout.Spacer{Height: 2}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Caption(gtx, fmt.Sprintf("%s · %d logins · %dm active", u.Email, u.LoginCount, u.ActiveSeconds/60))
					}),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.FlowWrap(gtx, 6, 6, 3, func(gtx layout.Context, bi int) layout.Dimensions {
							switch bi {
							case 0:
								return th.PrimaryBtn(gtx, &ad.usrVerBtns[ui], "Verify")
							case 1:
								return th.SecondaryBtn(gtx, &ad.usrBlkBtns[ui], "Block")
							default:
								return th.DangerBtn(gtx, &ad.usrDelBtns[ui], "Delete")
							}
						})
					}),
				)
			})
		})
	})
}

func (ad *AdminScreen) layoutDailyChart(gtx layout.Context, stats *api.DailyActiveResponse) layout.Dimensions {
	th := ad.app.th
	maxVal := stats.PeakCount
	if maxVal < 1 {
		maxVal = 1
	}
	chartH := gtx.Dp(110)

	return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
		return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
					layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
						return th.H2(gtx, "Daily Users")
					}),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Badge(gtx, fmt.Sprintf("Live: %d online", stats.ActiveNow), th.P.SuccessSoft, th.P.Success)
					}),
				)
			}),
			layout.Rigid(layout.Spacer{Height: 4}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.Caption(gtx, fmt.Sprintf("Today: %d (%dm usage) · Total: %d · Peak: %d", stats.TodayCount, stats.TodayUsageSeconds/60, stats.TotalUsers, stats.PeakCount))
			}),
			layout.Rigid(layout.Spacer{Height: 10}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				bars := make([]layout.FlexChild, 0, len(stats.Days))
				for i, pt := range stats.Days {
					pt := pt
					isToday := i == len(stats.Days)-1
					showLabel := i%2 == 0 || isToday
					bars = append(bars, layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
						barH := gtx.Dp(4)
						if pt.Count > 0 {
							barH = (chartH * pt.Count) / maxVal
							if barH < gtx.Dp(8) {
								barH = gtx.Dp(8)
							}
						}
						barCol := th.P.BrandSoft
						if pt.Count > 0 {
							barCol = th.P.Brand
							barCol.A = 140
						}
						if isToday {
							barCol = th.P.Brand
						}
						dayNum := ""
						if showLabel && len(pt.Day) >= 10 {
							dayNum = pt.Day[8:10]
						}
						cntLbl := ""
						if pt.Count > 0 && (isToday || pt.Count == stats.PeakCount || i%2 == 0) {
							cntLbl = fmt.Sprintf("%d", pt.Count)
						}
						return layout.Inset{Left: 2, Right: 2}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									l := material.Label(th.Mat, unit.Sp(9), cntLbl)
									l.Color = th.P.Muted
									if isToday {
										l.Color = th.P.BrandText
										l.Font.Weight = font.Bold
									}
									return l.Layout(gtx)
								}),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return layout.Spacer{Height: unit.Dp(float32(chartH-barH) / gtx.Metric.PxPerDp)}.Layout(gtx)
								}),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									w := gtx.Constraints.Max.X
									if w < gtx.Dp(6) {
										w = gtx.Dp(6)
									}
									fillBox(gtx, image.Pt(w, barH), 4, barCol)
									return layout.Dimensions{Size: image.Pt(w, barH)}
								}),
								layout.Rigid(layout.Spacer{Height: 4}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									l := material.Label(th.Mat, unit.Sp(9), dayNum)
									l.Color = th.P.Muted
									if isToday {
										l.Color = th.P.Text
										l.Font.Weight = font.Bold
									}
									return l.Layout(gtx)
								}),
							)
						})
					}))
				}
				return layout.Flex{Axis: layout.Horizontal, Alignment: layout.End}.Layout(gtx, bars...)
			}),
		)
	})
}

func (ad *AdminScreen) layoutExtraAnalytics(gtx layout.Context, stats *api.DailyActiveResponse) layout.Dimensions {
	th := ad.app.th
	fmtMins := func(secs int) string {
		if secs < 60 {
			return fmt.Sprintf("%ds", secs)
		}
		m := secs / 60
		if m < 60 {
			return fmt.Sprintf("%dm", m)
		}
		return fmt.Sprintf("%dh %dm", m/60, m%60)
	}

	children := []layout.FlexChild{
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "User Engagement") }),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "7d / 30d Users") }),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.H2(gtx, fmt.Sprintf("%d / %d", stats.WAU, stats.MAU))
									}),
								)
							}),
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "New Signups") }),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.H2(gtx, fmt.Sprintf("+%d today (+%d 7d)", stats.NewToday, stats.NewWeek))
									}),
								)
							}),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Avg / Total Usage") }),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.H2(gtx, fmt.Sprintf("%s / %s", fmtMins(stats.AvgActiveSeconds), fmtMins(stats.TotalActiveSeconds)))
									}),
								)
							}),
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Caption(gtx, "Bookmarks Active") }),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.H2(gtx, fmt.Sprintf("%d users", stats.SavedUsersCount))
									}),
								)
							}),
						)
					}),
				)
			})
		}),
	}

	if len(stats.Branches) > 0 {
		children = append(children,
			layout.Rigid(layout.Spacer{Height: 10}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					rows := []layout.FlexChild{
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "Top Branches") }),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
					}
					for _, b := range stats.Branches {
						b := b
						rows = append(rows, layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return layout.Inset{Top: 2, Bottom: 2}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return th.Body(gtx, b.Label) }),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Badge(gtx, fmt.Sprintf("%d", b.Count), th.P.BrandSoft, th.P.BrandText) }),
								)
							})
						}))
					}
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx, rows...)
				})
			}),
		)
	}

	if len(stats.Colleges) > 0 {
		children = append(children,
			layout.Rigid(layout.Spacer{Height: 10}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					rows := []layout.FlexChild{
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "Top Colleges") }),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
					}
					for _, c := range stats.Colleges {
						c := c
						rows = append(rows, layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return layout.Inset{Top: 2, Bottom: 2}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return th.Body(gtx, c.Label) }),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Badge(gtx, fmt.Sprintf("%d", c.Count), th.P.SuccessSoft, th.P.Success) }),
								)
							})
						}))
					}
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx, rows...)
				})
			}),
		)
	}

	if len(stats.TopUsers) > 0 {
		children = append(children,
			layout.Rigid(layout.Spacer{Height: 10}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
					rows := []layout.FlexChild{
						layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "Most Active Students") }),
						layout.Rigid(layout.Spacer{Height: 6}.Layout),
					}
					for _, tu := range stats.TopUsers {
						tu := tu
						rows = append(rows, layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return layout.Inset{Top: 3, Bottom: 3}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
									layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
										return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
											layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.Body(gtx, tu.Name) }),
											layout.Rigid(func(gtx layout.Context) layout.Dimensions {
												return th.Caption(gtx, fmt.Sprintf("%s · %d logins", tu.Branch, tu.LoginCount))
											}),
										)
									}),
									layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return th.Badge(gtx, fmtMins(tu.ActiveSeconds), th.P.Surface2, th.P.BrandText)
									}),
								)
							})
						}))
					}
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx, rows...)
				})
			}),
		)
	}

	return layout.Flex{Axis: layout.Vertical}.Layout(gtx, children...)
}
