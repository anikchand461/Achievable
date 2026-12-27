package ui

import (
	"image"
	"image/color"
	"math"
	"time"

	"gioui.org/f32"
	"gioui.org/font"
	"gioui.org/font/gofont"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/op/clip"
	"gioui.org/op/paint"
	"gioui.org/text"
	"gioui.org/unit"
	"gioui.org/widget"
	"gioui.org/widget/material"
)

type Palette struct {
	Bg          color.NRGBA
	Surface     color.NRGBA
	Surface2    color.NRGBA
	Line        color.NRGBA
	Text        color.NRGBA
	Muted       color.NRGBA
	Faint       color.NRGBA
	Brand       color.NRGBA
	BrandSoft   color.NRGBA
	BrandText   color.NRGBA
	Success     color.NRGBA
	SuccessSoft color.NRGBA
	Warn        color.NRGBA
	WarnSoft    color.NRGBA
	Danger      color.NRGBA
	DangerSoft  color.NRGBA
	Cyan        color.NRGBA
	White       color.NRGBA
}

var DarkPalette = Palette{
	Bg:          color.NRGBA{R: 8, G: 9, B: 10, A: 255},      // Linear canvas #08090a
	Surface:     color.NRGBA{R: 17, G: 18, B: 21, A: 255},    // M3 Surface Container #111215
	Surface2:    color.NRGBA{R: 25, G: 27, B: 32, A: 255},    // M3 Surface Container High #191b20
	Line:        color.NRGBA{R: 46, G: 49, B: 58, A: 255},    // Hairline #2e313a
	Text:        color.NRGBA{R: 247, G: 248, B: 248, A: 255}, // #f7f8f8
	Muted:       color.NRGBA{R: 138, G: 143, B: 152, A: 255}, // #8a8f98
	Faint:       color.NRGBA{R: 92, G: 97, B: 108, A: 255},   // #5c616c
	Brand:       color.NRGBA{R: 94, G: 106, B: 210, A: 255},  // Linear Indigo #5e6ad2
	BrandSoft:   color.NRGBA{R: 94, G: 106, B: 210, A: 36},
	BrandText:   color.NRGBA{R: 135, G: 146, B: 245, A: 255}, // #8792f5
	Success:     color.NRGBA{R: 38, G: 181, B: 125, A: 255},
	SuccessSoft: color.NRGBA{R: 38, G: 181, B: 125, A: 32},
	Warn:        color.NRGBA{R: 229, G: 160, B: 46, A: 255},
	WarnSoft:    color.NRGBA{R: 229, G: 160, B: 46, A: 32},
	Danger:      color.NRGBA{R: 229, G: 72, B: 77, A: 255},
	DangerSoft:  color.NRGBA{R: 229, G: 72, B: 77, A: 32},
	Cyan:        color.NRGBA{R: 56, G: 189, B: 248, A: 255},
	White:       color.NRGBA{R: 255, G: 255, B: 255, A: 255},
}

var LightPalette = Palette{
	Bg:          color.NRGBA{R: 248, G: 248, B: 250, A: 255},
	Surface:     color.NRGBA{R: 255, G: 255, B: 255, A: 255},
	Surface2:    color.NRGBA{R: 241, G: 242, B: 246, A: 255},
	Line:        color.NRGBA{R: 226, G: 228, B: 233, A: 255},
	Text:        color.NRGBA{R: 20, G: 20, B: 24, A: 255},
	Muted:       color.NRGBA{R: 105, G: 108, B: 118, A: 255},
	Faint:       color.NRGBA{R: 155, G: 158, B: 168, A: 255},
	Brand:       color.NRGBA{R: 79, G: 70, B: 229, A: 255},
	BrandSoft:   color.NRGBA{R: 79, G: 70, B: 229, A: 26},
	BrandText:   color.NRGBA{R: 79, G: 70, B: 229, A: 255},
	Success:     color.NRGBA{R: 5, G: 150, B: 105, A: 255},
	SuccessSoft: color.NRGBA{R: 16, G: 185, B: 129, A: 28},
	Warn:        color.NRGBA{R: 217, G: 119, B: 6, A: 255},
	WarnSoft:    color.NRGBA{R: 245, G: 158, B: 11, A: 28},
	Danger:      color.NRGBA{R: 220, G: 38, B: 38, A: 255},
	DangerSoft:  color.NRGBA{R: 239, G: 68, B: 68, A: 28},
	Cyan:        color.NRGBA{R: 8, G: 145, B: 178, A: 255},
	White:       color.NRGBA{R: 255, G: 255, B: 255, A: 255},
}

var AmoledPalette = Palette{
	Bg:          color.NRGBA{R: 0, G: 0, B: 0, A: 255},
	Surface:     color.NRGBA{R: 13, G: 13, B: 18, A: 255},
	Surface2:    color.NRGBA{R: 22, G: 22, B: 30, A: 255},
	Line:        color.NRGBA{R: 36, G: 36, B: 48, A: 255},
	Text:        color.NRGBA{R: 255, G: 255, B: 255, A: 255},
	Muted:       color.NRGBA{R: 160, G: 165, B: 182, A: 255},
	Faint:       color.NRGBA{R: 105, G: 110, B: 126, A: 255},
	Brand:       color.NRGBA{R: 124, G: 58, B: 237, A: 255}, // Electric Violet
	BrandSoft:   color.NRGBA{R: 124, G: 58, B: 237, A: 44},
	BrandText:   color.NRGBA{R: 167, G: 139, B: 250, A: 255},
	Success:     color.NRGBA{R: 52, G: 211, B: 153, A: 255},
	SuccessSoft: color.NRGBA{R: 52, G: 211, B: 153, A: 34},
	Warn:        color.NRGBA{R: 251, G: 191, B: 36, A: 255},
	WarnSoft:    color.NRGBA{R: 251, G: 191, B: 36, A: 34},
	Danger:      color.NRGBA{R: 248, G: 113, B: 113, A: 255},
	DangerSoft:  color.NRGBA{R: 248, G: 113, B: 113, A: 34},
	Cyan:        color.NRGBA{R: 56, G: 189, B: 248, A: 255},
	White:       color.NRGBA{R: 255, G: 255, B: 255, A: 255},
}

var PaperPalette = Palette{
	Bg:          color.NRGBA{R: 250, G: 247, B: 242, A: 255}, // Warm Paper
	Surface:     color.NRGBA{R: 255, G: 253, B: 249, A: 255},
	Surface2:    color.NRGBA{R: 243, G: 238, B: 230, A: 255},
	Line:        color.NRGBA{R: 226, G: 218, B: 207, A: 255},
	Text:        color.NRGBA{R: 28, G: 25, B: 23, A: 255},
	Muted:       color.NRGBA{R: 120, G: 113, B: 108, A: 255},
	Faint:       color.NRGBA{R: 168, G: 162, B: 158, A: 255},
	Brand:       color.NRGBA{R: 217, G: 119, B: 6, A: 255}, // Warm Amber
	BrandSoft:   color.NRGBA{R: 217, G: 119, B: 6, A: 28},
	BrandText:   color.NRGBA{R: 180, G: 83, B: 9, A: 255},
	Success:     color.NRGBA{R: 21, G: 128, B: 61, A: 255},
	SuccessSoft: color.NRGBA{R: 21, G: 128, B: 61, A: 28},
	Warn:        color.NRGBA{R: 194, G: 65, B: 12, A: 255},
	WarnSoft:    color.NRGBA{R: 194, G: 65, B: 12, A: 28},
	Danger:      color.NRGBA{R: 185, G: 28, B: 28, A: 255},
	DangerSoft:  color.NRGBA{R: 185, G: 28, B: 28, A: 28},
	Cyan:        color.NRGBA{R: 14, G: 116, B: 144, A: 255},
	White:       color.NRGBA{R: 255, G: 255, B: 255, A: 255},
}

var EmeraldPalette = Palette{
	Bg:          color.NRGBA{R: 10, G: 15, B: 14, A: 255},
	Surface:     color.NRGBA{R: 16, G: 24, B: 22, A: 255},
	Surface2:    color.NRGBA{R: 23, G: 34, B: 31, A: 255},
	Line:        color.NRGBA{R: 36, G: 54, B: 49, A: 255},
	Text:        color.NRGBA{R: 240, G: 253, B: 249, A: 255},
	Muted:       color.NRGBA{R: 148, G: 175, B: 168, A: 255},
	Faint:       color.NRGBA{R: 98, G: 122, B: 116, A: 255},
	Brand:       color.NRGBA{R: 16, G: 185, B: 129, A: 255}, // Emerald Mint
	BrandSoft:   color.NRGBA{R: 16, G: 185, B: 129, A: 38},
	BrandText:   color.NRGBA{R: 52, G: 211, B: 153, A: 255},
	Success:     color.NRGBA{R: 34, G: 197, B: 94, A: 255},
	SuccessSoft: color.NRGBA{R: 34, G: 197, B: 94, A: 34},
	Warn:        color.NRGBA{R: 250, G: 204, B: 21, A: 255},
	WarnSoft:    color.NRGBA{R: 250, G: 204, B: 21, A: 34},
	Danger:      color.NRGBA{R: 248, G: 113, B: 113, A: 255},
	DangerSoft:  color.NRGBA{R: 248, G: 113, B: 113, A: 34},
	Cyan:        color.NRGBA{R: 45, G: 212, B: 191, A: 255},
	White:       color.NRGBA{R: 255, G: 255, B: 255, A: 255},
}

type ThemeMode struct {
	Preset string
	Dark   bool
	Label  string
}

var ThemeModes = []ThemeMode{
	{Preset: "indigo", Dark: true, Label: "Indigo Dark"},
	{Preset: "indigo", Dark: false, Label: "Indigo Light"},
	{Preset: "amoled", Dark: true, Label: "AMOLED"},
	{Preset: "paper", Dark: false, Label: "Warm Paper"},
	{Preset: "emerald", Dark: true, Label: "Emerald"},
}

type Theme struct {
	Mat      *material.Theme
	P        Palette
	Preset   string
	Dark     bool
	OnScroll func(delta int)
}

func NewTheme(dark bool) *Theme {
	return NewThemeFromPreset("indigo", dark)
}

func NewThemeFromPreset(preset string, dark bool) *Theme {
	th := material.NewTheme()
	th.Shaper = text.NewShaper(text.WithCollection(gofont.Collection()))
	var p Palette
	switch preset {
	case "amoled":
		p = AmoledPalette
		dark = true
	case "paper":
		p = PaperPalette
		dark = false
	case "emerald":
		p = EmeraldPalette
		dark = true
	default:
		preset = "indigo"
		if dark {
			p = DarkPalette
		} else {
			p = LightPalette
		}
	}
	th.Palette = material.Palette{
		Bg:         p.Bg,
		Fg:         p.Text,
		ContrastBg: p.Brand,
		ContrastFg: p.White,
	}
	return &Theme{Mat: th, P: p, Preset: preset, Dark: dark}
}

func (t *Theme) Label() string {
	for _, m := range ThemeModes {
		if m.Preset == t.Preset && m.Dark == t.Dark {
			return m.Label
		}
	}
	return "Theme"
}

func NextThemeMode(preset string, dark bool) ThemeMode {
	for i, m := range ThemeModes {
		if m.Preset == preset && m.Dark == dark {
			return ThemeModes[(i+1)%len(ThemeModes)]
		}
	}
	return ThemeModes[0]
}

func clampRadius(gtx layout.Context, size image.Point, radius unit.Dp) int {
	r := gtx.Dp(radius)
	if size.X <= 0 || size.Y <= 0 || r <= 0 {
		return 0
	}
	maxR := size.X / 2
	if size.Y/2 < maxR {
		maxR = size.Y / 2
	}
	if r > maxR {
		r = maxR
	}
	return r
}

func fillBox(gtx layout.Context, size image.Point, radius unit.Dp, bg color.NRGBA) {
	if size.X <= 0 || size.Y <= 0 {
		return
	}
	r := clampRadius(gtx, size, radius)
	rr := clip.UniformRRect(image.Rectangle{Max: size}, r)
	defer rr.Push(gtx.Ops).Pop()
	paint.ColorOp{Color: bg}.Add(gtx.Ops)
	paint.PaintOp{}.Add(gtx.Ops)
}

func strokeBox(gtx layout.Context, size image.Point, radius unit.Dp, border color.NRGBA, width unit.Dp) {
	if size.X <= 0 || size.Y <= 0 || border.A == 0 {
		return
	}
	r := clampRadius(gtx, size, radius)
	w := float32(gtx.Dp(width))
	if w < 1 {
		w = 1
	}
	rr := clip.UniformRRect(image.Rectangle{Max: size}, r)
	paint.FillShape(gtx.Ops, border, clip.Stroke{Path: rr.Path(gtx.Ops), Width: w}.Op())
}

func blendPress(c color.NRGBA, pressed bool) color.NRGBA {
	if !pressed {
		return c
	}
	if c.R > 20 {
		c.R -= 12
	}
	if c.G > 20 {
		c.G -= 12
	}
	if c.B > 20 {
		c.B -= 12
	}
	return c
}

func hairlineBorder(c color.NRGBA) color.NRGBA {
	c.A = 46 // ~18% alpha hairline
	return c
}

// Card draws a full-width rounded surface card with a crisp 1dp hairline border.
func (t *Theme) Card(gtx layout.Context, pad unit.Dp, w layout.Widget) layout.Dimensions {
	return t.CardBg(gtx, pad, t.P.Surface, hairlineBorder(t.P.Line), w)
}

func (t *Theme) CardBg(gtx layout.Context, pad unit.Dp, bg, border color.NRGBA, w layout.Widget) layout.Dimensions {
	gtx.Constraints.Min.X = gtx.Constraints.Max.X
	return layout.Background{}.Layout(gtx,
		func(gtx layout.Context) layout.Dimensions {
			fillBox(gtx, gtx.Constraints.Min, 16, bg)
			strokeBox(gtx, gtx.Constraints.Min, 16, border, 1)
			return layout.Dimensions{Size: gtx.Constraints.Min}
		},
		func(gtx layout.Context) layout.Dimensions {
			return layout.UniformInset(pad).Layout(gtx, w)
		},
	)
}

// AccentCard draws a Material 3 tonal surface card with a crisp 1dp hairline border.
func (t *Theme) AccentCard(gtx layout.Context, pad unit.Dp, accent color.NRGBA, w layout.Widget) layout.Dimensions {
	_ = accent
	return t.Card(gtx, pad, w)
}

// GroupedSection renders an iOS-style grouped inset card container with 1dp inset hairline dividers between rows.
func (t *Theme) GroupedSection(gtx layout.Context, title string, rows []layout.Widget) layout.Dimensions {
	return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			if title == "" {
				return layout.Dimensions{}
			}
			return layout.Inset{Left: 6, Bottom: 6}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				l := material.Label(t.Mat, unit.Sp(11), title)
				l.Color = t.P.Faint
				l.Font.Weight = font.SemiBold
				return l.Layout(gtx)
			})
		}),
		layout.Rigid(func(gtx layout.Context) layout.Dimensions {
			gtx.Constraints.Min.X = gtx.Constraints.Max.X
			return layout.Background{}.Layout(gtx,
				func(gtx layout.Context) layout.Dimensions {
					fillBox(gtx, gtx.Constraints.Min, 16, t.P.Surface)
					strokeBox(gtx, gtx.Constraints.Min, 16, hairlineBorder(t.P.Line), 1)
					return layout.Dimensions{Size: gtx.Constraints.Min}
				},
				func(gtx layout.Context) layout.Dimensions {
					kids := make([]layout.FlexChild, 0, len(rows)*2)
					for i, rw := range rows {
						row := rw
						kids = append(kids, layout.Rigid(row))
						if i < len(rows)-1 {
							kids = append(kids, layout.Rigid(func(gtx layout.Context) layout.Dimensions {
								return layout.Inset{Left: 46}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
									sz := image.Pt(gtx.Constraints.Max.X, gtx.Dp(1))
									paint.FillShape(gtx.Ops, hairlineBorder(t.P.Line), clip.Rect{Max: sz}.Op())
									return layout.Dimensions{Size: sz}
								})
							}))
						}
					}
					return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
				},
			)
		}),
	)
}

// ShimmerCard draws an animated loading skeleton card.
func (t *Theme) ShimmerCard(gtx layout.Context) layout.Dimensions {
	gtx.Execute(op.InvalidateCmd{At: gtx.Now.Add(40 * time.Millisecond)})
	phase := 0.5 + 0.5*math.Sin(float64(gtx.Now.UnixMilli())/260.0)
	c := t.P.Surface2
	delta := uint8(14 * phase)
	c.R += delta
	c.G += delta
	c.B += delta
	return t.Card(gtx, 16, func(gtx layout.Context) layout.Dimensions {
		w := gtx.Constraints.Max.X
		return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				sz := image.Pt(w/3, gtx.Dp(14))
				fillBox(gtx, sz, 7, c)
				return layout.Dimensions{Size: sz}
			}),
			layout.Rigid(layout.Spacer{Height: 10}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				sz := image.Pt(w*3/4, gtx.Dp(18))
				fillBox(gtx, sz, 9, c)
				return layout.Dimensions{Size: sz}
			}),
			layout.Rigid(layout.Spacer{Height: 8}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				sz := image.Pt(w, gtx.Dp(12))
				fillBox(gtx, sz, 6, c)
				return layout.Dimensions{Size: sz}
			}),
		)
	})
}

func (t *Theme) PrimaryBtn(gtx layout.Context, clk *widget.Clickable, label string) layout.Dimensions {
	return t.SolidBtn(gtx, clk, label, t.P.Brand, t.P.White)
}

func (t *Theme) SecondaryBtn(gtx layout.Context, clk *widget.Clickable, label string) layout.Dimensions {
	return t.OutlinedBtn(gtx, clk, label, t.P.Surface2, t.P.Text, t.P.Line)
}

func (t *Theme) DangerBtn(gtx layout.Context, clk *widget.Clickable, label string) layout.Dimensions {
	return t.SolidBtn(gtx, clk, label, t.P.DangerSoft, t.P.Danger)
}

func (t *Theme) DisabledBtn(gtx layout.Context, label string) layout.Dimensions {
	gtx.Constraints.Min.X = gtx.Constraints.Max.X
	return layout.Background{}.Layout(gtx,
		func(gtx layout.Context) layout.Dimensions {
			fillBox(gtx, gtx.Constraints.Min, 12, t.P.Surface2)
			strokeBox(gtx, gtx.Constraints.Min, 12, hairlineBorder(t.P.Line), 1)
			return layout.Dimensions{Size: gtx.Constraints.Min}
		},
		func(gtx layout.Context) layout.Dimensions {
			return layout.Inset{Top: 13, Bottom: 13, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				lbl := material.Body2(t.Mat, label)
				lbl.Color = t.P.Faint
				lbl.TextSize = unit.Sp(13)
				lbl.Font.Weight = font.SemiBold
				lbl.Alignment = text.Middle
				return lbl.Layout(gtx)
			})
		},
	)
}

func (t *Theme) SolidBtn(gtx layout.Context, clk *widget.Clickable, label string, bg, fg color.NRGBA) layout.Dimensions {
	bg = blendPress(bg, clk.Pressed())
	return clk.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		return layout.Background{}.Layout(gtx,
			func(gtx layout.Context) layout.Dimensions {
				fillBox(gtx, gtx.Constraints.Min, 12, bg)
				return layout.Dimensions{Size: gtx.Constraints.Min}
			},
			func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Top: 11, Bottom: 11, Left: 16, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					lbl := material.Body2(t.Mat, label)
					lbl.Color = fg
					lbl.TextSize = unit.Sp(13)
					lbl.Font.Weight = font.SemiBold
					lbl.Alignment = text.Middle
					return lbl.Layout(gtx)
				})
			},
		)
	})
}

func (t *Theme) OutlinedBtn(gtx layout.Context, clk *widget.Clickable, label string, bg, fg, border color.NRGBA) layout.Dimensions {
	bg = blendPress(bg, clk.Pressed())
	return clk.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		return layout.Background{}.Layout(gtx,
			func(gtx layout.Context) layout.Dimensions {
				fillBox(gtx, gtx.Constraints.Min, 12, bg)
				strokeBox(gtx, gtx.Constraints.Min, 12, border, 1)
				return layout.Dimensions{Size: gtx.Constraints.Min}
			},
			func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Top: 10, Bottom: 10, Left: 14, Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					lbl := material.Body2(t.Mat, label)
					lbl.Color = fg
					lbl.TextSize = unit.Sp(13)
					lbl.Font.Weight = font.Medium
					lbl.Alignment = text.Middle
					return lbl.Layout(gtx)
				})
			},
		)
	})
}

// Chip renders a selectable filter pill with safe clamped corners.
func (t *Theme) Chip(gtx layout.Context, clk *widget.Clickable, label string, active bool) layout.Dimensions {
	bg := t.P.Surface2
	fg := t.P.Muted
	border := t.P.Line
	if active {
		bg = t.P.BrandSoft
		fg = t.P.BrandText
		border = t.P.Brand
	}
	bg = blendPress(bg, clk.Pressed())
	return clk.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		gtx.Constraints.Min = image.Point{}
		return layout.Background{}.Layout(gtx,
			func(gtx layout.Context) layout.Dimensions {
				fillBox(gtx, gtx.Constraints.Min, 20, bg)
				strokeBox(gtx, gtx.Constraints.Min, 20, border, 1)
				return layout.Dimensions{Size: gtx.Constraints.Min}
			},
			func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Top: 7, Bottom: 7, Left: 13, Right: 13}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					lbl := material.Caption(t.Mat, label)
					lbl.Color = fg
					lbl.Font.Weight = font.SemiBold
					return lbl.Layout(gtx)
				})
			},
		)
	})
}

// Badge renders a compact non-stretching status pill.
func (t *Theme) Badge(gtx layout.Context, label string, bg, fg color.NRGBA) layout.Dimensions {
	gtx.Constraints.Min = image.Point{}
	return layout.Background{}.Layout(gtx,
		func(gtx layout.Context) layout.Dimensions {
			fillBox(gtx, gtx.Constraints.Min, 14, bg)
			return layout.Dimensions{Size: gtx.Constraints.Min}
		},
		func(gtx layout.Context) layout.Dimensions {
			return layout.Inset{Top: 4, Bottom: 4, Left: 10, Right: 10}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				lbl := material.Caption(t.Mat, label)
				lbl.Color = fg
				lbl.Font.Weight = font.SemiBold
				return lbl.Layout(gtx)
			})
		},
	)
}

// InputBox renders a full-width styled text input with a focus-aware border.
func (t *Theme) InputBox(gtx layout.Context, ed *widget.Editor, hint string) layout.Dimensions {
	gtx.Constraints.Min.X = gtx.Constraints.Max.X
	border := hairlineBorder(t.P.Line)
	borderW := unit.Dp(1)
	if gtx.Focused(ed) {
		border = t.P.Brand
		borderW = unit.Dp(1.5)
	}
	return layout.Background{}.Layout(gtx,
		func(gtx layout.Context) layout.Dimensions {
			fillBox(gtx, gtx.Constraints.Min, 12, t.P.Surface2)
			strokeBox(gtx, gtx.Constraints.Min, 12, border, borderW)
			return layout.Dimensions{Size: gtx.Constraints.Min}
		},
		func(gtx layout.Context) layout.Dimensions {
			return layout.Inset{Top: 12, Bottom: 12, Left: 14, Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				e := material.Editor(t.Mat, ed, hint)
				e.Color = t.P.Text
				e.HintColor = t.P.Faint
				e.TextSize = unit.Sp(14)
				return e.Layout(gtx)
			})
		},
	)
}

// HList renders a horizontal chip/tab strip without a visible scrollbar.
func (t *Theme) HList(gtx layout.Context, l *widget.List, count int, elem layout.ListElement) layout.Dimensions {
	ls := material.List(t.Mat, l)
	ls.AnchorStrategy = material.Overlay
	ls.ScrollbarStyle.Track.Color = color.NRGBA{}
	ls.ScrollbarStyle.Indicator.Color = color.NRGBA{}
	ls.ScrollbarStyle.Indicator.MinorWidth = 0
	return ls.Layout(gtx, count, elem)
}

// List renders a vertical list with a thin, subtle 3.5dp overlay scrollbar.
func (t *Theme) List(gtx layout.Context, l *widget.List, count int, elem layout.ListElement) layout.Dimensions {
	ls := material.List(t.Mat, l)
	ls.AnchorStrategy = material.Overlay
	ls.ScrollbarStyle.Track.Color = color.NRGBA{}
	indCol := t.P.Faint
	indCol.A = 75
	ls.ScrollbarStyle.Indicator.Color = indCol
	ls.ScrollbarStyle.Indicator.MinorWidth = unit.Dp(3.5)
	ls.ScrollbarStyle.Indicator.CornerRadius = unit.Dp(2)
	ls.ScrollbarStyle.Indicator.HoverColor = t.P.Muted
	prevFirst, prevOff := l.Position.First, l.Position.Offset
	dims := ls.Layout(gtx, count, elem)
	if t.OnScroll != nil {
		if l.Position.First == 0 && l.Position.Offset <= 4 {
			t.OnScroll(-100)
		} else if l.Position.First > prevFirst {
			t.OnScroll(24)
		} else if l.Position.First < prevFirst {
			t.OnScroll(-24)
		} else if d := l.Position.Offset - prevOff; d != 0 {
			t.OnScroll(d)
		}
	}
	return dims
}

// ChevronRight draws a crisp vector right-facing chevron.
func (t *Theme) ChevronRight(gtx layout.Context, c color.NRGBA, dp unit.Dp) layout.Dimensions {
	sz := gtx.Dp(dp)
	s := float32(sz) / 24.0
	var p clip.Path
	p.Begin(gtx.Ops)
	p.MoveTo(f32.Pt(9*s, 6*s))
	p.LineTo(f32.Pt(15*s, 12*s))
	p.LineTo(f32.Pt(9*s, 18*s))
	paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: 2.0 * s}.Op())
	return layout.Dimensions{Size: image.Pt(sz, sz)}
}

// BackArrow draws a crisp vector left-facing back chevron.
func (t *Theme) BackArrow(gtx layout.Context, c color.NRGBA, dp unit.Dp) layout.Dimensions {
	sz := gtx.Dp(dp)
	s := float32(sz) / 24.0
	var p clip.Path
	p.Begin(gtx.Ops)
	p.MoveTo(f32.Pt(15*s, 6*s))
	p.LineTo(f32.Pt(9*s, 12*s))
	p.LineTo(f32.Pt(15*s, 18*s))
	paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: 2.2 * s}.Op())
	return layout.Dimensions{Size: image.Pt(sz, sz)}
}

// RowIcon draws a minimal vector icon for list rows.
func (t *Theme) RowIcon(gtx layout.Context, kind string, c color.NRGBA, dp unit.Dp) layout.Dimensions {
	sz := gtx.Dp(dp)
	s := float32(sz) / 24.0
	sw := 1.8 * s
	switch kind {
	case "news":
		strokeBox(gtx, image.Pt(sz-gtx.Dp(4), sz-gtx.Dp(4)), 4, c, 1.5)
	case "week":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(12*s, 4*s))
		p.LineTo(f32.Pt(14.5*s, 9.5*s))
		p.LineTo(f32.Pt(20*s, 12*s))
		p.LineTo(f32.Pt(14.5*s, 14.5*s))
		p.LineTo(f32.Pt(12*s, 20*s))
		p.LineTo(f32.Pt(9.5*s, 14.5*s))
		p.LineTo(f32.Pt(4*s, 12*s))
		p.LineTo(f32.Pt(9.5*s, 9.5*s))
		p.Close()
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "saved":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(6*s, 4*s))
		p.LineTo(f32.Pt(18*s, 4*s))
		p.LineTo(f32.Pt(18*s, 20*s))
		p.LineTo(f32.Pt(12*s, 15.5*s))
		p.LineTo(f32.Pt(6*s, 20*s))
		p.Close()
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "submit":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(12*s, 5*s))
		p.LineTo(f32.Pt(12*s, 19*s))
		p.MoveTo(f32.Pt(5*s, 12*s))
		p.LineTo(f32.Pt(19*s, 12*s))
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "oss":
		r := int(math.Round(float64(7 * s)))
		cx, cy := sz/2, sz/2
		paint.FillShape(gtx.Ops, c, clip.Stroke{
			Path:  clip.Ellipse{Min: image.Pt(cx-r, cy-r), Max: image.Pt(cx+r, cy+r)}.Path(gtx.Ops),
			Width: sw,
		}.Op())
	case "deals":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(4*s, 12*s))
		p.LineTo(f32.Pt(12*s, 4*s))
		p.LineTo(f32.Pt(20*s, 4*s))
		p.LineTo(f32.Pt(20*s, 12*s))
		p.LineTo(f32.Pt(12*s, 20*s))
		p.Close()
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "admin":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(12*s, 3*s))
		p.LineTo(f32.Pt(19*s, 6*s))
		p.LineTo(f32.Pt(19*s, 12*s))
		p.LineTo(f32.Pt(12*s, 20*s))
		p.LineTo(f32.Pt(5*s, 12*s))
		p.LineTo(f32.Pt(5*s, 6*s))
		p.Close()
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "research":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(9*s, 4*s))
		p.LineTo(f32.Pt(15*s, 4*s))
		p.MoveTo(f32.Pt(10*s, 4*s))
		p.LineTo(f32.Pt(10*s, 10*s))
		p.LineTo(f32.Pt(6*s, 18*s))
		p.LineTo(f32.Pt(18*s, 18*s))
		p.LineTo(f32.Pt(14*s, 10*s))
		p.LineTo(f32.Pt(14*s, 4*s))
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "sgpa":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(6*s, 4*s))
		p.LineTo(f32.Pt(18*s, 4*s))
		p.LineTo(f32.Pt(18*s, 20*s))
		p.LineTo(f32.Pt(6*s, 20*s))
		p.Close()
		p.MoveTo(f32.Pt(9*s, 8*s))
		p.LineTo(f32.Pt(15*s, 8*s))
		p.MoveTo(f32.Pt(9*s, 13*s))
		p.LineTo(f32.Pt(11*s, 13*s))
		p.MoveTo(f32.Pt(13*s, 13*s))
		p.LineTo(f32.Pt(15*s, 13*s))
		p.MoveTo(f32.Pt(9*s, 16.5*s))
		p.LineTo(f32.Pt(15*s, 16.5*s))
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "library", "cheatsheets":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(4*s, 5*s))
		p.LineTo(f32.Pt(12*s, 7*s))
		p.LineTo(f32.Pt(20*s, 5*s))
		p.LineTo(f32.Pt(20*s, 18*s))
		p.LineTo(f32.Pt(12*s, 20*s))
		p.LineTo(f32.Pt(4*s, 18*s))
		p.Close()
		p.MoveTo(f32.Pt(12*s, 7*s))
		p.LineTo(f32.Pt(12*s, 20*s))
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "timer":
		r := int(math.Round(float64(8 * s)))
		cx, cy := sz/2, sz/2
		paint.FillShape(gtx.Ops, c, clip.Stroke{
			Path:  clip.Ellipse{Min: image.Pt(cx-r, cy-r), Max: image.Pt(cx+r, cy+r)}.Path(gtx.Ops),
			Width: sw,
		}.Op())
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(12*s, 8*s))
		p.LineTo(f32.Pt(12*s, 12*s))
		p.LineTo(f32.Pt(15.5*s, 14*s))
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "fun":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(5*s, 9*s))
		p.LineTo(f32.Pt(19*s, 9*s))
		p.LineTo(f32.Pt(20*s, 16*s))
		p.LineTo(f32.Pt(16*s, 16*s))
		p.LineTo(f32.Pt(14.5*s, 13.5*s))
		p.LineTo(f32.Pt(9.5*s, 13.5*s))
		p.LineTo(f32.Pt(8*s, 16*s))
		p.LineTo(f32.Pt(4*s, 16*s))
		p.Close()
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "hacks":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(13*s, 3*s))
		p.LineTo(f32.Pt(6*s, 13*s))
		p.LineTo(f32.Pt(12*s, 13*s))
		p.LineTo(f32.Pt(11*s, 21*s))
		p.LineTo(f32.Pt(18*s, 11*s))
		p.LineTo(f32.Pt(12*s, 11*s))
		p.Close()
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "logout":
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(10*s, 5*s))
		p.LineTo(f32.Pt(5*s, 5*s))
		p.LineTo(f32.Pt(5*s, 19*s))
		p.LineTo(f32.Pt(10*s, 19*s))
		p.MoveTo(f32.Pt(11*s, 12*s))
		p.LineTo(f32.Pt(19*s, 12*s))
		p.MoveTo(f32.Pt(16*s, 8.5*s))
		p.LineTo(f32.Pt(19.5*s, 12*s))
		p.LineTo(f32.Pt(16*s, 15.5*s))
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	default: // about / info
		r := int(math.Round(float64(8 * s)))
		cx, cy := sz/2, sz/2
		paint.FillShape(gtx.Ops, c, clip.Stroke{
			Path:  clip.Ellipse{Min: image.Pt(cx-r, cy-r), Max: image.Pt(cx+r, cy+r)}.Path(gtx.Ops),
			Width: sw,
		}.Op())
	}
	return layout.Dimensions{Size: image.Pt(sz, sz)}
}

// ProgressBar draws a horizontal progress bar [0..1].
func (t *Theme) ProgressBar(gtx layout.Context, frac float32) layout.Dimensions {
	if frac < 0 {
		frac = 0
	}
	if frac > 1 {
		frac = 1
	}
	h := gtx.Dp(8)
	w := gtx.Constraints.Max.X
	fillBox(gtx, image.Pt(w, h), 4, t.P.Surface2)
	fw := int(float32(w) * frac)
	if fw > 0 {
		fillBox(gtx, image.Pt(fw, h), 4, t.P.Brand)
	}
	return layout.Dimensions{Size: image.Pt(w, h)}
}

// CircularGauge draws a smooth circular progress ring [0..1] with centered text.
func (t *Theme) CircularGauge(gtx layout.Context, frac float32, dp unit.Dp, fg color.NRGBA, centerLabel string) layout.Dimensions {
	if frac < 0 {
		frac = 0
	}
	if frac > 1 {
		frac = 1
	}
	sz := gtx.Dp(dp)
	cx, cy := float32(sz)/2, float32(sz)/2
	rad := float32(sz)/2 - float32(gtx.Dp(5))
	sw := float32(gtx.Dp(5))

	drawArc := func(startDeg, sweepDeg float64, c color.NRGBA) {
		if sweepDeg <= 0 {
			return
		}
		var p clip.Path
		p.Begin(gtx.Ops)
		steps := 36
		for i := 0; i <= steps; i++ {
			ang := (startDeg + sweepDeg*float64(i)/float64(steps)) * math.Pi / 180.0
			pt := f32.Pt(cx+rad*float32(math.Cos(ang)), cy+rad*float32(math.Sin(ang)))
			if i == 0 {
				p.MoveTo(pt)
			} else {
				p.LineTo(pt)
			}
		}
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	}

	drawArc(-90, 360, t.P.Surface2)
	drawArc(-90, float64(360*frac), fg)

	gtx.Constraints = layout.Exact(image.Pt(sz, sz))
	return layout.Stack{Alignment: layout.Center}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return layout.Dimensions{Size: image.Pt(sz, sz)}
		}),
		layout.Stacked(func(gtx layout.Context) layout.Dimensions {
			l := material.Caption(t.Mat, centerLabel)
			l.Color = t.P.Text
			l.Font.Weight = font.Bold
			return l.Layout(gtx)
		}),
	)
}

// NavIcon draws crisp vector icons for the bottom navigation bar.
func (t *Theme) NavIcon(gtx layout.Context, idx int, c color.NRGBA, dp unit.Dp) layout.Dimensions {
	sz := gtx.Dp(dp)
	s := float32(sz) / 24.0
	sw := 1.9 * s

	switch idx {
	case 0: // Explore (compass)
		r := int(math.Round(float64(8.5 * s)))
		cx, cy := sz/2, sz/2
		paint.FillShape(gtx.Ops, c, clip.Stroke{
			Path:  clip.Ellipse{Min: image.Pt(cx-r, cy-r), Max: image.Pt(cx+r, cy+r)}.Path(gtx.Ops),
			Width: sw,
		}.Op())
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(15*s, 9*s))
		p.LineTo(f32.Pt(13*s, 13*s))
		p.LineTo(f32.Pt(9*s, 15*s))
		p.LineTo(f32.Pt(11*s, 11*s))
		p.Close()
		paint.FillShape(gtx.Ops, c, clip.Outline{Path: p.End()}.Op())
	case 1: // Paths (route)
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(5*s, 18*s))
		p.LineTo(f32.Pt(10*s, 10*s))
		p.LineTo(f32.Pt(15*s, 14*s))
		p.LineTo(f32.Pt(19*s, 6*s))
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case 2: // Search (magnifying glass)
		r := int(math.Round(float64(6.5 * s)))
		cx := int(math.Round(float64(10.5 * s)))
		cy := int(math.Round(float64(10.5 * s)))
		paint.FillShape(gtx.Ops, c, clip.Stroke{
			Path:  clip.Ellipse{Min: image.Pt(cx-r, cy-r), Max: image.Pt(cx+r, cy+r)}.Path(gtx.Ops),
			Width: sw,
		}.Op())
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(15.2*s, 15.2*s))
		p.LineTo(f32.Pt(20*s, 20*s))
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case 3: // Campus (graduation cap)
		var p clip.Path
		p.Begin(gtx.Ops)
		p.MoveTo(f32.Pt(12*s, 5*s))
		p.LineTo(f32.Pt(21*s, 9.5*s))
		p.LineTo(f32.Pt(12*s, 14*s))
		p.LineTo(f32.Pt(3*s, 9.5*s))
		p.Close()
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
		var base clip.Path
		base.Begin(gtx.Ops)
		base.MoveTo(f32.Pt(7*s, 12.5*s))
		base.LineTo(f32.Pt(7*s, 17*s))
		base.LineTo(f32.Pt(12*s, 19.5*s))
		base.LineTo(f32.Pt(17*s, 17*s))
		base.LineTo(f32.Pt(17*s, 12.5*s))
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: base.End(), Width: sw}.Op())
	default: // More (2x2 grid)
		box := int(math.Round(float64(6.5 * s)))
		for _, pt := range []image.Point{
			{int(4.5 * s), int(4.5 * s)},
			{int(13 * s), int(4.5 * s)},
			{int(4.5 * s), int(13 * s)},
			{int(13 * s), int(13 * s)},
		} {
			off := op.Offset(pt).Push(gtx.Ops)
			strokeBox(gtx, image.Pt(box, box), 2, c, 1.5)
			off.Pop()
		}
	}
	return layout.Dimensions{Size: image.Pt(sz, sz)}
}

// BottomSheet renders a Material-style dimmed overlay with a bottom-anchored sheet.
func (t *Theme) BottomSheet(gtx layout.Context, title string, closeClk *widget.Clickable, body layout.Widget) layout.Dimensions {
	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			fillBox(gtx, gtx.Constraints.Max, 0, color.NRGBA{A: 150})
			return layout.Dimensions{Size: gtx.Constraints.Max}
		}),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			gtx.Constraints.Min = gtx.Constraints.Max
			return layout.S.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				gtx.Constraints.Min.X = gtx.Constraints.Max.X
				return layout.Background{}.Layout(gtx,
					func(gtx layout.Context) layout.Dimensions {
						fillBox(gtx, gtx.Constraints.Min, 22, t.P.Surface)
						strokeBox(gtx, gtx.Constraints.Min, 22, t.P.Line, 1)
						return layout.Dimensions{Size: gtx.Constraints.Min}
					},
					func(gtx layout.Context) layout.Dimensions {
						return layout.Inset{Top: 12, Bottom: 24, Left: 18, Right: 18}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
							return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return layout.Center.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
										sz := image.Pt(gtx.Dp(40), gtx.Dp(4))
										fillBox(gtx, sz, 2, t.P.Line)
										return layout.Dimensions{Size: sz}
									})
								}),
								layout.Rigid(layout.Spacer{Height: 12}.Layout),
								layout.Rigid(func(gtx layout.Context) layout.Dimensions {
									return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
										layout.Flexed(1, func(gtx layout.Context) layout.Dimensions {
											return t.H2(gtx, title)
										}),
										layout.Rigid(func(gtx layout.Context) layout.Dimensions {
											return t.SecondaryBtn(gtx, closeClk, "Done")
										}),
									)
								}),
								layout.Rigid(layout.Spacer{Height: 12}.Layout),
								layout.Rigid(body),
							)
						})
					},
				)
			})
		}),
	)
}

// ThemeDropdownMenu renders a floating dropdown menu of all ThemeModes aligned to the top-right,
// with a transparent backdrop to dismiss on outside tap.
func (t *Theme) ThemeDropdownMenu(gtx layout.Context, backdrop *widget.Clickable, btns []widget.Clickable, onSelect func(ThemeMode), onDismiss func()) layout.Dimensions {
	if backdrop.Clicked(gtx) {
		onDismiss()
	}
	for i, m := range ThemeModes {
		if btns[i].Clicked(gtx) {
			onSelect(m)
		}
	}
	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			return backdrop.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Dimensions{Size: gtx.Constraints.Max}
			})
		}),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			gtx.Constraints.Min = gtx.Constraints.Max
			return layout.NE.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Top: 54, Right: 16}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					gtx.Constraints.Max.X = gtx.Dp(190)
					gtx.Constraints.Min.X = gtx.Dp(176)
					return layout.Background{}.Layout(gtx,
						func(gtx layout.Context) layout.Dimensions {
							fillBox(gtx, gtx.Constraints.Min, 14, t.P.Surface)
							strokeBox(gtx, gtx.Constraints.Min, 14, t.P.Line, 1)
							return layout.Dimensions{Size: gtx.Constraints.Min}
						},
						func(gtx layout.Context) layout.Dimensions {
							return layout.UniformInset(6).Layout(gtx, func(gtx layout.Context) layout.Dimensions {
								kids := make([]layout.FlexChild, len(ThemeModes))
								for i, m := range ThemeModes {
									idx := i
									mode := m
									active := t.Preset == mode.Preset && t.Dark == mode.Dark
									kids[idx] = layout.Rigid(func(gtx layout.Context) layout.Dimensions {
										return btns[idx].Layout(gtx, func(gtx layout.Context) layout.Dimensions {
											bg := t.P.Surface
											fg := t.P.Text
											if active {
												bg = t.P.BrandSoft
												fg = t.P.BrandText
											} else if btns[idx].Pressed() {
												bg = t.P.Surface2
											}
											gtx.Constraints.Min.X = gtx.Constraints.Max.X
											return layout.Background{}.Layout(gtx,
												func(gtx layout.Context) layout.Dimensions {
													fillBox(gtx, gtx.Constraints.Min, 10, bg)
													return layout.Dimensions{Size: gtx.Constraints.Min}
												},
												func(gtx layout.Context) layout.Dimensions {
													return layout.Inset{Top: 9, Bottom: 9, Left: 10, Right: 10}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
														lbl := material.Body2(t.Mat, mode.Label)
														lbl.Color = fg
														if active {
															lbl.Font.Weight = font.SemiBold
														}
														return lbl.Layout(gtx)
													})
												},
											)
										})
									})
								}
								return layout.Flex{Axis: layout.Vertical}.Layout(gtx, kids...)
							})
						},
					)
				})
			})
		}),
	)
}

// FlowWrap lays out items left-to-right and wraps cleanly to the next line
// whenever an item would exceed the available width.
func (t *Theme) FlowWrap(gtx layout.Context, hGap, vGap unit.Dp, count int, elem func(gtx layout.Context, i int) layout.Dimensions) layout.Dimensions {
	if count == 0 {
		return layout.Dimensions{}
	}
	maxW := gtx.Constraints.Max.X
	hg := gtx.Dp(hGap)
	vg := gtx.Dp(vGap)

	type placed struct {
		call op.CallOp
		x, y int
	}
	items := make([]placed, 0, count)
	x, y, rowH := 0, 0, 0

	for i := 0; i < count; i++ {
		cgtx := gtx
		cgtx.Constraints.Min = image.Point{}
		cgtx.Constraints.Max.X = maxW

		m := op.Record(gtx.Ops)
		dims := elem(cgtx, i)
		call := m.Stop()

		if x > 0 && x+dims.Size.X > maxW {
			x = 0
			y += rowH + vg
			rowH = 0
		}
		items = append(items, placed{call: call, x: x, y: y})
		x += dims.Size.X + hg
		if dims.Size.Y > rowH {
			rowH = dims.Size.Y
		}
	}

	for _, it := range items {
		tr := op.Offset(image.Pt(it.x, it.y)).Push(gtx.Ops)
		it.call.Add(gtx.Ops)
		tr.Pop()
	}
	return layout.Dimensions{Size: image.Pt(maxW, y+rowH)}
}

func (t *Theme) H1(gtx layout.Context, s string) layout.Dimensions {
	l := material.Label(t.Mat, unit.Sp(20), s)
	l.Color = t.P.Text
	l.Font.Weight = font.Bold
	l.LineHeight = unit.Sp(26)
	return l.Layout(gtx)
}

func (t *Theme) H2(gtx layout.Context, s string) layout.Dimensions {
	l := material.Label(t.Mat, unit.Sp(16), s)
	l.Color = t.P.Text
	l.Font.Weight = font.SemiBold
	l.LineHeight = unit.Sp(22)
	return l.Layout(gtx)
}

func (t *Theme) Body(gtx layout.Context, s string) layout.Dimensions {
	l := material.Label(t.Mat, unit.Sp(13.5), s)
	l.Color = t.P.Text
	l.LineHeight = unit.Sp(19)
	return l.Layout(gtx)
}

func (t *Theme) Muted(gtx layout.Context, s string) layout.Dimensions {
	l := material.Label(t.Mat, unit.Sp(13), s)
	l.Color = t.P.Muted
	l.LineHeight = unit.Sp(18)
	return l.Layout(gtx)
}

func (t *Theme) Caption(gtx layout.Context, s string) layout.Dimensions {
	l := material.Label(t.Mat, unit.Sp(11.5), s)
	l.Color = t.P.Muted
	l.LineHeight = unit.Sp(16)
	return l.Layout(gtx)
}

func easeOutCubic(t float32) float32 {
	if t <= 0 {
		return 0
	}
	if t >= 1 {
		return 1
	}
	u := 1 - t
	return 1 - u*u*u
}

// BrandMark draws the CampusHive hexagonal indigo "C" logo natively with vector paths.
func (t *Theme) BrandMark(gtx layout.Context, dp unit.Dp) layout.Dimensions {
	sz := gtx.Dp(dp)
	s := float32(sz) / 32.0

	var hex clip.Path
	hex.Begin(gtx.Ops)
	hex.MoveTo(f32.Pt(16*s, 2.5*s))
	hex.LineTo(f32.Pt(27.5*s, 9.15*s))
	hex.LineTo(f32.Pt(27.5*s, 22.85*s))
	hex.LineTo(f32.Pt(16*s, 29.5*s))
	hex.LineTo(f32.Pt(4.5*s, 22.85*s))
	hex.LineTo(f32.Pt(4.5*s, 9.15*s))
	hex.Close()
	hexSpec := hex.End()

	paint.FillShape(gtx.Ops, t.P.BrandSoft, clip.Outline{Path: hexSpec}.Op())
	paint.FillShape(gtx.Ops, t.P.Brand, clip.Stroke{Path: hexSpec, Width: 1.8 * s}.Op())

	var arc clip.Path
	arc.Begin(gtx.Ops)
	const steps = 28
	startAng := 0.68
	endAng := 2*math.Pi - 0.68
	for i := 0; i <= steps; i++ {
		ang := startAng + (endAng-startAng)*float64(i)/steps
		pt := f32.Pt(
			(16.0+5.8*float32(math.Cos(ang)))*s,
			(16.0+5.8*float32(math.Sin(ang)))*s,
		)
		if i == 0 {
			arc.MoveTo(pt)
		} else {
			arc.LineTo(pt)
		}
	}
	paint.FillShape(gtx.Ops, t.P.Text, clip.Stroke{Path: arc.End(), Width: 2.5 * s}.Op())

	dotR := int(math.Round(float64(1.9 * s)))
	cx, cy := int(math.Round(float64(20.8*s))), int(math.Round(float64(16*s)))
	paint.FillShape(gtx.Ops, t.P.Brand, clip.Ellipse{
		Min: image.Pt(cx-dotR, cy-dotR),
		Max: image.Pt(cx+dotR, cy+dotR),
	}.Op(gtx.Ops))

	return layout.Dimensions{Size: image.Pt(sz, sz)}
}

// GoogleMark draws the 4-color Google "G" logo natively with Gio vector paths.
func (t *Theme) GoogleMark(gtx layout.Context, dp unit.Dp) layout.Dimensions {
	sz := gtx.Dp(dp)
	s := float32(sz) / 24.0
	cx, cy := float32(12.0), float32(12.0)
	rad := float32(8.2)
	strokeW := 3.4 * s

	drawArc := func(startDeg, endDeg float64, c color.NRGBA) {
		var p clip.Path
		p.Begin(gtx.Ops)
		const steps = 16
		for i := 0; i <= steps; i++ {
			deg := startDeg + (endDeg-startDeg)*float64(i)/steps
			ang := deg * math.Pi / 180.0
			pt := f32.Pt((cx+rad*float32(math.Cos(ang)))*s, (cy+rad*float32(math.Sin(ang)))*s)
			if i == 0 {
				p.MoveTo(pt)
			} else {
				p.LineTo(pt)
			}
		}
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: strokeW}.Op())
	}

	gBlue := color.NRGBA{R: 66, G: 133, B: 244, A: 255}
	gGreen := color.NRGBA{R: 52, G: 168, B: 83, A: 255}
	gYellow := color.NRGBA{R: 251, G: 188, B: 5, A: 255}
	gRed := color.NRGBA{R: 234, G: 67, B: 53, A: 255}

	drawArc(222, 318, gRed)
	drawArc(138, 222, gYellow)
	drawArc(42, 138, gGreen)
	drawArc(-6, 48, gBlue)

	var bar clip.Path
	bar.Begin(gtx.Ops)
	bar.MoveTo(f32.Pt(12.0*s, 12.0*s))
	bar.LineTo(f32.Pt(20.6*s, 12.0*s))
	paint.FillShape(gtx.Ops, gBlue, clip.Stroke{Path: bar.End(), Width: strokeW}.Op())

	return layout.Dimensions{Size: image.Pt(sz, sz)}
}
