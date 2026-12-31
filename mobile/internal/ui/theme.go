package ui

import (
	"bytes"
	"image"
	"image/color"
	_ "image/png"
	"math"
	"sync"
	"time"

	"campushive/mobile/internal/assets"
	"gioui.org/f32"
	"gioui.org/font"
	"gioui.org/font/gofont"
	"gioui.org/font/opentype"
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
	Bg:          color.NRGBA{R: 11, G: 18, B: 25, A: 255},     // Deep Navy Canvas #0B1219
	Surface:     color.NRGBA{R: 22, G: 35, B: 48, A: 255},     // Elevated Slate Card #162330
	Surface2:    color.NRGBA{R: 7, G: 12, B: 18, A: 255},      // Recessed Inset #070C12 (darker than Bg)
	Line:        color.NRGBA{R: 48, G: 72, B: 94, A: 255},     // Slate Line #30485e
	Text:        color.NRGBA{R: 235, G: 242, B: 248, A: 255},  // #ebf2f8
	Muted:       color.NRGBA{R: 157, G: 180, B: 199, A: 255},  // #9db4c7
	Faint:       color.NRGBA{R: 118, G: 144, B: 166, A: 255},  // #7690a6
	Brand:       color.NRGBA{R: 69, G: 152, B: 170, A: 255},   // Teal #4598aa
	BrandSoft:   color.NRGBA{R: 69, G: 152, B: 170, A: 48},
	BrandText:   color.NRGBA{R: 115, G: 194, B: 212, A: 255},  // #73c2d4
	Success:     color.NRGBA{R: 38, G: 181, B: 125, A: 255},
	SuccessSoft: color.NRGBA{R: 38, G: 181, B: 125, A: 32},
	Warn:        color.NRGBA{R: 229, G: 160, B: 46, A: 255},
	WarnSoft:    color.NRGBA{R: 229, G: 160, B: 46, A: 32},
	Danger:      color.NRGBA{R: 229, G: 72, B: 77, A: 255},
	DangerSoft:  color.NRGBA{R: 229, G: 72, B: 77, A: 32},
	Cyan:        color.NRGBA{R: 115, G: 194, B: 212, A: 255},
	White:       color.NRGBA{R: 255, G: 255, B: 255, A: 255},
}

var LightPalette = Palette{
	Bg:          color.NRGBA{R: 196, G: 211, B: 222, A: 255}, // Slate Mist #c4d3de
	Surface:     color.NRGBA{R: 212, G: 225, B: 234, A: 255}, // Raised Slate #d4e1ea
	Surface2:    color.NRGBA{R: 194, G: 210, B: 222, A: 255}, // Recessed Slate #c2d2de
	Line:        color.NRGBA{R: 166, G: 187, B: 201, A: 255}, // Slate Border
	Text:        color.NRGBA{R: 23, G: 42, B: 58, A: 255},    // Slate Ink #172a3a
	Muted:       color.NRGBA{R: 67, G: 92, B: 112, A: 255},   // #435c70
	Faint:       color.NRGBA{R: 91, G: 116, B: 136, A: 255},  // #5b7488
	Brand:       color.NRGBA{R: 54, G: 125, B: 141, A: 255},  // Teal #367d8d
	BrandSoft:   color.NRGBA{R: 54, G: 125, B: 141, A: 36},
	BrandText:   color.NRGBA{R: 38, G: 97, B: 111, A: 255},   // #26616f
	Success:     color.NRGBA{R: 5, G: 150, B: 105, A: 255},
	SuccessSoft: color.NRGBA{R: 16, G: 185, B: 129, A: 28},
	Warn:        color.NRGBA{R: 217, G: 119, B: 6, A: 255},
	WarnSoft:    color.NRGBA{R: 245, G: 158, B: 11, A: 28},
	Danger:      color.NRGBA{R: 220, G: 38, B: 38, A: 255},
	DangerSoft:  color.NRGBA{R: 239, G: 68, B: 68, A: 28},
	Cyan:        color.NRGBA{R: 54, G: 125, B: 141, A: 255},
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

var SunsetPalette = Palette{
	Bg:          color.NRGBA{R: 18, G: 13, B: 24, A: 255},
	Surface:     color.NRGBA{R: 29, G: 21, B: 38, A: 255},
	Surface2:    color.NRGBA{R: 40, G: 29, B: 52, A: 255},
	Line:        color.NRGBA{R: 68, G: 48, B: 86, A: 255},
	Text:        color.NRGBA{R: 255, G: 245, B: 242, A: 255},
	Muted:       color.NRGBA{R: 196, G: 170, B: 188, A: 255},
	Faint:       color.NRGBA{R: 142, G: 116, B: 138, A: 255},
	Brand:       color.NRGBA{R: 255, G: 107, B: 74, A: 255}, // Coral Sunset
	BrandSoft:   color.NRGBA{R: 255, G: 107, B: 74, A: 44},
	BrandText:   color.NRGBA{R: 255, G: 148, B: 120, A: 255},
	Success:     color.NRGBA{R: 52, G: 211, B: 153, A: 255},
	SuccessSoft: color.NRGBA{R: 52, G: 211, B: 153, A: 34},
	Warn:        color.NRGBA{R: 251, G: 191, B: 36, A: 255},
	WarnSoft:    color.NRGBA{R: 251, G: 191, B: 36, A: 34},
	Danger:      color.NRGBA{R: 251, G: 113, B: 133, A: 255},
	DangerSoft:  color.NRGBA{R: 251, G: 113, B: 133, A: 34},
	Cyan:        color.NRGBA{R: 244, G: 114, B: 182, A: 255},
	White:       color.NRGBA{R: 255, G: 255, B: 255, A: 255},
}

var CyberPalette = Palette{
	Bg:          color.NRGBA{R: 8, G: 12, B: 26, A: 255},
	Surface:     color.NRGBA{R: 14, G: 21, B: 42, A: 255},
	Surface2:    color.NRGBA{R: 21, G: 31, B: 60, A: 255},
	Line:        color.NRGBA{R: 38, G: 58, B: 104, A: 255},
	Text:        color.NRGBA{R: 236, G: 248, B: 255, A: 255},
	Muted:       color.NRGBA{R: 148, G: 184, B: 214, A: 255},
	Faint:       color.NRGBA{R: 98, G: 132, B: 168, A: 255},
	Brand:       color.NRGBA{R: 0, G: 212, B: 255, A: 255}, // Electric Cyan
	BrandSoft:   color.NRGBA{R: 0, G: 212, B: 255, A: 40},
	BrandText:   color.NRGBA{R: 103, G: 232, B: 249, A: 255},
	Success:     color.NRGBA{R: 52, G: 211, B: 153, A: 255},
	SuccessSoft: color.NRGBA{R: 52, G: 211, B: 153, A: 34},
	Warn:        color.NRGBA{R: 250, G: 204, B: 21, A: 255},
	WarnSoft:    color.NRGBA{R: 250, G: 204, B: 21, A: 34},
	Danger:      color.NRGBA{R: 255, G: 77, B: 148, A: 255},
	DangerSoft:  color.NRGBA{R: 255, G: 77, B: 148, A: 34},
	Cyan:        color.NRGBA{R: 192, G: 132, B: 252, A: 255},
	White:       color.NRGBA{R: 255, G: 255, B: 255, A: 255},
}

var RosePalette = Palette{
	Bg:          color.NRGBA{R: 255, G: 241, B: 245, A: 255},
	Surface:     color.NRGBA{R: 255, G: 250, B: 252, A: 255},
	Surface2:    color.NRGBA{R: 252, G: 231, B: 238, A: 255},
	Line:        color.NRGBA{R: 244, G: 194, B: 210, A: 255},
	Text:        color.NRGBA{R: 48, G: 16, B: 28, A: 255},
	Muted:       color.NRGBA{R: 128, G: 68, B: 88, A: 255},
	Faint:       color.NRGBA{R: 168, G: 112, B: 132, A: 255},
	Brand:       color.NRGBA{R: 225, G: 29, B: 72, A: 255}, // Rose Pink
	BrandSoft:   color.NRGBA{R: 225, G: 29, B: 72, A: 32},
	BrandText:   color.NRGBA{R: 190, G: 18, B: 60, A: 255},
	Success:     color.NRGBA{R: 5, G: 150, B: 105, A: 255},
	SuccessSoft: color.NRGBA{R: 16, G: 185, B: 129, A: 28},
	Warn:        color.NRGBA{R: 217, G: 119, B: 6, A: 255},
	WarnSoft:    color.NRGBA{R: 245, G: 158, B: 11, A: 28},
	Danger:      color.NRGBA{R: 185, G: 28, B: 28, A: 255},
	DangerSoft:  color.NRGBA{R: 239, G: 68, B: 68, A: 28},
	Cyan:        color.NRGBA{R: 168, G: 85, B: 247, A: 255},
	White:       color.NRGBA{R: 255, G: 255, B: 255, A: 255},
}

var OceanPalette = Palette{
	Bg:          color.NRGBA{R: 236, G: 246, B: 255, A: 255},
	Surface:     color.NRGBA{R: 248, G: 252, B: 255, A: 255},
	Surface2:    color.NRGBA{R: 222, G: 239, B: 254, A: 255},
	Line:        color.NRGBA{R: 182, G: 214, B: 244, A: 255},
	Text:        color.NRGBA{R: 15, G: 36, B: 62, A: 255},
	Muted:       color.NRGBA{R: 58, G: 96, B: 136, A: 255},
	Faint:       color.NRGBA{R: 102, G: 138, B: 174, A: 255},
	Brand:       color.NRGBA{R: 2, G: 132, B: 199, A: 255}, // Ocean Azure
	BrandSoft:   color.NRGBA{R: 2, G: 132, B: 199, A: 34},
	BrandText:   color.NRGBA{R: 3, G: 105, B: 161, A: 255},
	Success:     color.NRGBA{R: 5, G: 150, B: 105, A: 255},
	SuccessSoft: color.NRGBA{R: 16, G: 185, B: 129, A: 28},
	Warn:        color.NRGBA{R: 217, G: 119, B: 6, A: 255},
	WarnSoft:    color.NRGBA{R: 245, G: 158, B: 11, A: 28},
	Danger:      color.NRGBA{R: 220, G: 38, B: 38, A: 255},
	DangerSoft:  color.NRGBA{R: 239, G: 68, B: 68, A: 28},
	Cyan:        color.NRGBA{R: 14, G: 165, B: 233, A: 255},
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
	{Preset: "sunset", Dark: true, Label: "Sunset Coral"},
	{Preset: "cyber", Dark: true, Label: "Cyber Neon"},
	{Preset: "rose", Dark: false, Label: "Rose Blossom"},
	{Preset: "ocean", Dark: false, Label: "Ocean Breeze"},
}

type delAccelState struct {
	prevLen    int
	streak     int
	lastShrink time.Time
}

type Theme struct {
	Mat      *material.Theme
	P        Palette
	Preset   string
	Dark     bool
	Thumbs   *ThumbCache
	OnScroll func(delta int)

	delStates  map[*widget.Editor]*delAccelState
	sheetTitle string
	sheetStart time.Time
	menuOpen   bool
	menuStart  time.Time
}

var (
	baseFontsOnce sync.Once
	baseFonts     []font.FontFace
)

func baseFontCollection() []font.FontFace {
	baseFontsOnce.Do(func() {
		col := append([]font.FontFace(nil), gofont.Collection()...)
		if faces, err := opentype.ParseCollection(assets.GetEmojiFont()); err == nil && len(faces) > 0 {
			for i := range faces {
				faces[i].Font.Typeface = "NotoEmoji"
			}
			col = append(col, faces...)
		}
		baseFonts = col
	})
	return baseFonts
}

func NewTheme(dark bool) *Theme {
	return NewThemeFromPreset("indigo", dark)
}

func PaletteForPreset(preset string, dark bool) (Palette, string) {
	switch preset {
	case "amoled":
		return AmoledPalette, "amoled"
	case "paper":
		return PaperPalette, "paper"
	case "emerald":
		return EmeraldPalette, "emerald"
	case "sunset":
		return SunsetPalette, "sunset"
	case "cyber":
		return CyberPalette, "cyber"
	case "rose":
		return RosePalette, "rose"
	case "ocean":
		return OceanPalette, "ocean"
	default:
		if dark {
			return DarkPalette, "indigo"
		}
		return LightPalette, "indigo"
	}
}

func NewThemeFromPreset(preset string, dark bool) *Theme {
	th := material.NewTheme()
	th.Shaper = text.NewShaper(text.WithCollection(baseFontCollection()))
	p, preset := PaletteForPreset(preset, dark)
	if preset == "amoled" || preset == "emerald" || preset == "sunset" || preset == "cyber" {
		dark = true
	} else if preset == "paper" || preset == "rose" || preset == "ocean" {
		dark = false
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

func offsetFillBox(gtx layout.Context, size image.Point, radius unit.Dp, dx, dy unit.Dp, c color.NRGBA) {
	if size.X <= 0 || size.Y <= 0 || c.A == 0 {
		return
	}
	r := clampRadius(gtx, size, radius)
	tr := op.Offset(image.Pt(gtx.Dp(dx), gtx.Dp(dy))).Push(gtx.Ops)
	rr := clip.UniformRRect(image.Rectangle{Max: size}, r)
	paint.FillShape(gtx.Ops, c, rr.Op(gtx.Ops))
	tr.Pop()
}

func darkenColor(c color.NRGBA, amount uint8) color.NRGBA {
	sub := func(v, a uint8) uint8 {
		if v > a {
			return v - a
		}
		return 0
	}
	return color.NRGBA{R: sub(c.R, amount), G: sub(c.G, amount), B: sub(c.B, amount), A: c.A}
}

func lightenColor(c color.NRGBA, amount uint8) color.NRGBA {
	add := func(v, a uint8) uint8 {
		if int(v)+int(a) > 255 {
			return 255
		}
		return v + a
	}
	return color.NRGBA{R: add(c.R, amount), G: add(c.G, amount), B: add(c.B, amount), A: c.A}
}

func gradientFillBox(gtx layout.Context, size image.Point, radius unit.Dp, topCol, botCol color.NRGBA) {
	if size.X <= 0 || size.Y <= 0 {
		return
	}
	r := clampRadius(gtx, size, radius)
	rr := clip.UniformRRect(image.Rectangle{Max: size}, r)
	defer rr.Push(gtx.Ops).Pop()
	paint.LinearGradientOp{
		Stop1:  f32.Pt(0, 0),
		Color1: topCol,
		Stop2:  f32.Pt(0, float32(size.Y)),
		Color2: botCol,
	}.Add(gtx.Ops)
	paint.PaintOp{}.Add(gtx.Ops)
}

func drawSoftShadow(gtx layout.Context, size image.Point, radius unit.Dp, dark bool) {
	if size.X <= 0 || size.Y <= 0 {
		return
	}
	// Single crisp contact shadow keeps depth without multi-pass GPU overdraw during scroll.
	c := color.NRGBA{R: 75, G: 98, B: 118, A: 34}
	if dark {
		c = color.NRGBA{R: 2, G: 5, B: 10, A: 54}
	}
	s := gtx.Dp(1)
	shSz := image.Pt(size.X+s*2, size.Y+s*2)
	tr := op.Offset(image.Pt(-s, gtx.Dp(2)-s)).Push(gtx.Ops)
	r := clampRadius(gtx, shSz, radius+unit.Dp(1))
	rr := clip.UniformRRect(image.Rectangle{Max: shSz}, r)
	paint.FillShape(gtx.Ops, c, rr.Op(gtx.Ops))
	tr.Pop()
}

// neuRaised3D draws a tactile 3D surface with multi-layered drop shadows,
// vertical linear gradient, darker bottom/side rim, and specular top-edge highlight.
func (t *Theme) neuRaised3D(gtx layout.Context, size image.Point, radius unit.Dp, bg, border color.NRGBA) {
	if size.X <= 0 || size.Y <= 0 {
		return
	}
	// 1. Multi-layered ambient + tight contact drop shadows
	drawSoftShadow(gtx, size, radius, t.Dark)

	// 2. Subtle vertical linear gradient (~6-8% lighter at top, darker at bottom)
	topCol := lightenColor(bg, 11)
	botCol := darkenColor(bg, 8)
	gradientFillBox(gtx, size, radius, topCol, botCol)

	// 3. Darker bottom/side bevel border
	darkRim := color.NRGBA{R: 75, G: 98, B: 118, A: 95}
	if t.Dark {
		darkRim = color.NRGBA{R: 0, G: 0, B: 0, A: 92} // ~36% opacity dark bottom/side border
	}
	_ = border
	strokeBox(gtx, size, radius, darkRim, 1)

	// 4. Crisp 1dp inner specular highlight along the top edge
	topSpec := color.NRGBA{R: 255, G: 255, B: 255, A: 195}
	if t.Dark {
		topSpec = color.NRGBA{R: 255, G: 255, B: 255, A: 30} // ~12% opacity top-edge specular
	}
	topClipH := gtx.Dp(3)
	if topClipH < 2 {
		topClipH = 2
	}
	r := clampRadius(gtx, size, radius)
	inSz := image.Pt(size.X-2, size.Y-2)
	if inSz.X > 4 && inSz.Y > 4 {
		// Clip to top strip so only the top edge gets the bright overhead light rim
		topBand := clip.Rect{Max: image.Pt(size.X, topClipH+r/2)}.Push(gtx.Ops)
		tr := op.Offset(image.Pt(1, 1)).Push(gtx.Ops)
		rr := clip.UniformRRect(image.Rectangle{Max: inSz}, r)
		paint.FillShape(gtx.Ops, topSpec, clip.Stroke{Path: rr.Path(gtx.Ops), Width: 1}.Op())
		tr.Pop()
		topBand.Pop()
	}
}

// neuInset3D draws an inverted-depth recessed input/pill surface with inner top shadow and bottom rim light.
func (t *Theme) neuInset3D(gtx layout.Context, size image.Point, radius unit.Dp, bg, border color.NRGBA, borderW unit.Dp) {
	if size.X <= 0 || size.Y <= 0 {
		return
	}
	// Recessed gradient (slightly darker at top, slightly lighter toward bottom)
	topCol := darkenColor(bg, 4)
	botCol := lightenColor(bg, 4)
	gradientFillBox(gtx, size, radius, topCol, botCol)

	r := clampRadius(gtx, size, radius)
	inSz := image.Pt(size.X-2, size.Y-2)
	if inSz.X > 4 && inSz.Y > 4 {
		// Inner top shadow
		innerShadow := color.NRGBA{R: 90, G: 112, B: 132, A: 95}
		if t.Dark {
			innerShadow = color.NRGBA{R: 0, G: 0, B: 0, A: 135}
		}
		topBand := clip.Rect{Max: image.Pt(size.X, gtx.Dp(4)+r/2)}.Push(gtx.Ops)
		tr := op.Offset(image.Pt(1, 1)).Push(gtx.Ops)
		rr := clip.UniformRRect(image.Rectangle{Max: inSz}, r)
		paint.FillShape(gtx.Ops, innerShadow, clip.Stroke{Path: rr.Path(gtx.Ops), Width: 1.5}.Op())
		tr.Pop()
		topBand.Pop()

		// Faint bottom-edge highlight
		botLight := color.NRGBA{R: 255, G: 255, B: 255, A: 165}
		if t.Dark {
			botLight = color.NRGBA{R: 255, G: 255, B: 255, A: 22}
		}
		botBand := clip.Rect{Min: image.Pt(0, size.Y-gtx.Dp(4)-r/2), Max: size}.Push(gtx.Ops)
		tr2 := op.Offset(image.Pt(1, 1)).Push(gtx.Ops)
		rr2 := clip.UniformRRect(image.Rectangle{Max: inSz}, r)
		paint.FillShape(gtx.Ops, botLight, clip.Stroke{Path: rr2.Path(gtx.Ops), Width: 1}.Op())
		tr2.Pop()
		botBand.Pop()
	}
	strokeBox(gtx, size, radius, border, borderW)
}

// Card draws a full-width rounded surface card with tactile 3D neumorphic depth.
func (t *Theme) Card(gtx layout.Context, pad unit.Dp, w layout.Widget) layout.Dimensions {
	return t.CardBg(gtx, pad, t.P.Surface, hairlineBorder(t.P.Line), w)
}

func (t *Theme) CardBg(gtx layout.Context, pad unit.Dp, bg, border color.NRGBA, w layout.Widget) layout.Dimensions {
	gtx.Constraints.Min.X = gtx.Constraints.Max.X
	return layout.Background{}.Layout(gtx,
		func(gtx layout.Context) layout.Dimensions {
			t.neuRaised3D(gtx, gtx.Constraints.Min, 18, bg, border)
			return layout.Dimensions{Size: gtx.Constraints.Min}
		},
		func(gtx layout.Context) layout.Dimensions {
			return layout.UniformInset(pad).Layout(gtx, w)
		},
	)
}

func blendColor(base, tint color.NRGBA, pct int) color.NRGBA {
	if pct <= 0 || tint.A == 0 {
		return base
	}
	if pct > 100 {
		pct = 100
	}
	inv := 100 - pct
	return color.NRGBA{
		R: uint8((int(base.R)*inv + int(tint.R)*pct) / 100),
		G: uint8((int(base.G)*inv + int(tint.G)*pct) / 100),
		B: uint8((int(base.B)*inv + int(tint.B)*pct) / 100),
		A: base.A,
	}
}

// AccentCard draws a soft, eye-soothing tinted surface card with a subtle accent hairline border.
func (t *Theme) AccentCard(gtx layout.Context, pad unit.Dp, accent color.NRGBA, w layout.Widget) layout.Dimensions {
	if accent.A == 0 {
		return t.Card(gtx, pad, w)
	}
	tintPct := 7
	if t.Dark {
		tintPct = 9
	}
	bg := blendColor(t.P.Surface, accent, tintPct)
	border := accent
	border.A = 76
	return t.CardBg(gtx, pad, bg, border, w)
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
					t.neuRaised3D(gtx, gtx.Constraints.Min, 18, t.P.Surface, hairlineBorder(t.P.Line))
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
	gtx.Execute(op.InvalidateCmd{})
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

func pressShift(gtx layout.Context, pressed bool) op.TransformStack {
	if !pressed {
		return op.Offset(image.Point{}).Push(gtx.Ops)
	}
	return op.Offset(image.Pt(0, gtx.Dp(1))).Push(gtx.Ops)
}

func (t *Theme) SolidBtn(gtx layout.Context, clk *widget.Clickable, label string, bg, fg color.NRGBA) layout.Dimensions {
	pressed := clk.Pressed()
	bg = blendPress(bg, pressed)
	return clk.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		defer pressShift(gtx, pressed).Pop()
		return layout.Background{}.Layout(gtx,
			func(gtx layout.Context) layout.Dimensions {
				t.neuRaised3D(gtx, gtx.Constraints.Min, 18, bg, color.NRGBA{R: 255, G: 255, B: 255, A: 55})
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
	pressed := clk.Pressed()
	bg = blendPress(bg, pressed)
	return clk.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		defer pressShift(gtx, pressed).Pop()
		return layout.Background{}.Layout(gtx,
			func(gtx layout.Context) layout.Dimensions {
				t.neuRaised3D(gtx, gtx.Constraints.Min, 18, bg, hairlineBorder(border))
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

// SaveIconBtn renders a compact icon-only bookmark/save pill button.
func (t *Theme) SaveIconBtn(gtx layout.Context, clk *widget.Clickable, saved bool) layout.Dimensions {
	bg := t.P.Surface2
	fg := t.P.Muted
	border := t.P.Line
	if saved {
		bg = t.P.BrandSoft
		fg = t.P.BrandText
		border = t.P.Brand
	}
	pressed := clk.Pressed()
	bg = blendPress(bg, pressed)
	return clk.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		defer pressShift(gtx, pressed).Pop()
		gtx.Constraints.Min = image.Point{}
		return layout.Background{}.Layout(gtx,
			func(gtx layout.Context) layout.Dimensions {
				if saved {
					t.neuRaised3D(gtx, gtx.Constraints.Min, 16, bg, border)
				} else {
					t.neuInset3D(gtx, gtx.Constraints.Min, 16, bg, hairlineBorder(border), 1)
				}
				return layout.Dimensions{Size: gtx.Constraints.Min}
			},
			func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Top: 6, Bottom: 6, Left: 8, Right: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					sz := gtx.Dp(16)
					s := float32(sz) / 24.0
					sw := float32(gtx.Dp(2))
					var p clip.Path
					p.Begin(gtx.Ops)
					p.MoveTo(f32.Pt(6*s, 4*s))
					p.LineTo(f32.Pt(18*s, 4*s))
					p.LineTo(f32.Pt(18*s, 20*s))
					p.LineTo(f32.Pt(12*s, 15.5*s))
					p.LineTo(f32.Pt(6*s, 20*s))
					p.Close()
					if saved {
						paint.FillShape(gtx.Ops, fg, clip.Outline{Path: p.End()}.Op())
					} else {
						paint.FillShape(gtx.Ops, fg, clip.Stroke{Path: p.End(), Width: sw}.Op())
					}
					return layout.Dimensions{Size: image.Pt(sz, sz)}
				})
			},
		)
	})
}

// ShareIconBtn renders a compact icon-only curved-arrow share pill button.
func (t *Theme) ShareIconBtn(gtx layout.Context, clk *widget.Clickable) layout.Dimensions {
	bg := t.P.Surface2
	fg := t.P.Muted
	border := t.P.Line
	pressed := clk.Pressed()
	bg = blendPress(bg, pressed)
	return clk.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		defer pressShift(gtx, pressed).Pop()
		gtx.Constraints.Min = image.Point{}
		return layout.Background{}.Layout(gtx,
			func(gtx layout.Context) layout.Dimensions {
				t.neuInset3D(gtx, gtx.Constraints.Min, 16, bg, hairlineBorder(border), 1)
				return layout.Dimensions{Size: gtx.Constraints.Min}
			},
			func(gtx layout.Context) layout.Dimensions {
				return layout.Inset{Top: 6, Bottom: 6, Left: 8, Right: 8}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
					sz := gtx.Dp(16)
					s := float32(sz) / 24.0
					sw := float32(gtx.Dp(2))

					var curve clip.Path
					curve.Begin(gtx.Ops)
					curve.MoveTo(f32.Pt(4*s, 18.5*s))
					curve.QuadTo(f32.Pt(6.5*s, 9.5*s), f32.Pt(19*s, 9.5*s))
					paint.FillShape(gtx.Ops, fg, clip.Stroke{Path: curve.End(), Width: sw}.Op())

					var head clip.Path
					head.Begin(gtx.Ops)
					head.MoveTo(f32.Pt(14*s, 5*s))
					head.LineTo(f32.Pt(19.5*s, 9.5*s))
					head.LineTo(f32.Pt(14*s, 14*s))
					paint.FillShape(gtx.Ops, fg, clip.Stroke{Path: head.End(), Width: sw}.Op())

					return layout.Dimensions{Size: image.Pt(sz, sz)}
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
	pressed := clk.Pressed()
	bg = blendPress(bg, pressed)
	return clk.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
		defer pressShift(gtx, pressed).Pop()
		gtx.Constraints.Min = image.Point{}
		return layout.Background{}.Layout(gtx,
			func(gtx layout.Context) layout.Dimensions {
				if active {
					t.neuRaised3D(gtx, gtx.Constraints.Min, 20, bg, border)
				} else {
					t.neuInset3D(gtx, gtx.Constraints.Min, 20, bg, hairlineBorder(border), 1)
				}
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
func (t *Theme) accelerateDelete(gtx layout.Context, ed *widget.Editor) {
	if t.delStates == nil {
		t.delStates = make(map[*widget.Editor]*delAccelState)
	}
	st, ok := t.delStates[ed]
	if !ok {
		st = &delAccelState{prevLen: ed.Len()}
		t.delStates[ed] = st
		return
	}
	if !gtx.Focused(ed) {
		st.prevLen = ed.Len()
		st.streak = 0
		return
	}
	curLen := ed.Len()
	if curLen < st.prevLen && st.prevLen-curLen <= 2 {
		if !st.lastShrink.IsZero() && gtx.Now.Sub(st.lastShrink) <= 200*time.Millisecond {
			st.streak++
		} else {
			st.streak = 1
		}
		st.lastShrink = gtx.Now
		if curLen > 0 {
			extra := 0
			switch {
			case st.streak >= 12:
				extra = 6
			case st.streak >= 7:
				extra = 4
			case st.streak >= 4:
				extra = 2
			}
			if extra > 0 {
				ed.Delete(-extra)
				curLen = ed.Len()
			}
		}
	} else if curLen > st.prevLen {
		st.streak = 0
	}
	st.prevLen = curLen
}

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
			t.neuInset3D(gtx, gtx.Constraints.Min, 18, t.P.Surface2, border, borderW)
			return layout.Dimensions{Size: gtx.Constraints.Min}
		},
		func(gtx layout.Context) layout.Dimensions {
			return layout.Inset{Top: 12, Bottom: 12, Left: 14, Right: 14}.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				e := material.Editor(t.Mat, ed, hint)
				e.Color = t.P.Text
				e.HintColor = t.P.Faint
				e.TextSize = unit.Sp(14)
				dims := e.Layout(gtx)
				t.accelerateDelete(gtx, ed)
				return dims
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
	case "campus":
		var p clip.Path
		p.Begin(gtx.Ops)
		// Graduation cap diamond top
		p.MoveTo(f32.Pt(12*s, 4*s))
		p.LineTo(f32.Pt(21.5*s, 9*s))
		p.LineTo(f32.Pt(12*s, 14*s))
		p.LineTo(f32.Pt(2.5*s, 9*s))
		p.Close()
		// Cap base
		p.MoveTo(f32.Pt(6.5*s, 11.2*s))
		p.LineTo(f32.Pt(6.5*s, 16.5*s))
		p.QuadTo(f32.Pt(12*s, 20*s), f32.Pt(17.5*s, 16.5*s))
		p.LineTo(f32.Pt(17.5*s, 11.2*s))
		// Tassel
		p.MoveTo(f32.Pt(20*s, 10*s))
		p.LineTo(f32.Pt(20*s, 17*s))
		paint.FillShape(gtx.Ops, c, clip.Stroke{Path: p.End(), Width: sw}.Op())
	case "feedback":
		var p clip.Path
		p.Begin(gtx.Ops)
		// Speech bubble with bottom-left tail
		p.MoveTo(f32.Pt(4*s, 5*s))
		p.LineTo(f32.Pt(20*s, 5*s))
		p.LineTo(f32.Pt(20*s, 16*s))
		p.LineTo(f32.Pt(9.5*s, 16*s))
		p.LineTo(f32.Pt(5*s, 20*s))
		p.LineTo(f32.Pt(5*s, 16*s))
		p.LineTo(f32.Pt(4*s, 16*s))
		p.Close()
		// Chat lines inside
		p.MoveTo(f32.Pt(8*s, 9.5*s))
		p.LineTo(f32.Pt(16*s, 9.5*s))
		p.MoveTo(f32.Pt(8*s, 12.5*s))
		p.LineTo(f32.Pt(13.5*s, 12.5*s))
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

func (t *Theme) ResetSheetAnim() {
	t.sheetTitle = ""
}

func (t *Theme) ResetMenuAnim() {
	t.menuOpen = false
}

// BottomSheet renders a Material-style dimmed overlay with a smoothly animated bottom-anchored sheet.
func (t *Theme) BottomSheet(gtx layout.Context, title string, closeClk *widget.Clickable, body layout.Widget) layout.Dimensions {
	if t.sheetTitle != title {
		t.sheetTitle = title
		t.sheetStart = gtx.Now
	}
	const animDur = 240 * time.Millisecond
	elapsed := gtx.Now.Sub(t.sheetStart)
	if elapsed < 0 {
		elapsed = 0
	}
	p := float32(1.0)
	if elapsed < animDur {
		p = easeOutQuint(float32(elapsed) / float32(animDur))
		gtx.Execute(op.InvalidateCmd{})
	}
	backdropAlpha := uint8(150 * p)
	slideY := int(float32(gtx.Dp(72)) * (1 - p))

	return layout.Stack{}.Layout(gtx,
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			fillBox(gtx, gtx.Constraints.Max, 0, color.NRGBA{A: backdropAlpha})
			return layout.Dimensions{Size: gtx.Constraints.Max}
		}),
		layout.Expanded(func(gtx layout.Context) layout.Dimensions {
			gtx.Constraints.Min = gtx.Constraints.Max
			return layout.S.Layout(gtx, func(gtx layout.Context) layout.Dimensions {
				defer op.Offset(image.Pt(0, slideY)).Push(gtx.Ops).Pop()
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
	if !t.menuOpen {
		t.menuOpen = true
		t.menuStart = gtx.Now
	}
	const animDur = 180 * time.Millisecond
	elapsed := gtx.Now.Sub(t.menuStart)
	if elapsed < 0 {
		elapsed = 0
	}
	p := float32(1.0)
	if elapsed < animDur {
		p = easeOutQuint(float32(elapsed) / float32(animDur))
		gtx.Execute(op.InvalidateCmd{})
	}
	dropY := -int(float32(gtx.Dp(10)) * (1 - p))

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
				defer op.Offset(image.Pt(0, dropY)).Push(gtx.Ops).Pop()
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

func easeOutQuint(t float32) float32 {
	if t <= 0 {
		return 0
	}
	if t >= 1 {
		return 1
	}
	u := 1 - t
	return 1 - u*u*u*u*u
}

type cachedBrandImg struct {
	once sync.Once
	op   paint.ImageOp
	size image.Point
	ok   bool
}

var (
	brandWordmarkLight cachedBrandImg
	brandWordmarkDark  cachedBrandImg
	brandMarkLight     cachedBrandImg
	brandMarkDark      cachedBrandImg
)

func loadCachedBrand(c *cachedBrandImg, raw []byte) (paint.ImageOp, image.Point, bool) {
	c.once.Do(func() {
		if len(raw) == 0 {
			return
		}
		img, _, err := image.Decode(bytes.NewReader(raw))
		if err != nil {
			return
		}
		c.op = paint.NewImageOp(img)
		c.size = img.Bounds().Size()
		c.ok = true
	})
	return c.op, c.size, c.ok
}

func (t *Theme) isDarkBg() bool {
	return int(t.P.Bg.R)+int(t.P.Bg.G)+int(t.P.Bg.B) < 384
}

// BrandMark draws the square CampusHive "C" + graduation cap mark adapted to the active theme.
func (t *Theme) BrandMark(gtx layout.Context, dp unit.Dp) layout.Dimensions {
	sz := gtx.Dp(dp)
	if sz <= 0 {
		return layout.Dimensions{}
	}
	dark := t.isDarkBg()
	slot := &brandMarkLight
	if dark {
		slot = &brandMarkDark
	}
	if opImg, _, ok := loadCachedBrand(slot, assets.GetBrandMark(dark)); ok {
		cgtx := gtx
		cgtx.Constraints = layout.Exact(image.Pt(sz, sz))
		return widget.Image{Src: opImg, Fit: widget.Contain}.Layout(cgtx)
	}
	return layout.Dimensions{Size: image.Pt(sz, sz)}
}

// BrandWordmark draws the full transparent CampusHive wordmark adapted to the active theme.
func (t *Theme) BrandWordmark(gtx layout.Context, heightDp unit.Dp) layout.Dimensions {
	h := gtx.Dp(heightDp)
	if h <= 0 {
		return layout.Dimensions{}
	}
	dark := t.isDarkBg()
	slot := &brandWordmarkLight
	if dark {
		slot = &brandWordmarkDark
	}
	if opImg, orig, ok := loadCachedBrand(slot, assets.GetBrandLogo(dark)); ok && orig.Y > 0 {
		w := int(math.Round(float64(h) * float64(orig.X) / float64(orig.Y)))
		cgtx := gtx
		cgtx.Constraints = layout.Exact(image.Pt(w, h))
		return widget.Image{Src: opImg, Fit: widget.Contain}.Layout(cgtx)
	}
	return layout.Dimensions{Size: image.Pt(h, h)}
}

// VerifiedBadge draws a Twitter-inspired scalloped verified tick using the active theme's brand color.
func (t *Theme) VerifiedBadge(gtx layout.Context, dp unit.Dp) layout.Dimensions {
	sz := gtx.Dp(dp)
	if sz <= 0 {
		return layout.Dimensions{}
	}
	s := float32(sz) / 24.0
	cx, cy := float32(12.0)*s, float32(12.0)*s

	// Scalloped 8-lobe seal polygon filled with t.P.Brand.
	var seal clip.Path
	seal.Begin(gtx.Ops)
	const steps = 64
	for i := 0; i <= steps; i++ {
		ang := float64(i) * 2.0 * math.Pi / steps
		rad := (10.1 + 1.1*math.Cos(8.0*ang)) * float64(s)
		pt := f32.Pt(cx+float32(rad*math.Cos(ang)), cy+float32(rad*math.Sin(ang)))
		if i == 0 {
			seal.MoveTo(pt)
		} else {
			seal.LineTo(pt)
		}
	}
	seal.Close()
	paint.FillShape(gtx.Ops, t.P.Brand, clip.Outline{Path: seal.End()}.Op())

	// Crisp white checkmark.
	var chk clip.Path
	chk.Begin(gtx.Ops)
	chk.MoveTo(f32.Pt(7.2*s, 12.4*s))
	chk.LineTo(f32.Pt(10.4*s, 15.6*s))
	chk.LineTo(f32.Pt(16.9*s, 8.9*s))
	paint.FillShape(gtx.Ops, t.P.White, clip.Stroke{Path: chk.End(), Width: 2.35 * s}.Op())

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
