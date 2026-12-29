package ui

import (
	"fmt"
	"strings"
	"sync"

	"campushive/mobile/internal/api"
	"gioui.org/layout"
	"gioui.org/unit"
	"gioui.org/widget"
)

type AdminScreen struct {
	app  *App
	list widget.List

	mu          sync.Mutex
	submissions []api.Submission
	users       []api.UserRecord
	searchEd    widget.Editor
	refreshBtn  widget.Clickable

	subAppBtns []widget.Clickable
	subRejBtns []widget.Clickable
	subDelBtns []widget.Clickable

	usrVerBtns []widget.Clickable
	usrBlkBtns []widget.Clickable
	usrDelBtns []widget.Clickable
}

func NewAdminScreen(a *App) *AdminScreen {
	return &AdminScreen{
		app:      a,
		list:     widget.List{List: layout.List{Axis: layout.Vertical}},
		searchEd: widget.Editor{SingleLine: true},
	}
}

func (ad *AdminScreen) LoadAll() {
	go func() {
		subs, err1 := ad.app.client.ListSubmissions()
		users, err2 := ad.app.client.ListUsers()
		ad.mu.Lock()
		if err1 == nil {
			ad.submissions = subs
		}
		if err2 == nil {
			ad.users = users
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

	ad.mu.Lock()
	subs := append([]api.Submission(nil), ad.submissions...)
	users := append([]api.UserRecord(nil), ad.users...)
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
	total := 1 + len(subs) + 1 + len(fUsers)
	return th.List(gtx, &ad.list, total, func(gtx layout.Context, idx int) layout.Dimensions {
		if idx == 0 {
			return layout.Inset{Top: 14, Bottom: 8, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
							layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return th.H1(gtx, "Admin Console") }),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.SecondaryBtn(gtx, &ad.refreshBtn, "Refresh") }),
						)
					}),
					layout.Rigid(layout.Spacer{Height: 6}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.Muted(gtx, fmt.Sprintf("%d submissions · %d users", len(subs), len(users)))
					}),
				)
			})
		}

		isLast := idx == total-1
		if idx <= len(subs) {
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

		if idx == len(subs)+1 {
			bottom := unit.Dp(8)
			if isLast {
				bottom = dockClearance
			}
			return layout.Inset{Top: 14, Bottom: bottom, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions { return th.H2(gtx, "Users") }),
					layout.Rigid(layout.Spacer{Height: 8}.Layout),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						return th.InputBox(gtx, &ad.searchEd, "Search users by name, email, roll...")
					}),
				)
			})
		}

		ui := idx - len(subs) - 2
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
