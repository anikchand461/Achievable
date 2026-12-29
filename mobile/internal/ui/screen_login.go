package ui

import (
	"context"
	"fmt"
	"image"
	"image/color"
	"sync"
	"time"

	"campushive/mobile/internal/api"
	"campushive/mobile/internal/auth"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/op/clip"
	"gioui.org/op/paint"
	"gioui.org/text"
	"gioui.org/unit"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type LoginScreen struct {
	app *App

	googleBtn widget.Clickable
	themeBtn  widget.Clickable
	themeBack widget.Clickable
	themeOpts []widget.Clickable
	showMenu  bool
	list      widget.List

	mu     sync.Mutex
	busy   bool
	status string
	isErr  bool
}

func NewLoginScreen(a *App) *LoginScreen {
	return &LoginScreen{
		app:       a,
		themeOpts: make([]widget.Clickable, len(ThemeModes)),
		list:      widget.List{List: layout.List{Axis: layout.Vertical}},
	}
}

func (s *LoginScreen) setStatus(msg string, isErr bool) {
	s.mu.Lock()
	s.status = msg
	s.isErr = isErr
	s.mu.Unlock()
	s.app.Invalidate()
}

func (s *LoginScreen) startGoogleSignIn() {
	base := s.app.client.BaseURL()
	s.mu.Lock()
	if s.busy {
		s.mu.Unlock()
		return
	}
	s.busy = true
	s.status = "Opening Google Sign-In..."
	s.isErr = false
	s.mu.Unlock()
	s.app.Invalidate()

	go func() {
		defer func() {
			s.mu.Lock()
			s.busy = false
			s.mu.Unlock()
			s.app.Invalidate()
		}()

		tokCh, errCh := auth.StartGoogleOAuth(context.Background(), base)
		select {
		case tok := <-tokCh:
			s.app.client.SetToken(tok)
			s.app.store.SetToken(tok)
			u, err := s.app.client.Me()
			if err != nil && !api.IsAuthRejectedError(err) {
				time.Sleep(1200 * time.Millisecond)
				u, err = s.app.client.Me()
			}
			if err != nil || u == nil {
				s.setStatus(fmt.Sprintf("Sign-in verification failed: %v", err), true)
				return
			}
			s.app.store.SetCachedUser(u)
			s.app.mu.Lock()
			s.app.user = u
			s.app.mu.Unlock()
			s.app.onAuthenticated()
			s.app.Invalidate()
		case err := <-errCh:
			s.setStatus(err.Error(), true)
		}
	}()
}

func (s *LoginScreen) Layout(gtx layout.Context) layout.Dimensions {
	if s.themeBtn.Clicked(gtx) {
		s.showMenu = !s.showMenu
	}
	if s.googleBtn.Clicked(gtx) {
		s.showMenu = false
		s.startGoogleSignIn()
	}

	s.mu.Lock()
	status := s.status
	isErr := s.isErr
	busy := s.busy
	s.mu.Unlock()

	th := s.app.th

	base := th.List(gtx, &s.list, 1, func(gtx layout.Context, _ int) layout.Dimensions {
		return layout.Inset{Top: 18, Bottom: 36, Left: 22, Right: 22}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
			return layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
				// Top-right aligned theme dropdown trigger
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					gtx.Constraints.Min.X = gtx.Constraints.Max.X
					return layout.E.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
						return th.Chip(gtx, &s.themeBtn, th.Label()+" v", s.showMenu)
					})
				}),
				layout.Rigid(layout.Spacer{Height: 40}.Layout),
				// Multi-ring ambient halo + CampusHive vector logo
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return layout.Stack{Alignment: layout.Center}.Layout(gtx,
						layout.Expanded(func(gtx layout.Context) layout.Dimensions {
							sz := gtx.Dp(136)
							halo := th.P.BrandSoft
							halo.A = 110
							paint.FillShape(gtx.Ops, halo, clip.Ellipse{
								Max: image.Pt(sz, sz),
							}.Op(gtx.Ops))
							ring := th.P.Brand
							ring.A = 70
							strokeBox(gtx, image.Pt(sz, sz), 68, ring, 1)
							return layout.Dimensions{Size: image.Pt(sz, sz)}
						}),
						layout.Stacked(func(gtx layout.Context) layout.Dimensions {
							return layout.Stack{Alignment: layout.Center}.Layout(gtx,
								layout.Expanded(func(gtx layout.Context) layout.Dimensions {
									sz := gtx.Dp(102)
									paint.FillShape(gtx.Ops, th.P.BrandSoft, clip.Ellipse{
										Max: image.Pt(sz, sz),
									}.Op(gtx.Ops))
									return layout.Dimensions{Size: image.Pt(sz, sz)}
								}),
								layout.Stacked(func(gtx layout.Context) layout.Dimensions {
									return th.BrandMark(gtx, 72)
								}),
							)
						}),
					)
				}),
				layout.Rigid(layout.Spacer{Height: 20}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					l := material.H4(th.Mat, "CampusHive")
					l.Color = th.P.Text
					l.Font.Weight = font.Bold
					l.Alignment = text.Middle
					return l.Layout(gtx)
				}),
				layout.Rigid(layout.Spacer{Height: 8}.Layout),
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					l := material.Body2(th.Mat, "Curated resources, HIT PYQs, hackathons & campus tools.")
					l.Color = th.P.Muted
					l.Alignment = text.Middle
					return l.Layout(gtx)
				}),
				layout.Rigid(layout.Spacer{Height: 16}.Layout),
				// Responsive feature badges
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					badges := []struct {
						label  string
						bg, fg color.NRGBA
					}{
						{"50+ Resources", th.P.BrandSoft, th.P.BrandText},
						{"PYQs & SGPA", th.P.SuccessSoft, th.P.Success},
						{"In-App Labs", th.P.WarnSoft, th.P.Warn},
						{"Research Desk", th.P.BrandSoft, th.P.BrandText},
					}
					return th.FlowWrap(gtx, 6, 6, len(badges), func(gtx layout.Context, i int) layout.Dimensions {
						b := badges[i]
						return th.Badge(gtx, b.label, b.bg, b.fg)
					})
				}),
				layout.Rigid(layout.Spacer{Height: 32}.Layout),
				// Sign-in card with Google vector logo button
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return th.AccentCard(gtx, 22, th.P.Brand, func(gtx layout.Context) layout.Dimensions {
						return layout.Flex{Axis: layout.Vertical, Alignment: layout.Middle}.Layout(gtx,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								l := material.Subtitle1(th.Mat, "Sign in to continue")
								l.Color = th.P.Text
								l.Font.Weight = font.SemiBold
								l.Alignment = text.Middle
								return l.Layout(gtx)
							}),
							layout.Rigid(layout.Spacer{Height: 4}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								l := material.Caption(th.Mat, "Sync bookmarks, campus hub & live feeds")
								l.Color = th.P.Muted
								l.Alignment = text.Middle
								return l.Layout(gtx)
							}),
							layout.Rigid(layout.Spacer{Height: 18}.Layout),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return s.layoutGoogleButton(gtx, th, busy)
							}),
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								if status == "" {
									return layout.Dimensions{}
								}
								bg, fg := th.P.BrandSoft, th.P.BrandText
								if isErr {
									bg, fg = th.P.DangerSoft, th.P.Danger
								}
								return layout.Inset{Top: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									return th.CardBg(gtx, 12, bg, fg, func(gtx layout.Context) layout.Dimensions {
										l := material.Caption(th.Mat, status)
										l.Color = fg
										l.Alignment = text.Middle
										return l.Layout(gtx)
									})
								})
							}),
						)
					})
				}),
				layout.Rigid(layout.Spacer{Height: 24}.Layout),
				// Landing-page-style feature highlights
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					gtx.Constraints.Min.X = gtx.Constraints.Max.X
					features := []struct {
						icon, tag, title, desc string
					}{
						{"news", "50+ PICKS · 17 SHELVES", "Curated Resource Library", "Hand-reviewed courses, DSA sheets, system design primers & tools scored out of 9."},
						{"library", "BOOKS & TECH LABS", "Engineering Library & Cheat Sheets", "AICTE e-Kumbh books, IIT Virtual Labs, SQLite/Git sandboxes & inline quick snippets."},
						{"sgpa", "CALCULATORS & PYQS", "SGPA, 75% Attendance & Campus Hub", "Universal SGPA, bunk/attend planner, target CGPA & MAKAUT/HIT PYQs."},
						{"research", "FACULTY & DRDO", "Research Desk & Live Hackathons", "IIT/IISc/NIT faculty portals, DRDO labs, 4-phase roadmap & live Devfolio/Unstop events."},
					}
					kids := []layout.FlexChild{
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							l := material.Caption(th.Mat, "WHAT'S INSIDE CAMPUSHIVE")
							l.Color = th.P.Faint
							l.Font.Weight = font.Bold
							return l.Layout(gtx)
						}),
						layout.Rigid(layout.Spacer{Height: 10}.Layout),
					}
					for _, f := range features {
						feat := f
						kids = append(kids,
							layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Start}.Layout(gtx,
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											sz := gtx.Dp(34)
											return layout.Inset{Right: 12}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
												return layout.Stack{Alignment: layout.Center}.Layout(
													layout.Context{Ops: gtx.Ops, Now: gtx.Now, Metric: gtx.Metric, Constraints: layout.Exact(image.Pt(sz, sz))},
													layout.Expanded(func(gtx layout.Context) layout.Dimensions {
														fillBox(gtx, image.Pt(sz, sz), 10, th.P.BrandSoft)
														return layout.Dimensions{Size: image.Pt(sz, sz)}
													}),
													layout.Stacked(func(gtx layout.Context) layout.Dimensions {
														return th.RowIcon(gtx, feat.icon, th.P.BrandText, 18)
													}),
												)
											})
										}),
										layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
											return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													l := material.Label(th.Mat, unit.Sp(10), feat.tag)
													l.Color = th.P.BrandText
													l.Font.Weight = font.SemiBold
													return l.Layout(gtx)
												}),
												layout.Rigid(layout.Spacer{Height: 2}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.H2(gtx, feat.title)
												}),
												layout.Rigid(layout.Spacer{Height: 3}.Layout),
												layout.Rigid(func(gtx layout.Context) layout.Dimensions {
													return th.Caption(gtx, feat.desc)
												}),
											)
										}),
									)
								})
							}),
							layout.Rigid(layout.Spacer{Height: 8}.Layout),
						)
					}
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
				}),
			)
		})
	})

	if !s.showMenu {
		th.ResetMenuAnim()
		return base
	}

	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions { return base }),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return th.ThemeDropdownMenu(gtx, &s.themeBack, s.themeOpts, func(m ThemeMode) {
				s.app.SetTheme(m)
				s.showMenu = false
			}, func() {
				s.showMenu = false
			})
		}),
	)
}

func (s *LoginScreen) layoutGoogleButton(gtx layout.Context, th *Theme, busy bool) layout.Dimensions {
	bg := blendPress(th.P.Surface2, s.googleBtn.Pressed())
	return s.googleBtn.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		gtx.Constraints.Min = image.Point{}
		return layout.Background{}.Layout(gtx,
			func(gtx layout.Context) layout.Dimensions {
				fillBox(gtx, gtx.Constraints.Min, 16, bg)
				strokeBox(gtx, gtx.Constraints.Min, 16, th.P.Line, 1)
				return layout.Dimensions{Size: gtx.Constraints.Min}
			},
			func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Top: 14, Bottom: 14, Left: 28, Right: 28}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.GoogleMark(gtx, 28)
						}),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							if !busy {
								return layout.Dimensions{}
							}
							return layout.Inset{Left: 10}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								return th.Caption(gtx, "...")
							})
						}),
					)
				})
			},
		)
	})
}
