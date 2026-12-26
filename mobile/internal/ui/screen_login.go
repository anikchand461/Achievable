package ui

import (
	"context"
	"fmt"
	"image"
	"sync"

	"campushive/mobile/internal/auth"
	"gioui.org/font"
	"gioui.org/layout"
	"gioui.org/op/clip"
	"gioui.org/op/paint"
	"gioui.org/text"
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
			if err != nil || u == nil {
				s.setStatus(fmt.Sprintf("Sign-in verification failed: %v", err), true)
				return
			}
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

	base := material.List(th.Mat, &s.list).Layout(gtx, 1, func(gtx layout.Context, _ int) layout.Dimensions {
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
				// Ambient glow + CampusHive vector logo
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return layout.Stack{Alignment: layout.Center}.Layout(gtx,
						layout.Expanded(func(gtx layout.Context) layout.Dimensions {
							sz := gtx.Dp(120)
							paint.FillShape(gtx.Ops, th.P.BrandSoft, clip.Ellipse{
								Max: image.Pt(sz, sz),
							}.Op(gtx.Ops))
							return layout.Dimensions{Size: image.Pt(sz, sz)}
						}),
						layout.Stacked(func(gtx layout.Context) layout.Dimensions {
							return th.BrandMark(gtx, 76)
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
				// Compact feature badges
				layout.Rigid(func(gtx layout.Context) layout.Dimensions {
					return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Badge(gtx, "48+ Resources", th.P.BrandSoft, th.P.BrandText)
						}),
						layout.Rigid(layout.Spacer{Width: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Badge(gtx, "HIT PYQs", th.P.SuccessSoft, th.P.Success)
						}),
						layout.Rigid(layout.Spacer{Width: 6}.Layout),
						layout.Rigid(func(gtx layout.Context) layout.Dimensions {
							return th.Badge(gtx, "Hackathons", th.P.WarnSoft, th.P.Warn)
						}),
					)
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
			)
		})
	})

	if !s.showMenu {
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
