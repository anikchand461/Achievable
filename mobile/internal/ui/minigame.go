package ui

import (
	"fmt"
	"image"
	"image/color"
	"math/rand"
	"time"

	"gioui.org/font"
	"gioui.org/io/event"
	"gioui.org/io/pointer"
	"gioui.org/layout"
	"gioui.org/op"
	"gioui.org/op/clip"
	"gioui.org/op/paint"
	"gioui.org/unit"
	"gioui.org/widget/material"
)

type orb struct {
	x, y   float32 // normalized [0.1 .. 0.9]
	vx, vy float32
	r      float32 // dp
	gold   bool
}

// MiniGame is a lightweight 60fps tap-the-orb game shown while the backend wakes up.
type MiniGame struct {
	orbs      []orb
	score     int
	best      int
	combo     int
	lastTick  time.Time
	rng       *rand.Rand
	hitFlash  time.Time
	hitX, hitY float32
}

func NewMiniGame() *MiniGame {
	rng := rand.New(rand.NewSource(time.Now().UnixNano()))
	g := &MiniGame{
		rng:      rng,
		lastTick: time.Now(),
	}
	for i := 0; i < 4; i++ {
		g.orbs = append(g.orbs, g.spawnOrb(i == 0))
	}
	return g
}

func (g *MiniGame) spawnOrb(gold bool) orb {
	vx := (g.rng.Float32()*2 - 1) * 0.35
	vy := (g.rng.Float32()*2 - 1) * 0.35
	if vx > -0.1 && vx < 0.1 {
		vx = 0.22
	}
	if vy > -0.1 && vy < 0.1 {
		vy = -0.22
	}
	r := float32(22)
	if gold {
		r = 17
	}
	return orb{
		x:    0.15 + g.rng.Float32()*0.7,
		y:    0.15 + g.rng.Float32()*0.7,
		vx:   vx,
		vy:   vy,
		r:    r,
		gold: gold,
	}
}

func (g *MiniGame) step(now time.Time) {
	dt := float32(now.Sub(g.lastTick).Seconds())
	if dt > 0.05 {
		dt = 0.05
	}
	g.lastTick = now
	for i := range g.orbs {
		o := &g.orbs[i]
		o.x += o.vx * dt
		o.y += o.vy * dt
		if o.x < 0.1 {
			o.x = 0.1
			o.vx = -o.vx
		} else if o.x > 0.9 {
			o.x = 0.9
			o.vx = -o.vx
		}
		if o.y < 0.12 {
			o.y = 0.12
			o.vy = -o.vy
		} else if o.y > 0.88 {
			o.y = 0.88
			o.vy = -o.vy
		}
	}
}

func (g *MiniGame) Layout(gtx layout.Context, th *Theme) layout.Dimensions {
	g.step(gtx.Now)
	gtx.Execute(op.InvalidateCmd{At: gtx.Now.Add(16 * time.Millisecond)})

	return th.Card(gtx, 14, func(gtx layout.Context) layout.Dimensions {
		return layout.Flex{Axis: layout.Vertical}.Layout(gtx,
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return layout.Flex{Axis: layout.Horizontal, Alignment: layout.Middle}.Layout(gtx,
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						l := material.Body2(th.Mat, fmt.Sprintf("Hive Tap · Score: %d", g.score))
						l.Color = th.P.Text
						l.Font.Weight = font.Bold
						return l.Layout(gtx)
					}),
					layout.Flexed(1, func(gtx layout.Context) layout.Dimensions { return layout.Dimensions{} }),
					layout.Rigid(func(gtx layout.Context) layout.Dimensions {
						if g.combo > 1 {
							return th.Badge(gtx, fmt.Sprintf("x%d", g.combo), th.P.WarnSoft, th.P.Warn)
						}
						return th.Caption(gtx, fmt.Sprintf("Best: %d", g.best))
					}),
				)
			}),
			layout.Rigid(layout.Spacer{Height: 10}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				w := gtx.Constraints.Max.X
				h := gtx.Dp(220)
				arena := image.Pt(w, h)

				fillBox(gtx, arena, 12, th.P.Surface2)
				strokeBox(gtx, arena, 12, th.P.Line, 1)

				// Pointer hit detection inside arena
				area := clip.Rect{Max: arena}.Push(gtx.Ops)
				event.Op(gtx.Ops, g)
				for {
					ev, ok := gtx.Event(pointer.Filter{Target: g, Kinds: pointer.Press})
					if !ok {
						break
					}
					if pe, ok := ev.(pointer.Event); ok && pe.Kind == pointer.Press {
						hit := false
						for i := range g.orbs {
							o := &g.orbs[i]
							ox := o.x * float32(w)
							oy := o.y * float32(h)
							rad := float32(gtx.Dp(unit.Dp(o.r + 12))) // generous touch target
							dx := pe.Position.X - ox
							dy := pe.Position.Y - oy
							if dx*dx+dy*dy <= rad*rad {
								hit = true
								g.combo++
								pts := 1
								if o.gold {
									pts = 3
								}
								g.score += pts * g.combo
								if g.score > g.best {
									g.best = g.score
								}
								g.hitX, g.hitY = ox, oy
								g.hitFlash = gtx.Now
								g.orbs[i] = g.spawnOrb(g.rng.Intn(4) == 0)
								break
							}
						}
						if !hit {
							g.combo = 0
						}
					}
				}

				// Draw hit ripple
				if age := gtx.Now.Sub(g.hitFlash); age < 220*time.Millisecond {
					p := float32(age) / float32(220*time.Millisecond)
					rr := int(float32(gtx.Dp(34)) * p)
					cx, cy := int(g.hitX), int(g.hitY)
					ringCol := th.P.Success
					ringCol.A = uint8(200 * (1 - p))
					paint.FillShape(gtx.Ops, ringCol, clip.Stroke{
						Path:  clip.Ellipse{Min: image.Pt(cx-rr, cy-rr), Max: image.Pt(cx+rr, cy+rr)}.Path(gtx.Ops),
						Width: 2.5,
					}.Op())
				}

				// Draw orbs
				for _, o := range g.orbs {
					cx := int(o.x * float32(w))
					cy := int(o.y * float32(h))
					r := gtx.Dp(unit.Dp(o.r))
					fillCol := th.P.Brand
					glowCol := th.P.BrandSoft
					if o.gold {
						fillCol = th.P.Warn
						glowCol = th.P.WarnSoft
					}
					gr := r + gtx.Dp(5)
					paint.FillShape(gtx.Ops, glowCol, clip.Ellipse{
						Min: image.Pt(cx-gr, cy-gr),
						Max: image.Pt(cx+gr, cy+gr),
					}.Op(gtx.Ops))
					paint.FillShape(gtx.Ops, fillCol, clip.Ellipse{
						Min: image.Pt(cx-r, cy-r),
						Max: image.Pt(cx+r, cy+r),
					}.Op(gtx.Ops))
					ir := r / 3
					paint.FillShape(gtx.Ops, color.NRGBA{R: 255, G: 255, B: 255, A: 140}, clip.Ellipse{
						Min: image.Pt(cx-ir, cy-ir),
						Max: image.Pt(cx+ir, cy+ir),
					}.Op(gtx.Ops))
				}

				area.Pop()
				return layout.Dimensions{Size: arena}
			}),
			layout.Rigid(layout.Spacer{Height: 8}.Layout),
			layout.Rigid(func(gtx layout.Context) layout.Dimensions {
				return th.Caption(gtx, "Tap floating orbs while the server wakes up! Gold = 3x points.")
			}),
		)
	})
}
